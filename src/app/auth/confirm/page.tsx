import { AuthShell } from "@/components/auth-form";
import { confirmOtpAction } from "@/app/auth/actions";

export const metadata = { title: "Confirm", robots: { index: false } };

// Email templates link here with ?token_hash=...&type=...; works across browsers/devices.
export default async function ConfirmPage({ searchParams }: PageProps<"/auth/confirm">) {
  const sp = await searchParams;
  const token_hash = typeof sp.token_hash === "string" ? sp.token_hash : "";
  const type = typeof sp.type === "string" ? sp.type : "email";
  const next = typeof sp.next === "string" ? sp.next : "";
  const recovery = type === "recovery";
  return (
    <AuthShell title={recovery ? "Reset your password" : "Confirm your email"}>
      <form action={confirmOtpAction} className="grid gap-4">
        <input type="hidden" name="token_hash" value={token_hash} />
        <input type="hidden" name="type" value={type} />
        <input type="hidden" name="next" value={next} />
        <button className="btn" disabled={!token_hash}>{recovery ? "Continue to new password" : "Confirm my account"}</button>
      </form>
    </AuthShell>
  );
}
