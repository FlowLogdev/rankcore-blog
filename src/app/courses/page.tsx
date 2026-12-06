import Link from "next/link";
import { AGENTIC_AI_ROADMAP_SLUG } from "@/lib/academy-products";
import { pythonSimulatorEnabled } from "@/lib/python-simulator";
import { DigitalRefundBanner } from "@/components/digital-refund-notice";
import { HANDBOOK } from "@/lib/linux-lab/product";
import { buyBook } from "@/app/linux-lab/actions";
import { formatPrice } from "@/lib/site";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { CourseCard } from "@/components/cards";
import type { Course } from "@/lib/types";

export const metadata: Metadata = {
  title: "Courses",
  description: "Explore RankCore courses, the Python Simulator, and the Linux Command Handbook.",
  alternates: { canonical: "/courses" },
};

export default async function CoursesPage() {
  const supabase = await createClient();
  const { data: courses } = await supabase
    .from("courses")
    .select("id, slug, title, subtitle, cover_image_url, price_cents, currency, lessons(count)")
    .eq("status", "published")
    .order("created_at", { ascending: false });

  return (
    <div className="shell py-14">
      <p className="eyebrow mb-3">Academy</p>
      <h1 className="text-4xl md:text-6xl">Courses</h1>
      <DigitalRefundBanner />
      <p className="mt-6 max-w-xl text-muted">Explore self-paced courses and hands-on practice.</p>
      <section className="card mt-8 max-w-4xl p-6">
        <h2 className="text-2xl"><Link href="/python-simulator">Python Simulator</Link></h2>
        <p className="my-4 max-w-2xl text-muted">
          {pythonSimulatorEnabled()
            ? "Practice Python in your browser with 30 exercises for $19.99 per month."
            : "Work through 30 free exercises and run Python in your browser."}
        </p>
        <Link href="/python-simulator" className="btn">Open Python Simulator</Link>
      </section>
      <section className="card mt-8 max-w-4xl p-6">
        <h2 className="text-2xl"><Link href="/linux-lab">Linux Command Handbook</Link></h2>
        <p className="mt-2 text-blue">Fabio Almeida · PDF and browser lab</p>
        <p className="my-4 max-w-2xl text-muted">{HANDBOOK.description}</p>
        <form action={buyBook}><button className="btn">Purchase handbook · {formatPrice(HANDBOOK.cents, HANDBOOK.currency)}</button></form>
        <Link className="mt-4 inline-block text-blue" href="/linux-lab">Access your book or redeem a code</Link>
      </section>
      <div className="mt-10">
        {courses?.length ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {courses.map((c) => (
              <CourseCard
                key={c.slug}
                course={c as unknown as Course}
                lessons={(c.lessons as unknown as { count: number }[])?.[0]?.count}
                ebookPurchaseId={c.slug === AGENTIC_AI_ROADMAP_SLUG ? c.id : undefined}
              />
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}
