import "server-only";
import type Stripe from "stripe";
import { createAdminClient } from "@/lib/supabase/admin";
import { getStripe } from "@/lib/stripe";
import { SITE_URL } from "@/lib/site";

export const pythonSimulatorKind = "python_simulator_monthly";
const pageUrl = `${SITE_URL}/python-simulator`;
const integrationId = "hosted_web_0009";
const idOf = (value: string | { id: string } | null | undefined) =>
  typeof value === "string" ? value : value?.id;
const toIso = (seconds: number) => new Date(seconds * 1000).toISOString();
const replacesCheckout = new Set(["active", "past_due", "unpaid", "incomplete", "trialing", "paused"]);

export function pythonSimulatorEnabled() {
  return Boolean(process.env.PYTHON_SIMULATOR_PRICE_ID);
}

async function pythonCustomer(userId: string) {
  const { data, error } = await createAdminClient().from("python_simulator_customers")
    .select("stripe_customer_id").eq("user_id", userId).maybeSingle();
  if (error) throw error;
  return data?.stripe_customer_id as string | undefined;
}

async function getOrCreateCustomer(userId: string, email?: string) {
  const existing = await pythonCustomer(userId);
  if (existing) return existing;
  const { id } = await getStripe().customers.create(
    { email, metadata: { kind: pythonSimulatorKind, user_id: userId } },
    { idempotencyKey: `python-simulator-customer-${userId}` },
  );
  const { error } = await createAdminClient().from("python_simulator_customers")
    .upsert({ user_id: userId, stripe_customer_id: id });
  if (error) throw error;
  return id;
}

export async function pythonSimulatorAccess(userId: string) {
  const [{ data: paidUntil, error }, customerId] = await Promise.all([
    createAdminClient().rpc("python_simulator_paid_until", { p_user_id: userId }),
    pythonCustomer(userId),
  ]);
  if (error) throw error;
  return { paidUntil: (paidUntil as string | null) ?? null, hasCustomer: Boolean(customerId) };
}

async function portalUrl(customer: string) {
  const session = await getStripe().billingPortal.sessions.create({ customer, return_url: pageUrl });
  return session.url;
}

export async function pythonSimulatorPortal(userId: string) {
  const customer = await pythonCustomer(userId);
  return customer ? portalUrl(customer) : pageUrl;
}

