"use server";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { activate } from "@/lib/linux-lab/access";
import { HANDBOOK } from "@/lib/linux-lab/product";
import { getStripe } from "@/lib/stripe";
import { createAdminClient } from "@/lib/supabase/admin";
import { SITE_URL } from "@/lib/site";

export async function redeemBook(data: FormData) {
  const user = await requireUser("/linux-lab");
  const result = await activate(
    user.id,
    String(data.get("code") ?? "").slice(0, 100),
  );
  redirect(result ? "/linux-lab" : "/linux-lab?message=code");
}

export async function buyBook() {
  const user = await requireUser("/linux-lab");
  const master = await createAdminClient()
    .storage.from("linux-handbook")
    .info(HANDBOOK.masterObject);
  if (master.error) redirect("/linux-lab?message=store");
  const session = await getStripe().checkout.sessions.create({
    mode: "payment",
    customer_email: user.email,
    client_reference_id: user.id,
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: HANDBOOK.currency,
          unit_amount: HANDBOOK.cents,
          product_data: {
            name: HANDBOOK.title,
            description: "PDF with 30 days of Linux lab access",
            metadata: { kind: HANDBOOK.kind },
          },
        },
      },
    ],
    metadata: { kind: HANDBOOK.kind, user_id: user.id },
    success_url: SITE_URL + "/account?handbook_session_id={CHECKOUT_SESSION_ID}",
    cancel_url: SITE_URL + "/linux-lab",
  });
  redirect(session.url!);
}
