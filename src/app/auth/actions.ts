"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { safeNext, SITE_URL } from "@/lib/site";

export type FormState = { error?: string; message?: string } | null;

export async function signInAction(_: FormState, formData: FormData): Promise<FormState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const next = safeNext(String(formData.get("next") ?? ""));
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    return { error: error.message === "Email not confirmed" ? "Please confirm your email first — check your inbox." : "Incorrect email or password." };
  }
  redirect(next);
}

export async function signUpAction(_: FormState, formData: FormData): Promise<FormState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const fullName = String(formData.get("full_name") ?? "").trim();
  const next = safeNext(String(formData.get("next") ?? ""));
  if (password.length < 8) return { error: "Use at least 8 characters for your password." };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: fullName || null },
      emailRedirectTo: `${SITE_URL}/auth/callback?next=${encodeURIComponent(next)}`,
    },
  });
  if (error) return { error: error.message };
  // Email confirmation disabled → session exists immediately.
  if (data.session) redirect(next);
  return { message: `Almost done! We sent a confirmation link to ${email}. Click it to activate your account.` };
}

export async function forgotPasswordAction(_: FormState, formData: FormData): Promise<FormState> {
  const email = String(formData.get("email") ?? "").trim();
  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${SITE_URL}/auth/callback?next=/account/password`,
  });
  return { message: "If an account exists for that email, a reset link is on its way." };
}

export async function updatePasswordAction(_: FormState, formData: FormData): Promise<FormState> {
  const password = String(formData.get("password") ?? "");
  if (password.length < 8) return { error: "Use at least 8 characters." };
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: error.message };
  redirect("/account?updated=1");
}

/** Verifies a token_hash link only on explicit POST, so email link scanners can't consume it. */
export async function confirmOtpAction(formData: FormData) {
  const token_hash = String(formData.get("token_hash") ?? "");
  const type = String(formData.get("type") ?? "email") as "email" | "recovery" | "signup" | "invite" | "magiclink" | "email_change";
  const next = safeNext(String(formData.get("next") ?? ""), type === "recovery" ? "/account/password" : "/account");
  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({ token_hash, type });
  if (error) redirect(`/login?error=${encodeURIComponent("That link is invalid or has expired. Please try again.")}`);
  redirect(next);
}

export async function bookLinkAction(_: FormState, formData: FormData): Promise<FormState> {
  const email = String(formData.get("email") ?? "").trim();
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({ email, options: {
    emailRedirectTo: SITE_URL + "/auth/callback", shouldCreateUser: true,
  } });
  if (error) return {error:"We couldn’t send the link. Check the address and try again in a minute."};
  return {message:"Check your inbox for your RankCore sign-in link. Open it to see your purchased books."};
}
