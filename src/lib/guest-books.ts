import "server-only";
import type Stripe from "stripe";
import { createAdminClient } from "./supabase/admin";
import { getStripe } from "./stripe";
import { SITE_URL } from "./site";
import { HANDBOOK } from "./linux-lab/product";

// Only sessions created by the book checkout actions carry the guest marker.
export async function recordGuestBook(session: Stripe.Checkout.Session, notify: boolean) {
  if (session.metadata?.guest_book !== "1" || session.mode !== "payment" ||
      session.status !== "complete" || session.payment_status !== "paid") return false;
  const email = session.customer_details?.email?.trim().toLowerCase();
  const courseId = session.metadata.course_id || null;
  const handbook = session.metadata.kind === HANDBOOK.kind || session.metadata.book_edition === HANDBOOK.kind;
  if (!email || (!courseId && !handbook)) throw new Error("Paid book order is missing its delivery details.");
  const db = createAdminClient();
  const { error } = await db.from("guest_book_orders").upsert({
    session_id: session.id, email, course_id: courseId, handbook,
    amount_cents: session.amount_total, currency: session.currency,
  }, { onConflict: "session_id", ignoreDuplicates: true });
  if (error) throw error;
  if (!notify) return true;
  const stamp = new Date().toISOString();
  const retryBefore = new Date(Date.now() - 120_000).toISOString();
  const lease = await db.from("guest_book_orders").update({ email_started_at: stamp })
    .eq("session_id", session.id).eq("email_sent", false)
    .or(`email_started_at.is.null,email_started_at.lt.${retryBefore}`)
    .select("session_id").maybeSingle();
  if (lease.error) throw lease.error;
  if (!lease.data) {
    const row = await db.from("guest_book_orders").select("email_sent").eq("session_id",session.id).single();
    if (!row.data?.email_sent) throw new Error("Delivery is in progress; retry later.");
    return true;
  }
  // Supabase emails the link to the address collected by Checkout. The order
  // stays recoverable through My books even if the email provider is delayed.
  const mail = await db.auth.signInWithOtp({ email, options: {
    emailRedirectTo: SITE_URL + "/auth/callback", shouldCreateUser: true,
  } });
  if (mail.error) {
    await db.from("guest_book_orders").update({email_started_at:null})
      .eq("session_id",session.id).eq("email_started_at",stamp);
    throw new Error("Book access email delivery failed.");
  }
  const marked = await db.from("guest_book_orders").update({email_sent:true})
    .eq("session_id",session.id);
  if (marked.error) throw marked.error;
  return true;
}

export async function recordGuestSession(id: string) {
  return recordGuestBook(await getStripe().checkout.sessions.retrieve(id), false);
}
