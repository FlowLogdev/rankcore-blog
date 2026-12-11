import Link from "next/link";
import { messages } from "@/lib/localization/messages";
import type { Locale } from "@/lib/localization/locale";
import { FEED_PATH, MAIN_SITE } from "@/lib/site";
import { SocialLinks } from "./social-links";

export function SiteFooter({ locale }: { locale: Locale }) {
  const text = messages[locale];
  return (
    <footer className="mt-24 border-t border-line bg-[#0d121c]">
      <div className="shell grid gap-8 py-12 text-sm text-muted md:grid-cols-[1fr_auto_auto]">
        <div className="max-w-sm">
          <p className="text-base font-bold tracking-[-.05em] text-ink">RankCore<span className="text-blue">.AI</span></p>
          <p className="mt-2">{text.footerDescription}</p>
          <div className="mt-4">
            <SocialLinks locale={locale} />
          </div>
        </div>
        <div className="grid gap-2">
          <Link href="/blog" className="hover:text-blue">{text.blog}</Link>
          <a href={FEED_PATH} className="hover:text-blue" type="application/rss+xml">{text.rssFeed}</a>
          <Link href="/courses" className="hover:text-blue">{text.courses}</Link>
          <Link href="/account" className="hover:text-blue">{text.myLearning}</Link>
        </div>
        <div className="grid gap-2">
          <a href={MAIN_SITE} className="hover:text-blue">{text.companySite}</a>
          <a href={MAIN_SITE} className="hover:text-blue">rankcore.ai</a>
          <a href={`${MAIN_SITE}/privacy.html`} className="hover:text-blue">{text.privacy}</a>
          <a href={`${MAIN_SITE}/refund.html`} className="hover:text-blue">{text.refunds}</a>
          <Link href="/refund-policy" className="hover:text-blue">{text.digitalPolicy}</Link>
        </div>
      </div>
      <div className="shell border-t border-line py-5 pb-24 text-xs text-muted md:pb-5">© {new Date().getFullYear()} RankCore AI LLC</div>
    </footer>
  );
}
