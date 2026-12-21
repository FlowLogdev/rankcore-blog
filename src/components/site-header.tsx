import Link from "next/link";
import { getProfile } from "@/lib/auth";
import { BlogPresence } from "./blog-presence";
import { MobileNav } from "./mobile-nav";
import { LanguagePicker } from "./language-picker";
import { messages } from "@/lib/localization/messages";
import { MAIN_SITE } from "@/lib/site";
import type { Locale } from "@/lib/localization/locale";
import { SocialLinks } from "./social-links";

export async function SiteHeader({ locale, preference }: { locale: Locale; preference: Locale | "auto" }) {
  const text = messages[locale];
  const profile = await getProfile();
  const links = [
    { href: "/blog", label: text.blog },
    { href: "/courses", label: text.courses },
    { href: "https://academy.rankcore.ai/", label: { en: "Academy", es: "Academia", pt: "Academia" }[locale] },
    { href: "https://labs.rankcore.ai/", label: { en: "Free Coding Lab", es: "Laboratorio gratuito", pt: "Laboratório gratuito" }[locale] },
    { href: "/linux-lab", label: text.linuxLab },
    { href: MAIN_SITE, label: text.companySite },
    ...(profile ? [{ href: "/account", label: text.myLearning }] : []),
    ...(profile?.is_admin ? [{ href: "/admin", label: text.admin }] : []),
  ];
  return (
    <header className="sticky top-0 z-20 border-b border-[#242c3b] bg-[#090c13eb] backdrop-blur-lg">
      <div className="shell flex h-[68px] items-center justify-between gap-2 xl:gap-4">
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- Use native fragment scrolling for repeated logo clicks. */}
        <a href="/#top" className="inline-flex items-center gap-2.5 text-[1.2rem] font-bold tracking-[-.06em]" aria-label={text.blogHome}>
          <span className="brand-mark" aria-hidden="true" />
          <span>
            RankCore<span className="text-blue">.AI</span>
            <span className="ml-2 hidden text-xs font-semibold tracking-normal text-muted 2xl:inline">{text.blogAndAcademy}</span>
          </span>
        </a>
        <nav aria-label={text.main} className="hidden items-center gap-4 text-[.9rem] xl:gap-8 text-[#c3ccdf] xl:flex">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="hover:text-blue">{l.label}</Link>
          ))}
        </nav>
        <div className="hidden items-center gap-2 xl:flex">
          <SocialLinks compact locale={locale} />
          {profile ? (
            <form action="/auth/signout" method="post">
              <button className="btn btn-ghost !min-h-9 !py-1.5 text-sm">{text.signOut}</button>
            </form>
          ) : (
            <>
              <Link href="/login" className="btn btn-ghost !min-h-9 !py-1.5 text-sm">{text.signIn}</Link>
              <Link href="/signup" className="btn !min-h-9 !py-1.5 text-sm">{text.createAccount}</Link>
            </>
          )}
        </div>
        <div className="flex items-center gap-2">
          <LanguagePicker locale={locale} preference={preference} label={text.language} automatic={text.automatic} />
          <MobileNav links={links} signedIn={Boolean(profile)} locale={locale}>
            <SocialLinks locale={locale} />
          </MobileNav>
        </div>
        <BlogPresence signedIn={Boolean(profile)} />
      </div>
    </header>
  );
}
