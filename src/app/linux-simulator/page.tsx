import Link from "next/link";
import { getUser } from "@/lib/auth";
import { availableDistros, currentPass, fulfillSimulator, trialUntil, type Pass } from "@/lib/linux-simulator/access";
import { distros, simulator } from "@/lib/linux-simulator/product";
import { formatPrice } from "@/lib/site";
import { LabTerminal } from "../linux-lab/terminal";
import { buyVm, startDemo } from "./actions";
import { HostedTerminal } from "./hosted-terminal";

export const metadata = {
  title: "Linux Simulator",
  description: "Practice Linux in your browser, then launch a private command-line virtual machine with a RankCore pass.",
  alternates: { canonical: "https://linux.simulator.rankcore.ai" },
};

function dateLabel(date: string) {
  return new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(date));
}

export default async function LinuxSimulator({ searchParams }: PageProps<"/linux-simulator">) {
  const [user, query, available] = await Promise.all([getUser(), searchParams, availableDistros()]);
  let paid = false;
  if (user && typeof query.session_id === "string" && /^cs_(test_|live_)[a-zA-Z0-9]{12,180}$/.test(query.session_id)) {
    paid = await fulfillSimulator(query.session_id, user.id).catch(() => false);
  }
  let expires: string | null = null;
  let pass: Pass | null = null;
  let accountUnavailable = false;
  if (user) {
    try {
      [expires, pass] = await Promise.all([trialUntil(user.id), currentPass(user.id)]);
    } catch {
      accountUnavailable = true;
    }
  }
  const demoActive = Boolean(expires && Date.parse(expires) > Date.now());
  const passActive = Boolean(pass && Date.parse(pass.expires_at) > Date.now());
  const diskProtected = Boolean(pass && Date.parse(pass.expires_at) + 7 * 86400000 > Date.now());
  const login = "/login?next=%2Flinux-simulator";
  const signup = "/signup?next=%2Flinux-simulator";
  const price = formatPrice(simulator.price, simulator.currency);

  return (
    <div className="shell py-10 sm:py-16">
      <section className="grid gap-8 border-b border-line pb-10 lg:grid-cols-[1.4fr_1fr] lg:items-center">
        <div>
          <h1 className="text-4xl sm:text-6xl">Linux Simulator</h1>
          <p className="mt-4 max-w-xl text-lg leading-relaxed text-muted">
            Practice Linux commands in your browser. When you’re ready, launch your own Debian, Ubuntu, Slackware, or Kali terminal.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <a className="btn" href="#demo">{demoActive ? "Open practice demo" : "Try 7 days free"}</a>
            <a className="inline-flex items-center rounded-lg border border-line px-4 py-2 text-blue" href="#machines">See virtual machines</a>
          </div>
        </div>
        <dl className="card grid grid-cols-3 gap-3 p-5 text-center sm:p-7">
          <div><dt className="text-sm text-muted">Free demo</dt><dd className="mt-1 text-xl font-semibold">7 days</dd></div>
          <div><dt className="text-sm text-muted">VM pass</dt><dd className="mt-1 text-xl font-semibold">{price}</dd></div>
          <div><dt className="text-sm text-muted">Terminal time</dt><dd className="mt-1 text-xl font-semibold">40 hours</dd></div>
        </dl>
      </section>
      {accountUnavailable && <p role="alert" className="mt-5 text-muted">Simulator account access is temporarily unavailable.</p>}
      {query.session_id && <p role="status" className="mt-5 text-blue">{paid ? "Payment confirmed. Your VM pass is ready." : "Payment is being verified. Refresh this page shortly."}</p>}
      {query.notice === "unavailable" && <p role="status" className="mt-5 text-muted">This machine is temporarily unavailable. Please try again later.</p>}
      {query.notice === "checkout" && <p role="status" className="mt-5 text-muted">Complete your open checkout or wait for it to expire before choosing a different distro.</p>}
      {query.notice === "distro" && <p role="status" className="mt-5 text-muted">Choose your existing distro to keep the same VM.</p>}
      <section id="demo" className="scroll-mt-6 border-b border-line py-8">
        <h2 className="text-2xl sm:text-3xl">7-day practice demo</h2>
        <p className="mt-2 text-muted">Work through guided shell exercises in a Linux guest that runs on your device. Files reset on reload.</p>
        {demoActive && expires ? <>
          <p className="mt-3 text-sm text-blue">Your demo ends {dateLabel(expires)} UTC.</p>
          <LabTerminal expires={expires} accessEndpoint="/api/linux-simulator/access" />
        </> : expires ? (
          <p className="mt-4 text-muted">Your free week has ended. Choose a VM pass to continue.</p>
        ) : !accountUnavailable && (user ? (
          <form className="mt-5" action={startDemo}><button className="btn">Start my free week</button></form>
        ) : (
          <div className="mt-5 flex items-center gap-4">
            <Link className="btn" href={signup}>Create an account</Link>
            <Link className="text-blue" href={login}>Sign in</Link>
          </div>
        ))}
      </section>
      <section id="machines" className="scroll-mt-6 py-8">
        <h2 className="text-2xl sm:text-3xl">Choose a virtual machine</h2>
        <p className="mt-2 max-w-3xl text-muted">{price} upfront for one private CLI machine, 30 days of storage, and 40 hours of terminal time. Renew manually to keep your machine. Guests have no public network access.</p>
        {pass && <div className="card mt-6 p-5">
          <h3 className="text-xl">Your {distros.find((d) => d.slug === pass.distro)?.name} machine</h3>
          <p className="mt-1 text-sm text-muted">
            {passActive ? `Access through ${dateLabel(pass.expires_at)} UTC. ${(pass.seconds_left / 3600).toFixed(1)} hours available.`
              : diskProtected ? "Access ended. Renew within seven days of expiration to keep your files." : "Your pass and disk retention period have ended."}
          </p>
          {passActive && pass.seconds_left > 0 && <HostedTerminal />}
        </div>}
        {!available.length && <p className="mt-4 text-sm text-muted" role="status">Hosted VM passes are not yet on sale.</p>}
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {distros.map(({ slug, name, detail }) => {
            const canBuy = !accountUnavailable && available.includes(slug) && (!diskProtected || pass?.distro === slug);
            return <article key={slug} className="card flex flex-col p-5">
              <h3 className="text-xl">{name}</h3>
              <p className="my-2 grow text-sm text-muted">{detail}</p>
              {canBuy && (user ? (
                <form className="mt-4" action={buyVm}>
                  <input type="hidden" name="distro" value={slug} />
                  <button className="btn">{pass?.distro === slug && diskProtected ? "Renew" : "Buy pass"} · {price}</button>
                </form>
              ) : <Link className="mt-4 text-blue" href={login}>Sign in to buy</Link>)}
            </article>;
          })}
        </div>
      </section>
      <p className="border-t border-line pt-5 text-sm text-muted">
        Learning from the book? <a className="text-blue" href="https://blog.rankcore.ai/linux-lab">Open the Linux Command Handbook lab</a>.
      </p>
    </div>
  );
}
