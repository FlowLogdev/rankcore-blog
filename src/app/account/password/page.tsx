import { AuthForm, AuthShell } from "@/components/auth-form";
import { updatePasswordAction } from "@/app/auth/actions";
import { requireUser } from "@/lib/auth";

export const metadata = { title: "New password", robots: { index: false } };

export default async function PasswordPage() {
  await requireUser("/account/password");
  return (
    <AuthShell title="Choose a new password">
      <AuthForm
        action={updatePasswordAction}
        submit="Save password"
        fields={[{ name: "password", label: "New password (8+ characters)", type: "password", autoComplete: "new-password", minLength: 8 }]}
      />
    </AuthShell>
  );
}
