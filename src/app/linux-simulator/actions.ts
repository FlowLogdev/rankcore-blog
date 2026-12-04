"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { activateTrial, availableDistros, currentPass } from "@/lib/linux-simulator/access";
import { findDistro, simulator, vmPlans } from "@/lib/linux-simulator/product";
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
  const distro = findDistro(form.get("distro"));
  if (!distro || !(await availableDistros()).includes(distro.slug))
    redirect(simulator.path + "?notice=unavailable");
  const pass = await currentPass(user.id);
  if (pass && pass.distro !== distro.slug && Date.parse(pass.expires_at) + 7 * 86400000 > Date.now())
    redirect(simulator.path + "?notice=distro");
  const url = process.env.LINUX_SIMULATOR_CANONICAL === "true"
    ? "https://" + simulator.host : SITE_URL + simulator.path;
  const { data: order, error } = await createAdminClient().rpc("reserve_linux_simulator_checkout", { p_user: user.id, p_distro: distro.slug });
  if (error || !order) redirect(simulator.path + "?notice=checkout");
  const plan = vmPlans[distro.plan];
  const checkoutTag = order.id.slice(0, 8).replace(/[0-9a-f]/g, (digit: string) => String.fromCharCode(97 + parseInt(digit, 16)));
  const session = await getStripe().checkout.sessions.create({
    mode: "payment",
    customer_email: user.email,
    client_reference_id: user.id,
    metadata: { kind: simulator.kind, user_id: user.id, distro: distro.slug, plan: distro.plan, order_id: order.id },
    integration_identifier: "rankcore-linux-simulator-" + checkoutTag,
    expires_at: order.until,
    line_items: [{
      quantity: 1,
      price_data: {
        currency: simulator.currency,
        unit_amount: plan.price,
        product_data: {
          name: `RankCore Linux Lab · ${plan.name} · ${distro.name}`,
          description: `One private CLI virtual machine for ${simulator.days} days with ${simulator.hours} hours of terminal time.`,
        },
      },
    }],
    success_url: url + "?session_id={CHECKOUT_SESSION_ID}",
    cancel_url: url,
  }, { idempotencyKey: "linux-simulator-" + order.id });
  if (!session.url) redirect(simulator.path + "?notice=unavailable");
  redirect(session.url);
}
