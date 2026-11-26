import Link from "next/link";
import { AuthForm, AuthShell } from "@/components/auth-form";
import { signInAction } from "@/app/auth/actions";
import { safeNext } from "@/lib/site";

export const metadata = { title: "Sign in", robots: { index: false } };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const sp = await searchParams;
  const next = safeNext(typeof sp.next === "string" ? sp.next : null);
  const error = typeof sp.error === "string" ? sp.error : null;
  return (
    <AuthShell title="Sign in" subtitle="Access your courses and progress.">
      {error && <p role="alert" className="mb-4 text-sm text-[#ffb4c0]">{error}</p>}
      <AuthForm
        action={signInAction}
        submit="Sign in"
        hidden={{ next }}
        fields={[
          { name: "email", label: "Email", type: "email", autoComplete: "email" },
          { name: "password", label: "Password", type: "password", autoComplete: "current-password" },
        ]}
      />
      <div className="mt-5 flex justify-between text-sm">
        <Link href="/forgot-password" className="text-blue hover:underline">Forgot password?</Link>
        <Link href={`/signup?next=${encodeURIComponent(next)}`} className="text-blue hover:underline">Create account</Link>
      </div>
    </AuthShell>
  );
}
