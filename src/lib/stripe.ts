import "server-only";
import Stripe from "stripe";

let client: Stripe | null = null;

export function getStripe() {
  if (!process.env.STRIPE_SECRET_KEY) throw new Error("STRIPE_SECRET_KEY is not set");
  client ??= new Stripe(process.env.STRIPE_SECRET_KEY);
  return client;
}

/** Live check for the admin Setup panel: key valid and allowed to use Checkout. */
export async function stripeHealth(): Promise<{ ok: boolean; detail: string }> {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return { ok: false, detail: "not configured" };
  const mode = key.includes("_live_") ? "live" : key.includes("_test_") ? "test" : "unknown";
  try {
    await getStripe().checkout.sessions.list({ limit: 1 });
    return { ok: true, detail: `connected, ${mode} mode` };
  } catch (e) {
    const err = e as { statusCode?: number; message?: string };
    return { ok: false, detail: `${mode} mode — ${err.statusCode ?? ""} ${err.message ?? "request failed"}`.trim() };
  }
}
