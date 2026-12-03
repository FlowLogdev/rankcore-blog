"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

// Default Supabase email templates may return an implicit session fragment.
// Custom token-hash templates use the existing /auth/confirm flow instead.
export default function ConfirmBookLink() {
  const [failed,setFailed] = useState(false);
  useEffect(() => {
    const tokens = new URLSearchParams(location.hash.slice(1));
    const access_token = tokens.get("access_token");
    const refresh_token = tokens.get("refresh_token");
    if (!access_token || !refresh_token) { location.replace("/books/access"); return; }
    const client = createClient();
    void client.auth.setSession({access_token,refresh_token}).then(({error}) => {
      history.replaceState(null,"",location.pathname);
      if (error) setFailed(true);
      else location.replace("/account");
    }).catch(() => setFailed(true));
  },[]);
  return <div className="shell py-16"><h1 className="text-3xl">{failed ? "Request a fresh sign-in link" : "Opening your book library…"}</h1>
    <Link className="mt-5 inline-block text-blue underline" href="/books/access">Email me a sign-in link</Link></div>;
}
