import type { Metadata } from "next";
import Link from "next/link";
import { getProfile } from "@/lib/auth";
import { formatDate } from "@/lib/site";
import { pythonSimulatorAccess, pythonSimulatorEnabled, syncPythonSimulatorCheckout } from "@/lib/python-simulator";
import { manageSimulatorBilling, subscribeToSimulator } from "./actions";
import { PythonWorkbench } from "./workbench";
import { lessons } from "./lessons";

export const metadata: Metadata = {
  title: "Python Simulator",
  description: "Practice Python with 30 hands-on exercises and run your code in the browser.",
  alternates: { canonical: "https://blog.rankcore.ai/python-simulator" },
};

export default async function PythonSimulator({ searchParams }: PageProps<"/python-simulator">) {
  const query = await searchParams;
  const index = typeof query.day === "string" && /^\d{1,2}$/.test(query.day) ? Number(query.day) - 1 : 0;
  const initialDay = index >= 0 && index < lessons.length ? index : 0;
  const enabled = pythonSimulatorEnabled();
  const profile = enabled ? await getProfile() : null;
  if (profile && query.checkout === "complete" && typeof query.session_id === "string") {
    try { await syncPythonSimulatorCheckout(query.session_id, profile.id); }
    catch { console.error("Could not confirm Python Simulator Checkout on return."); }
  }
  const access = profile ? await pythonSimulatorAccess(profile.id) : null;
  const paidUntil = access?.paidUntil ?? null;
  const canRun = !enabled || profile?.is_admin || Boolean(paidUntil);

  return (
    <div className="shell py-8 sm:py-12">
      <h1 className="text-4xl sm:text-5xl">Python Simulator</h1>
      <p className="mt-3 max-w-2xl text-muted">
        {enabled ? "Practice Python with 30 hands-on exercises in your browser." : "Learn Python with 30 free, hands-on exercises. Edit and run your code right in this browser."}
      </p>
      <section className="card mt-6 flex max-w-3xl flex-wrap items-center justify-between gap-4 p-4" aria-labelledby="external-python-course">
        <div>
          <h2 id="external-python-course" className="text-lg font-semibold">30 Days of Python</h2>
          <p className="mt-1 text-sm text-muted">Follow Asabeneh Yetayeh’s free lessons and practice here as you go.</p>
        </div>
        <a className="btn btn-ghost" href="https://github.com/Asabeneh/30-Days-Of-Python" target="_blank" rel="noopener noreferrer">
          Open course on GitHub (new tab)
        </a>
      </section>
      {canRun ? <>
        {enabled && (
          <div className="mt-4 flex flex-wrap items-center gap-4">
            <p className="text-sm text-muted">{profile?.is_admin ? "Administrator access" : `Paid access through ${formatDate(paidUntil!)}.`}</p>
            {access?.hasCustomer && <form action={manageSimulatorBilling}><button className="btn btn-ghost">Manage subscription</button></form>}
          </div>
        )}
        <PythonWorkbench initialDay={initialDay} lessons={lessons} paidUntil={profile?.is_admin ? null : paidUntil} />
      </> : (
        <section className="card mt-7 max-w-xl p-6">
          <h2 className="text-2xl font-semibold">$19.99 USD per month</h2>
          <p className="mt-2 text-muted">Renews automatically each month. Cancel anytime to end access after the current paid period.</p>
          <p className="mt-2 text-sm text-muted">This subscription covers the online simulator. Ebook and lab-file downloads are sold separately.</p>
          {query.checkout === "complete" && <p role="status" className="mt-3 text-blue">Payment confirmation is pending. Refresh this page in a moment.</p>}
          {query.checkout === "unavailable" && <p role="alert" className="mt-3 text-[#ffb4c0]">Billing is temporarily unavailable. Try again in a moment.</p>}
          <div className="mt-5 flex flex-wrap items-center gap-3">
            {profile ? <>
              <form action={subscribeToSimulator}><button className="btn">Subscribe</button></form>
              {access?.hasCustomer && <form action={manageSimulatorBilling}><button className="btn btn-ghost">Manage subscription</button></form>}
            </> : <>
              <Link className="btn" href="/signup?next=%2Fpython-simulator">Create an account</Link>
              <Link className="btn btn-ghost" href="/login?next=%2Fpython-simulator">Sign in</Link>
            </>}
          </div>
        </section>
      )}
    </div>
  );
}

