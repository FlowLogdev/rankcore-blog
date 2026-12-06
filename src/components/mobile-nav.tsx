"use client";

import Link from "next/link";
import { messages } from "@/lib/localization/messages";
import type { Locale } from "@/lib/localization/locale";
import { useState, type ReactNode } from "react";

export function MobileNav({
  links,
  signedIn,
  locale,
  children,
}: {
  links: { href: string; label: string }[];
  signedIn: boolean;
  locale: Locale;
  children?: ReactNode;
}) {
  const text = messages[locale];
  const [open, setOpen] = useState(false);
  return (
    <div className="xl:hidden">
      <button
        className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-md border border-line px-3 text-sm"
        aria-expanded={open}
        aria-controls="mobile-menu"
        onClick={() => setOpen((o) => !o)}
      >
        {open ? text.close : text.menu}
      </button>
      {open && (
        <div id="mobile-menu" className="absolute inset-x-0 top-[68px] border-b border-line bg-bg">
          <div className="shell grid gap-1 py-4">
            {links.map((l) => (
              <Link key={l.href} href={l.href} className="rounded px-2 py-2.5 hover:bg-panel" onClick={() => setOpen(false)}>
                {l.label}
              </Link>
            ))}
            {signedIn ? (
              <form action="/auth/signout" method="post">
                <button className="w-full rounded px-2 py-2.5 text-left hover:bg-panel">{text.signOut}</button>
              </form>
            ) : (
              <>
                <Link href="/login" className="rounded px-2 py-2.5 hover:bg-panel" onClick={() => setOpen(false)}>{text.signIn}</Link>
                <Link href="/signup" className="btn mt-2" onClick={() => setOpen(false)}>{text.createAccount}</Link>
              </>
            )}
            {children ? <div className="mt-3 border-t border-line pt-3">{children}</div> : null}
          </div>
        </div>
      )}
    </div>
  );
}