export async function startPythonSimulatorCheckout(userId: string, email?: string) {
  const priceId = process.env.PYTHON_SIMULATOR_PRICE_ID;
  if (!priceId) return pageUrl;
  const stripe = getStripe();
  const price = await stripe.prices.retrieve(priceId);
  if (!price.active || price.currency !== "usd" || price.unit_amount !== 1999 ||
      price.recurring?.interval !== "month" || price.recurring.interval_count !== 1 ||
      price.lookup_key !== "rankcore_python_simulator_monthly_v1") throw new Error("Simulator price is misconfigured.");
  const customer = await getOrCreateCustomer(userId, email);
  const [subscriptions, checkouts] = await Promise.all([
    stripe.subscriptions.list({ customer, status: "all", limit: 20 }),
    stripe.checkout.sessions.list({ customer, limit: 10 }),
  ]);
  if (subscriptions.data.some((subscription) => replacesCheckout.has(subscription.status))) return portalUrl(customer);
  const existing = checkouts.data.find((session) => session.metadata?.kind === pythonSimulatorKind);
  if (existing?.status === "open" && existing.url) return existing.url;
  if (existing?.status === "complete" && idOf(existing.subscription)) {
    const subscription = await stripe.subscriptions.retrieve(idOf(existing.subscription)!);
    if (replacesCheckout.has(subscription.status)) return portalUrl(customer);
  }
  const metadata = { kind: pythonSimulatorKind, user_id: userId };
  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    customer,
    client_reference_id: userId,
    line_items: [{ price: priceId, quantity: 1 }],
    subscription_data: { metadata, billing_mode: { type: "flexible" } },
    automatic_tax: { enabled: true },
    customer_update: { address: "auto" },
    integration_identifier: integrationId,
    metadata,
    success_url: `${pageUrl}?checkout=complete&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: pageUrl,
  }, { idempotencyKey: `python-simulator-checkout-${userId}-${existing?.id ?? "first"}` });
  if (!session.url) throw new Error("Stripe returned no Checkout URL.");
  return session.url;
}

async function syncSubscription(subscription: Stripe.Subscription, payment?: {
  invoiceId: string; start: number; end: number; blocked: boolean;
}) {
  const customerId = idOf(subscription.customer);
  if (subscription.metadata.kind !== pythonSimulatorKind || !customerId ||
      !subscription.metadata.user_id || customerId !== await pythonCustomer(subscription.metadata.user_id)) return;
  const { error } = await createAdminClient().rpc("sync_python_simulator_subscription", {
    p_customer: customerId,
    p_subscription: subscription.id,
    p_ended_at: subscription.ended_at ? toIso(subscription.ended_at) : null,
    ...(payment ? {
      p_invoice: payment.invoiceId, p_start: toIso(payment.start), p_end: toIso(payment.end),
      p_blocked: payment.blocked,
    } : {}),
  });
  if (error) throw error;
}

async function syncInvoice(invoice: Stripe.Invoice, blocked = false) {
  const details = invoice.parent?.subscription_details;
  if (!details || (!blocked && (invoice.status !== "paid" || invoice.amount_paid < 1999))) return;
  if (details.metadata && details.metadata.kind !== pythonSimulatorKind) return;
  const priceId = process.env.PYTHON_SIMULATOR_PRICE_ID;
  if (!priceId) return;
  const line = invoice.lines.data.find((item) => idOf(item.pricing?.price_details?.price) === priceId &&
    item.quantity === 1 && item.parent?.subscription_item_details?.proration === false);
  if (!line) return;
  const subscription = await getStripe().subscriptions.retrieve(idOf(details.subscription)!);
  await syncSubscription(subscription, {
    invoiceId: invoice.id, start: line.period.start, end: line.period.end, blocked,
  });
}

export async function syncPythonSimulatorCheckout(sessionId: string, userId?: string) {
  if (!/^cs_(?:test|live)_[A-Za-z0-9]{10,150}$/.test(sessionId)) return;
  const session = await getStripe().checkout.sessions.retrieve(sessionId, { expand: ["invoice"] });
  if (session.metadata?.kind !== pythonSimulatorKind || session.status !== "complete" ||
      session.payment_status !== "paid" || (userId && session.client_reference_id !== userId)) return;
  if (session.invoice && typeof session.invoice !== "string") await syncInvoice(session.invoice);
}

export async function handlePythonSimulatorStripeEvent(event: Stripe.Event) {
  if (!pythonSimulatorEnabled()) return;
  const stripe = getStripe();
  switch (event.type) {
    case "invoice.paid": {
      const eventInvoice = event.data.object;
      const details = eventInvoice.parent?.subscription_details;
      if (details?.metadata && details.metadata.kind !== pythonSimulatorKind) return;
      // Recent API versions carry the subscription link in parent.subscription_details.
      const invoice = await stripe.invoices.retrieve(eventInvoice.id);
      await syncInvoice(invoice);
      break;
    }
    // A failed invoice adds no access and leaves the preceding paid period intact.
    case "invoice.payment_failed": {
      break;
    }
    case "customer.subscription.updated":
    case "customer.subscription.deleted": {
      if (event.data.object.metadata.kind !== pythonSimulatorKind) return;
      const subscription = await stripe.subscriptions.retrieve(event.data.object.id);
      await syncSubscription(subscription);
      break;
    }
    case "charge.refunded":
    case "charge.dispute.created":
    case "radar.early_fraud_warning.created": {
      const eventObject = event.data.object;
      const charge = event.type === "charge.refunded" ? event.data.object
        : await stripe.charges.retrieve(idOf((eventObject as Stripe.Dispute | Stripe.Radar.EarlyFraudWarning).charge)!);
      const customerId = idOf(charge.customer);
      const paymentIntent = idOf(charge.payment_intent);
      if (!customerId || !paymentIntent) return;
      const { data, error } = await createAdminClient().from("python_simulator_customers")
        .select("user_id").eq("stripe_customer_id", customerId).maybeSingle();
      if (error) throw error;
      if (!data) return;
      const payments = await stripe.invoicePayments.list({
        payment: { type: "payment_intent", payment_intent: paymentIntent }, expand: ["data.invoice"],
      });
      for (const payment of payments.data) {
        if (typeof payment.invoice === "object" && !("deleted" in payment.invoice)) {
          await syncInvoice(payment.invoice, true);
        }
      }
      break;
    }
  }
}
