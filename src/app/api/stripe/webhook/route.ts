import type Stripe from "stripe";
import { getStripe } from "@/lib/stripe";
import { fulfillBook } from "@/lib/linux-lab/access";
import { fulfillSimulator } from "@/lib/linux-simulator/access";
import { simulator } from "@/lib/linux-simulator/product";
import { fulfillCheckout } from "@/lib/enroll";
import { handlePythonSimulatorStripeEvent, pythonSimulatorKind, syncPythonSimulatorCheckout } from "@/lib/python-simulator";

export async function POST(request: Request) {
  const signature = request.headers.get("stripe-signature");
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!signature || !secret) return new Response("Missing signature", { status: 400 });

  let event: Stripe.Event;
  try {
    event = getStripe().webhooks.constructEvent(await request.text(), signature, secret);
  } catch (err) {
    console.error("Webhook signature verification failed", err);
    return new Response("Invalid signature", { status: 400 });
  }

  try {
    switch (event.type) {
      case "checkout.session.completed":
      case "checkout.session.async_payment_succeeded":
        // fulfillCheckout re-reads the session and skips unpaid ones.
        if (event.data.object.metadata?.kind === pythonSimulatorKind) await syncPythonSimulatorCheckout(event.data.object.id);
        else if (event.data.object.metadata?.kind === "linux_handbook") await fulfillBook(event.data.object.id);
        else if (event.data.object.metadata?.kind === simulator.kind) await fulfillSimulator(event.data.object.id);
        else await fulfillCheckout(event.data.object.id);
        break;
      case "checkout.session.async_payment_failed":
        console.warn("Async payment failed for session", event.data.object.id);
        break;
      default:
        await handlePythonSimulatorStripeEvent(event);
    }
  } catch (err) {
    console.error("Webhook handling failed", err);
    return new Response("Handler error", { status: 500 }); // Stripe will retry
  }

  return Response.json({ received: true });
}
