import Link from "next/link";
import { AuthForm, AuthShell } from "@/components/auth-form";
import { bookLinkAction } from "@/app/auth/actions";
import { getUser } from "@/lib/auth";

export const metadata = { title: "My book downloads", robots: {index:false} };
export default async function BookAccess() {
  const user = await getUser();
  return <AuthShell title="My book downloads" subtitle="Enter the email you used at checkout. We’ll send a secure link to your library.">
    {user && <Link href="/account" className="btn mb-6">Open my dashboard</Link>}
    <AuthForm action={bookLinkAction} submit="Email my sign-in link"
      fields={[{name:"email",label:"Purchase email",type:"email",autoComplete:"email"}]} />
  </AuthShell>;
}
