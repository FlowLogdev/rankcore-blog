import "server-only";
import { createAdminClient } from "./supabase/admin";
import { issueCopy } from "./linux-lab/access";
import { HANDBOOK } from "./linux-lab/product";
import { getStripe } from "./stripe";

/**
 * Idempotently grant course access for a Checkout Session.
 * Called from the Stripe webhook (source of truth) and opportunistically from the success page.
 */
export async function fulfillCheckout(sessionId: string) {
  const session = await getStripe().checkout.sessions.retrieve(sessionId);
  if (session.payment_status === "unpaid") return { ok: false as const, reason: "unpaid" };

  const userId = session.metadata?.user_id;
  const courseId = session.metadata?.course_id;
  if (!userId || !courseId) return { ok: false as const, reason: "missing-metadata" };

  const admin = createAdminClient();
  const { error } = await admin.from("enrollments").upsert(
    {
      user_id: userId,
      course_id: courseId,
      source: "stripe",
      stripe_session_id: session.id,
      amount_cents: session.amount_total ?? 0,
      currency: session.currency ?? "usd",
    },
    { onConflict: "user_id,course_id", ignoreDuplicates: true },
  );
  if (error) throw new Error(`Enrollment write failed: ${error.message}`);
  if (session.metadata?.book_edition === HANDBOOK.kind) await issueCopy("stripe:" + session.id,userId);
  return { ok: true as const, courseId };
}

export async function grantEnrollment(userId: string, courseId: string, source: "free" | "admin") {
  const admin = createAdminClient();
  const { error } = await admin
    .from("enrollments")
    .upsert({ user_id: userId, course_id: courseId, source }, { onConflict: "user_id,course_id", ignoreDuplicates: true });
  if (error) throw new Error(error.message);
}
