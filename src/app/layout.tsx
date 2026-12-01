import type { Metadata } from "next";
import Script from "next/script";
import "./globals.css";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { ChatAssistant } from "@/components/chat-assistant";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import { organizationEntity } from "@/lib/social";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: SITE_NAME, template: "%s · RankCore.AI" },
  description:
    "Guides, video lessons and online courses on AI, SEO and growth from RankCore.AI.",
  openGraph: { siteName: SITE_NAME, type: "website" },
  alternates: { canonical: "/" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased" suppressHydrationWarning>
      <body className="min-h-full flex flex-col">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:bg-ink focus:text-bg focus:p-2">
          Skip to content
        </a>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({ "@context": "https://schema.org", ...organizationEntity }).replace(/</g, "\\u003c"),
          }}
        />
        <SiteHeader />
        <main id="main" className="flex-1">{children}</main>
        <SiteFooter />
        <ChatAssistant />
        <Script src="https://status.rankcore.ai/visit.js" strategy="afterInteractive" />
      </body>
    </html>
  );
}
