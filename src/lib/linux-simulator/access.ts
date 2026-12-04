import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { getStripe } from "@/lib/stripe";
import { createAdminClient } from "@/lib/supabase/admin";
import { findDistro, isDistro, simulator, vmPlans, type Distro } from "./product";

export type Pass = { distro: Distro; disk_id: string; expires_at: string; seconds_left: number };

export async function trialUntil(userId: string) {
  const { data, error } = await createAdminClient().from("linux_simulator_trials")
    .select("expires_at").eq("user_id", userId).maybeSingle();
  if (error) throw error;
  return (data?.expires_at as string | undefined) ?? null;
}

export async function activateTrial(userId: string) {
  const { error } = await createAdminClient().from("linux_simulator_trials")
    .upsert({ user_id: userId }, { onConflict: "user_id", ignoreDuplicates: true });
  if (error) throw error;
}

export async function currentPass(userId: string) {
  const { data, error } = await createAdminClient().from("linux_simulator_passes")
    .select("distro,disk_id,expires_at,seconds_left").eq("user_id", userId).maybeSingle();
  if (error) throw error;
  return data as Pass | null;
}

export async function fulfillSimulator(sessionId: string, expectedUser?: string) {
  const session = await getStripe().checkout.sessions.retrieve(sessionId);
  const userId = session.metadata?.user_id;
  const distro = findDistro(session.metadata?.distro);
  const order = session.metadata?.order_id;
  if (session.metadata?.kind !== simulator.kind || !userId || !order || !distro ||
      session.client_reference_id !== userId || (expectedUser && expectedUser !== userId) ||
      session.mode !== "payment" || session.status !== "complete" ||
      session.payment_status !== "paid" || session.currency !== simulator.currency) return false;

  const purchasedPlan = session.metadata?.plan;
  if (purchasedPlan !== undefined && purchasedPlan !== distro.plan) return false;
  const price = purchasedPlan === undefined ? simulator.legacyPrice : vmPlans[distro.plan].price;
  if (session.amount_total !== price) return false;
  const { data, error } = await createAdminClient().rpc("apply_linux_simulator_payment", {
    p_session: session.id, p_order: order, p_user: userId, p_distro: distro.slug,
  });
  if (error || data !== true) throw error ?? new Error("Simulator order could not be fulfilled.");
  return true;
}

export function gateway() {
  const rawUrl = process.env.LINUX_SIMULATOR_RUNNER_URL;
  const secret = process.env.LINUX_SIMULATOR_RUNNER_SECRET;
  if (!rawUrl || !secret || secret.length < 32) return null;
  const origin = URL.parse(rawUrl);
  return origin?.protocol === "https:" && origin.pathname === "/" && !origin.search &&
    !origin.hash && !origin.username && !origin.password
    ? { origin: origin.origin, secret }
    : null;
}

export async function availableDistros(): Promise<Distro[]> {
  const runner = gateway();
  if (process.env.LINUX_SIMULATOR_SALES_ENABLED !== "true" || !runner ||
      !process.env.STRIPE_SECRET_KEY || !process.env.STRIPE_WEBHOOK_SECRET) return [];
  try {
    const response = await fetch(new URL("/health", runner.origin), {
      cache: "no-store", signal: AbortSignal.timeout(3000),
    });
    const body = response.ok ? await response.json() : null;
    return Array.isArray(body?.distros) ? body.distros.filter(isDistro) : [];
  } catch {
    return [];
  }
}

export function runnerTicket(userId: string) {
  const runner = gateway();
  if (!runner) return null;
  const token = Buffer.from(JSON.stringify({ user: userId, expires: Date.now() + 30_000 })).toString("base64url");
  const signature = createHmac("sha256", runner.secret).update(token).digest("base64url");
  const url = new URL("/terminal", runner.origin);
  url.protocol = "wss:";
  return { url: url.href, ticket: token + "." + signature };
}

export function isRunner(request: Request) {
  const secret = gateway()?.secret;
  if (!secret) return false;
  const received = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from("Bearer " + secret);
  return received.length === expected.length && timingSafeEqual(received, expected);
}
