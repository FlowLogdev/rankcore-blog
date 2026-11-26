import { AuthForm, AuthShell } from "@/components/auth-form";
import { forgotPasswordAction } from "@/app/auth/actions";

export const metadata = { title: "Reset password", robots: { index: false } };

export default function ForgotPage() {
  return (
    <AuthShell title="Reset your password" subtitle="We'll email you a link to choose a new one.">
      <AuthForm action={forgotPasswordAction} submit="Send reset link" fields={[{ name: "email", label: "Email", type: "email", autoComplete: "email" }]} />
    </AuthShell>
  );
}
