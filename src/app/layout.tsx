import type { Metadata } from "next";
import Script from "next/script";
import "./globals.css";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { ChatAssistant } from "@/components/chat-assistant";
import { FEED_PATH, SITE_NAME, SITE_URL } from "@/lib/site";
import { getBlogLanguage } from "@/lib/localization/server";
import { messages } from "@/lib/localization/messages";
import { locales } from "@/lib/localization/locale";
import { organizationEntity } from "@/lib/social";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: SITE_NAME, template: "%s · RankCore.AI" },
  description:
    "Learn Linux, Python, coding, Kubernetes, AWS, and AI with RankCore AI tutorials, courses, and labs. Explore Claude, ChatGPT, and Gemini.",
  openGraph: { siteName: SITE_NAME, type: "website" },
  alternates: { canonical: "/" },
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const { locale, preference } = await getBlogLanguage();
  const text = messages[locale];
  return (
    <html lang={locales[locale].tag} className="h-full antialiased" suppressHydrationWarning>
      <head>
        <meta name="business-profile-verification" content="eplqKNUwx6ZZ2rqjwHnR7k2K6pqRjeDACsOWcJQgxMQ" />
        <link rel="alternate" type="application/rss+xml" title={SITE_NAME} href={FEED_PATH} />
      </head>
      <body className="min-h-full flex flex-col">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:bg-ink focus:text-bg focus:p-2">
          {text.skip}
        </a>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({ "@context": "https://schema.org", ...organizationEntity }).replace(/</g, "\\u003c"),
          }}
        />
        <SiteHeader locale={locale} preference={preference} />
        <main id="main" className="flex-1">{children}</main>
        <SiteFooter locale={locale} />
        <ChatAssistant locale={locale} />
        <Script src="https://status.rankcore.ai/visit.js" strategy="afterInteractive" />
      </body>
    </html>
  );
}
