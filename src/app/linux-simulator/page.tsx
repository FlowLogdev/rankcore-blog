import Link from "next/link";
import { getUser } from "@/lib/auth";
import { availableDistros, currentPass, fulfillSimulator, trialUntil, type Pass } from "@/lib/linux-simulator/access";
import { distros, simulator, vmPlans } from "@/lib/linux-simulator/product";
import { formatPrice } from "@/lib/site";
import { LabTerminal } from "../linux-lab/terminal";
import { buyVm, startDemo } from "./actions";
import { HostedTerminal } from "./hosted-terminal";

export const metadata = {
  title: "Linux Simulator",
  description: "Try the free Linux browser demo or choose a standalone Debian, Ubuntu, Slackware, or Kali virtual machine plan.",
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
  const planKeys = ["essentials", "specialist"] as const;

  return (
    <div className="shell py-10 sm:py-16">
      <section className="border-b border-line pb-9">
        <h1 className="text-4xl sm:text-6xl">Linux Simulator</h1>
        <p className="mt-4 max-w-2xl text-lg leading-relaxed text-muted">
          Practice in your browser or choose a private Linux virtual machine. All Linux Lab plans are standalone, with no handbook purchase required.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <a className="btn" href="#machines">Compare lab plans</a>
          <a className="inline-flex items-center rounded-lg border border-line px-4 py-2 text-blue" href="#demo">
            {demoActive ? "Open practice demo" : "Try 7 days free"}
          </a>
        </div>
      </section>
      {accountUnavailable && <p role="alert" className="mt-5 text-muted">Simulator account access is temporarily unavailable.</p>}
      {query.session_id && <p role="status" className="mt-5 text-blue">{paid ? "Payment confirmed. Your VM pass is ready." : "Payment is being verified. Refresh this page shortly."}</p>}
      {query.notice === "unavailable" && <p role="status" className="mt-5 text-muted">This machine is temporarily unavailable. Please try again later.</p>}
      {query.notice === "checkout" && <p role="status" className="mt-5 text-muted">Complete your open checkout or wait for it to expire before choosing a different distro.</p>}
      {query.notice === "distro" && <p role="status" className="mt-5 text-muted">Choose your existing distro to keep the same VM.</p>}
      <section id="machines" className="scroll-mt-24 border-b border-line py-8">
        <h2 className="text-2xl sm:text-3xl">Linux Lab plans</h2>
        <p className="mt-2 max-w-3xl text-muted">
          Hosted passes include one private command-line machine, {simulator.days} days of storage, and {simulator.hours} hours of terminal time. Renew manually to keep your machine. Guests have no public network access.
        </p>
        {pass && <div className="card mt-6 p-5">
          <h3 className="text-xl">Your {distros.find((d) => d.slug === pass.distro)?.name} machine</h3>
          <p className="mt-1 text-sm text-muted">
            {passActive ? `Access through ${dateLabel(pass.expires_at)} UTC. ${(pass.seconds_left / 3600).toFixed(1)} hours available.`
              : diskProtected ? "Access ended. Renew within seven days of expiration to keep your files." : "Your pass and disk retention period have ended."}
          </p>
          {passActive && pass.seconds_left > 0 && <HostedTerminal />}
        </div>}
        {!available.length && <p className="mt-4 text-sm text-muted" role="status">Hosted VM plans are coming soon. The free demo is available now.</p>}
        <div className="mt-6 grid gap-4 lg:grid-cols-3">
          <article className="card flex flex-col p-5">
            <h3 className="text-xl">Browser Demo</h3>
            <p className="mt-2 text-3xl font-semibold">Free</p>
            <p className="mt-2 text-sm text-muted">{simulator.trialDays} days of guided Buildroot shell practice on your own device.</p>
            {!expires || demoActive ? (
              <a className="btn mt-5 self-start" href="#demo">{demoActive ? "Open demo" : "Start free demo"}</a>
            ) : <p className="mt-5 text-sm text-muted">Your free week has ended.</p>}
          </article>
          {planKeys.map((key) => {
            const plan = vmPlans[key];
            const price = formatPrice(plan.price, simulator.currency);
            return (
              <article key={key} className="card flex flex-col p-5">
                <h3 className="text-xl">{plan.name}</h3>
                <p className="mt-2 text-3xl font-semibold">{price}</p>
                <p className="mt-1 text-sm text-muted">Per {simulator.days}-day pass</p>
                <ul className="mt-4 grid gap-3">
                  {distros.filter((distro) => distro.plan === key).map(({ slug, name, detail }) => {
                    const canBuy = !accountUnavailable && available.includes(slug) && (!diskProtected || pass?.distro === slug);
                    return (
                      <li key={slug} className="border-t border-line pt-3">
                        <p className="font-semibold">{name}</p>
                        <p className="mt-1 text-sm text-muted">{detail}</p>
                        {canBuy && (user ? (
                          <form className="mt-3" action={buyVm}>
                            <input type="hidden" name="distro" value={slug} />
                            <button className="btn">{pass?.distro === slug && diskProtected ? "Renew" : "Buy"} {name}</button>
                          </form>
                        ) : <Link className="mt-3 inline-block text-blue" href={login}>Sign in to buy {name}</Link>)}
                      </li>
                    );
                  })}
                </ul>
              </article>
            );
          })}
        </div>
      </section>
      <section id="demo" className="scroll-mt-6 py-8">
        <h2 className="text-2xl sm:text-3xl">7-day practice demo</h2>
        <p className="mt-2 text-muted">Work through guided shell exercises in a Linux guest that runs on your device. Files reset on reload.</p>
        {demoActive && expires ? <>
          <p className="mt-3 text-sm text-blue">Your demo ends {dateLabel(expires)} UTC.</p>
          <LabTerminal expires={expires} accessEndpoint="/api/linux-simulator/access" />
        </> : expires ? (
          <p className="mt-4 text-muted">Your free week has ended. See the hosted VM plans above.</p>
        ) : !accountUnavailable && (user ? (
          <form className="mt-5" action={startDemo}><button className="btn">Start my free week</button></form>
        ) : (
          <div className="mt-5 flex items-center gap-4">
            <Link className="btn" href={signup}>Create an account</Link>
            <Link className="text-blue" href={login}>Sign in</Link>
          </div>
        ))}
      </section>
    </div>
  );
}
