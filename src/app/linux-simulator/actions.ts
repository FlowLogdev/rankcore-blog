"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { activateTrial, availableDistros, currentPass } from "@/lib/linux-simulator/access";
import { isDistro, simulator } from "@/lib/linux-simulator/product";
import { SITE_URL } from "@/lib/site";
import { createAdminClient } from "@/lib/supabase/admin";
import { getStripe } from "@/lib/stripe";

export async function startDemo() {
  const user = await requireUser(simulator.path);
  await activateTrial(user.id);
  revalidatePath(simulator.path);
  redirect(simulator.path + "?demo=started#demo");
}

export async function buyVm(form: FormData) {
  const user = await requireUser(simulator.path);
  const distro = form.get("distro");
  if (!isDistro(distro) || !(await availableDistros()).includes(distro))
    redirect(simulator.path + "?notice=unavailable");
  const pass = await currentPass(user.id);
  if (pass && pass.distro !== distro && Date.parse(pass.expires_at) + 7 * 86400000 > Date.now())
    redirect(simulator.path + "?notice=distro");
  const url = process.env.LINUX_SIMULATOR_CANONICAL === "true"
    ? "https://" + simulator.host : SITE_URL + simulator.path;
  const { data: order, error } = await createAdminClient().rpc("reserve_linux_simulator_checkout", { p_user: user.id, p_distro: distro });
  if (error || !order) redirect(simulator.path + "?notice=checkout");
  const session = await getStripe().checkout.sessions.create({
    mode: "payment",
    customer_email: user.email,
    client_reference_id: user.id,
    metadata: { kind: simulator.kind, user_id: user.id, distro, order_id: order.id },
    expires_at: order.until,
    line_items: [{
      quantity: 1,
      price_data: {
        currency: simulator.currency,
        unit_amount: simulator.price,
        product_data: {
          name: "RankCore Linux Simulator · 30-day pass",
          description: "One private CLI virtual machine with 40 hours of terminal use.",
        },
      },
    }],
    success_url: url + "?session_id={CHECKOUT_SESSION_ID}",
    cancel_url: url,
  }, { idempotencyKey: "linux-simulator-" + order.id });
  if (!session.url) redirect(simulator.path + "?notice=unavailable");
  redirect(session.url);
}
