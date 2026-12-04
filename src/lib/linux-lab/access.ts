import "server-only";
import { HANDBOOK } from "./product";
import { randomBytes } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { getStripe } from "@/lib/stripe";

const table = "linux_handbook_copies";
export type BookCopy = { id: string; access_code: string };

export function normalizeCode(input: string) {
  const raw = input.toUpperCase().replace(/[-\s]/g, "");
  if (!/^RCL[0-9A-F]{24}$/.test(raw)) return "";
  return "RCL-" + raw.slice(3).match(/.{4}/g)!.join("-");
}

export async function issueCopy(order: string, buyer: string | null) {
  const db = createAdminClient();
  const code = normalizeCode("RCL" + randomBytes(12).toString("hex"));
  const { error } = await db
    .from(table)
    .upsert(
      { order_ref: order, purchased_by: buyer, access_code: code },
      { onConflict: "order_ref", ignoreDuplicates: true },
    );
  if (error) throw new Error("Could not allocate a handbook copy.");
  const result = await db
    .from(table)
    .select("id, access_code")
    .eq("order_ref", order)
    .single();
  if (result.error) throw new Error("Could not retrieve the allocated copy.");
  return result.data as BookCopy;
}

export async function activeUntil(user: string): Promise<string | null> {
  const { data, error } = await createAdminClient()
    .from(table)
    .select("expires_at")
    .eq("activated_by", user)
    .gt("expires_at", new Date().toISOString())
    .order("expires_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw new Error("The lab access service is unavailable.");
  return data?.expires_at ?? null;
}

export async function purchases(user: string): Promise<BookCopy[]> {
  const { data, error } = await createAdminClient()
    .from(table)
    .select("id, access_code")
    .eq("purchased_by", user)
    .order("issued_at", { ascending: false });
  if (error) throw new Error("The handbook library is unavailable.");
  return data ?? [];
}

export async function activate(user: string, input: string) {
  const code = normalizeCode(input);
  if (!code) return false;
  const { data, error } = await createAdminClient().rpc(
    "activate_linux_handbook",
    { p_user: user, p_code: code },
  );
  if (error) throw new Error("The lab access service is unavailable.");
  return typeof data === "string";
}

export async function fulfillBook(sessionId: string, expectedBuyer?: string) {
  const session = await getStripe().checkout.sessions.retrieve(sessionId, {
    expand: ["line_items.data.price.product"],
  });
  const user = session.metadata?.user_id;
  if (
    session.metadata?.kind !== HANDBOOK.kind ||
    !user ||
    session.client_reference_id !== user ||
    (expectedBuyer && user !== expectedBuyer) ||
    session.mode !== "payment" ||
    session.payment_status !== "paid" ||
    session.status !== "complete"
  )
    return false;
  const lines = session.line_items;
  const price = lines?.data[0]?.price;
  const product = price?.product;
  if (
    lines?.has_more ||
    lines?.data.length !== 1 ||
    lines.data[0].quantity !== 1 ||
    session.currency !== HANDBOOK.currency ||
    (price?.unit_amount !== HANDBOOK.cents && price?.unit_amount !== HANDBOOK.previousCents) ||
    session.amount_total !== price.unit_amount ||
    price.currency !== HANDBOOK.currency ||
    !product ||
    typeof product === "string" ||
    product.deleted ||
    product.metadata.kind !== HANDBOOK.kind
  )
    return false;
  await issueCopy("stripe:" + session.id, user);
  return true;
}
