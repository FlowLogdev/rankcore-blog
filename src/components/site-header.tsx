import Link from "next/link";
import { getProfile } from "@/lib/auth";
import { BlogPresence } from "./blog-presence";
import { MobileNav } from "./mobile-nav";
import { SocialLinks } from "./social-links";

export async function SiteHeader() {
  const profile = await getProfile();
  const links = [
    { href: "/blog", label: "Blog" },
    { href: "/courses", label: "Courses" },
    { href: "/linux-lab", label: "Linux lab" },
    ...(profile ? [{ href: "/account", label: "My learning" }] : []),
    ...(profile?.is_admin ? [{ href: "/admin", label: "Admin" }] : []),
  ];
  return (
    <header className="sticky top-0 z-20 border-b border-[#242c3b] bg-[#090c13eb] backdrop-blur-lg">
      <div className="shell flex h-[68px] items-center justify-between gap-4">
        <Link href="/" className="inline-flex items-center gap-2.5 text-[1.2rem] font-bold tracking-[-.06em]" aria-label="RankCore AI blog home">
          <span className="brand-mark" aria-hidden="true" />
          <span>
            RankCore<span className="text-blue">.AI</span>
            <span className="ml-2 hidden text-xs font-semibold tracking-normal text-muted xl:inline">Blog &amp; Academy</span>
          </span>
        </Link>
        <Link href="/books" className="btn !min-h-9 shrink-0 !px-3 !py-1.5 text-sm">Buy books</Link>
        <nav aria-label="Main" className="hidden items-center gap-8 text-[.9rem] text-[#c3ccdf] lg:flex">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="hover:text-blue">{l.label}</Link>
          ))}
        </nav>
        <div className="hidden items-center gap-2 lg:flex">
          <SocialLinks compact />
          {profile ? (
            <form action="/auth/signout" method="post">
              <button className="btn btn-ghost !min-h-9 !py-1.5 text-sm">Sign out</button>
            </form>
          ) : (
            <>
              <Link href="/login" className="btn btn-ghost !min-h-9 !py-1.5 text-sm">Sign in</Link>
              <Link href="/signup" className="btn !min-h-9 !py-1.5 text-sm">Create account</Link>
            </>
          )}
        </div>
        <MobileNav links={links} signedIn={Boolean(profile)}>
          <SocialLinks />
        </MobileNav>
        <BlogPresence signedIn={Boolean(profile)} />
      </div>
    </header>
  );
}
