"use server";
import { redirect } from "next/navigation";
import { getUser, requireUser } from "@/lib/auth";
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
  const user = await getUser();
  const master = await createAdminClient()
    .storage.from("linux-handbook")
    .info(HANDBOOK.masterObject);
  if (master.error) redirect("/linux-lab?message=store");
  const session = await getStripe().checkout.sessions.create({
    mode: "payment",
    automatic_tax: {enabled:true},
    customer_email: user?.email,
    client_reference_id: user?.id,
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: HANDBOOK.currency,
          unit_amount: HANDBOOK.cents,
          tax_behavior: "exclusive",
          product_data: {
            name: HANDBOOK.title,
            tax_code:"txcd_10302000",
            description: "PDF with 30 days of Linux lab access",
            metadata: { kind: HANDBOOK.kind },
          },
        },
      },
    ],
    metadata: user ? { kind: HANDBOOK.kind, user_id: user.id } : {kind: HANDBOOK.kind,guest_book:"1"},
    success_url: SITE_URL + (user ? "/account?handbook_session_id=" : "/checkout/success?guest=1&session_id=") + "{CHECKOUT_SESSION_ID}",
    cancel_url: SITE_URL + "/linux-lab",
  });
  redirect(session.url!);
}
