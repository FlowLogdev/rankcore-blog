import Link from "next/link";
import { AGENTIC_AI_ROADMAP_SLUG, ENCRYPTION_EBOOK_SLUG } from "@/lib/academy-products";
import { pythonSimulatorEnabled } from "@/lib/python-simulator";
import { DigitalRefundBanner } from "@/components/digital-refund-notice";
import { HANDBOOK } from "@/lib/linux-lab/product";
import { buyBook } from "@/app/linux-lab/actions";
import { formatPrice } from "@/lib/site";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { getBlogLanguage } from "@/lib/localization/server";
import { messages } from "@/lib/localization/messages";
import { CourseCard } from "@/components/cards";
import type { Course } from "@/lib/types";

export const metadata: Metadata = {
  title: "Courses",
  description: "Explore RankCore courses, the Python Simulator, and the Linux Command Handbook.",
  alternates: { canonical: "/courses" },
};

export default async function CoursesPage() {
  const [supabase, { locale }] = await Promise.all([createClient(), getBlogLanguage()]);
  const text = messages[locale];
  const { data: courses } = await supabase
    .from("courses")
    .select("id, slug, title, subtitle, cover_image_url, price_cents, currency, lessons(count)")
    .eq("status", "published")
    .order("created_at", { ascending: false });

  return (
    <div className="shell py-14">
      <p className="eyebrow mb-3">{text.academy}</p>
      <h1 className="text-4xl md:text-6xl">{text.courses}</h1>
      <DigitalRefundBanner locale={locale} />
      <p className="mt-6 max-w-xl text-muted">{text.courseDescription}</p>
      <section className="card mt-8 max-w-4xl p-6">
        <h2 className="text-2xl"><Link href="/python-simulator">Python Simulator</Link></h2>
        <p className="my-4 max-w-2xl text-muted">
          {pythonSimulatorEnabled()
            ? text.paidPython
            : text.freePython}
        </p>
        <Link href="/python-simulator" className="btn">{text.openPython}</Link>
      </section>
      <section className="card mt-8 max-w-4xl p-6">
        <h2 className="text-2xl"><Link href="/linux-lab">Linux Command Handbook</Link></h2>
        <p className="mt-2 text-blue">Fabio Almeida · {text.pdfLab}</p>
        <p className="my-4 max-w-2xl text-muted">{locale === "en" ? HANDBOOK.description : text.handbookDescription}</p>
        <form action={buyBook}><button className="btn">{text.buyHandbook} · {formatPrice(HANDBOOK.cents, HANDBOOK.currency)}</button></form>
        <Link className="mt-4 inline-block text-blue" href="/linux-lab">{text.redeemHandbook}</Link>
      </section>
      <div className="mt-10">
        {courses?.length ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {courses.map((c) => (
              <CourseCard
                key={c.slug}
                locale={locale}
                course={c as unknown as Course}
                lessons={(c.lessons as unknown as { count: number }[])?.[0]?.count}
                ebookPurchaseId={c.slug === AGENTIC_AI_ROADMAP_SLUG || c.slug === ENCRYPTION_EBOOK_SLUG ? c.id : undefined}
              />
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}
