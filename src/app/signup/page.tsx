import Link from "next/link";
import { AuthForm, AuthShell } from "@/components/auth-form";
import { signUpAction } from "@/app/auth/actions";
import { safeNext } from "@/lib/site";

export const metadata = { title: "Create account", robots: { index: false } };

export default async function SignupPage({ searchParams }: PageProps<"/signup">) {
  const sp = await searchParams;
  const next = safeNext(typeof sp.next === "string" ? sp.next : null);
  return (
    <AuthShell title="Create your account" subtitle="Your purchased courses are saved to this account.">
      <AuthForm
        action={signUpAction}
        submit="Create account"
        hidden={{ next }}
        fields={[
          { name: "full_name", label: "Name", type: "text", autoComplete: "name", required: false },
          { name: "email", label: "Email", type: "email", autoComplete: "email" },
          { name: "password", label: "Password (8+ characters)", type: "password", autoComplete: "new-password", minLength: 8 },
        ]}
      />
      <p className="mt-5 text-sm text-muted">
        Already have an account? <Link href={`/login?next=${encodeURIComponent(next)}`} className="text-blue hover:underline">Sign in</Link>
      </p>
    </AuthShell>
  );
}
