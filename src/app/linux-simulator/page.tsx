import { getUser } from "@/lib/auth";
import { currentPass, fulfillSimulator } from "@/lib/linux-simulator/access";
import { distros } from "@/lib/linux-simulator/product";
import { LinuxLabCatalog } from "./lab-catalog";
import { HostedTerminal } from "./hosted-terminal";

export const metadata = {
  title: "Free Linux Lab | RankCore AI",
  description: "Practice Linux in your browser with a real shell, guided learning paths, and instant checks. Free and open to everyone.",
  alternates: { canonical: "https://linux.simulator.rankcore.ai" },
};

function hasTimeRemaining(expiresAt: string) {
  return Date.parse(expiresAt) > Date.now();
}

export default async function LinuxSimulator({ searchParams }: PageProps<"/linux-simulator">) {
  const [user, query] = await Promise.all([getUser(), searchParams]);
  const checkoutId = typeof query.session_id === "string" &&
    /^cs_(test_|live_)[a-zA-Z0-9]{12,180}$/.test(query.session_id)
    ? query.session_id : null;
  const paymentConfirmed = user && checkoutId
    ? await fulfillSimulator(checkoutId, user.id).catch(() => false)
    : false;
  const pass = user ? await currentPass(user.id).catch(() => null) : null;
  const passActive = Boolean(pass && hasTimeRemaining(pass.expires_at));

  return (
    <div className="shell py-10 sm:py-14">
      <header>
        <h1 className="text-4xl sm:text-5xl">Free Linux Lab</h1>
        <p className="mt-3 max-w-2xl text-lg text-muted">
          Learn Linux by running commands in a real browser terminal. Pick a guided exercise, check your work, or explore the open shell.
        </p>
        <p className="mt-3 max-w-2xl text-sm text-muted">
          Free to use anytime. The Buildroot guest runs on your device with BusyBox commands.
          Guest files reset on reload. Lab completions are saved in this browser.
        </p>
      </header>

      <LinuxLabCatalog selected={typeof query.lab === "string" ? query.lab : undefined} />

      {user && checkoutId && (
        <p role="status" className="mt-6 text-blue">
          {paymentConfirmed ? "Your existing VM payment is confirmed." : "Your existing VM payment is being verified. Refresh to check again."}
        </p>
      )}
      {pass && (
        <section className="card mt-6 p-5" aria-label="Existing virtual machine">
          <h2 className="text-xl">Your {distros.find((distro) => distro.slug === pass.distro)?.name} machine</h2>
          {passActive ? (
            <p className="mt-1 text-sm text-muted">
              Access through {new Date(pass.expires_at).toLocaleDateString("en-US", { dateStyle: "medium", timeZone: "UTC" })} UTC.
              {" "}{(pass.seconds_left / 3600).toFixed(1)} hours available.
            </p>
          ) : <p className="mt-1 text-sm text-muted">Your hosted VM pass ended.</p>}
          {passActive && pass.seconds_left > 0 && <HostedTerminal />}
        </section>
      )}

      <p className="mt-6 text-xs text-muted">
        Powered by <a className="underline" href="https://github.com/copy/v86">v86</a> and the{" "}
        <a className="underline" href="https://copy.sh/v86/?profile=buildroot">upstream Buildroot image</a>.
      </p>
    </div>
  );
}
