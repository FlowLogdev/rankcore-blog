"use server";

import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { pythonSimulatorPortal, startPythonSimulatorCheckout } from "@/lib/python-simulator";

export async function subscribeToSimulator() {
  const user = await requireUser("/python-simulator");
  let url;
  try { url = await startPythonSimulatorCheckout(user.id, user.email); }
  catch {
    console.error("Could not create Python Simulator Checkout.");
    redirect("/python-simulator?checkout=unavailable");
  }
  redirect(url);
}

export async function manageSimulatorBilling() {
  const user = await requireUser("/python-simulator");
  let url;
  try { url = await pythonSimulatorPortal(user.id); }
  catch {
    console.error("Could not open Python Simulator billing portal.");
    redirect("/python-simulator?checkout=unavailable");
  }
  redirect(url);
}
