import "server-only";
import { createAdminClient } from "./supabase/admin";
import { getStripe } from "./stripe";
import { pythonCourse } from "./python-course/product";

/**
 * Idempotently grant course access for a Checkout Session.
 * Called from the Stripe webhook (source of truth) and opportunistically from the success page.
 */
export async function fulfillCheckout(sessionId: string) {
  const stripe = getStripe();
  const session = await stripe.checkout.sessions.retrieve(sessionId);
  if (session.payment_status === "unpaid") return { ok: false as const, reason: "unpaid" };

  const userId = session.metadata?.user_id;
  const courseId = session.metadata?.course_id;
  if (!userId || !courseId) return { ok: false as const, reason: "missing-metadata" };

  const admin = createAdminClient();
  if (session.metadata?.course_slug === pythonCourse.slug) {
    if (session.mode !== "payment" || session.payment_status !== "paid" ||
        session.client_reference_id !== userId || !session.amount_total) {
      return { ok: false as const, reason: "invalid-python-payment" };
    }
    const { data: course, error: courseError } = await admin.from("courses")
      .select("id").eq("slug", pythonCourse.slug).maybeSingle();
    if (courseError) throw courseError;
    if (course?.id !== courseId) return { ok: false as const, reason: "course-mismatch" };

    const items = await stripe.checkout.sessions.listLineItems(sessionId, {
      limit: 2, expand: ["data.price.product"],
    });
    const item = items.data[0];
    const product = item?.price?.product;
    if (items.data.length !== 1 || items.has_more || item?.quantity !== 1 ||
        !product || typeof product === "string" || product.deleted ||
        product.metadata.course_id !== courseId) {
      return { ok: false as const, reason: "product-mismatch" };
    }
  }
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
  return { ok: true as const, courseId };
}

export async function grantEnrollment(userId: string, courseId: string, source: "free" | "admin") {
  const admin = createAdminClient();
  const { error } = await admin
    .from("enrollments")
    .upsert({ user_id: userId, course_id: courseId, source }, { onConflict: "user_id,course_id", ignoreDuplicates: true });
  if (error) throw new Error(error.message);
}
