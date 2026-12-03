import Link from "next/link";
import { MAIN_SITE } from "@/lib/site";
import { SocialLinks } from "./social-links";

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-line bg-[#0d121c]">
      <div className="shell grid gap-8 py-12 text-sm text-muted md:grid-cols-[1fr_auto_auto]">
        <div className="max-w-sm">
          <p className="text-base font-bold tracking-[-.05em] text-ink">RankCore<span className="text-blue">.AI</span></p>
          <p className="mt-2">Practical lessons on AI, SEO and growth — from the team behind RankCore.AI.</p>
          <div className="mt-4">
            <SocialLinks />
          </div>
        </div>
        <div className="grid gap-2">
          <Link href="/blog" className="hover:text-blue">Blog</Link>
          <Link href="/courses" className="hover:text-blue">Courses</Link>
          <Link href="/account" className="hover:text-blue">My learning</Link>
        </div>
        <div className="grid gap-2">
          <a href={MAIN_SITE} className="hover:text-blue">rankcore.ai</a>
          <a href={`${MAIN_SITE}/privacy.html`} className="hover:text-blue">Privacy</a>
          <a href={`${MAIN_SITE}/refund.html`} className="hover:text-blue">Refunds</a>
          <Link href="/refund-policy" className="hover:text-blue">Digital Products Policy</Link>
        </div>
      </div>
      <div className="shell border-t border-line py-5 pb-24 text-xs text-muted md:pb-5">© {new Date().getFullYear()} RankCore AI LLC</div>
    </footer>
  );
}
