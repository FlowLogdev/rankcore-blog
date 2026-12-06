import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getUser, isEnrolled } from "@/lib/auth";
import { Markdown } from "@/components/markdown";
import { StreamPlayer } from "@/components/stream-player";
import { formatDuration, formatPrice, SITE_URL } from "@/lib/site";
import { organizationEntity } from "@/lib/social";
import type { Course, Lesson } from "@/lib/types";
import { AGENTIC_AI_ROADMAP_SLUG, RAG_COURSE_DESCRIPTION, RAG_COURSE_SLUG } from "@/lib/academy-products";
import { pythonSimulatorEnabled } from "@/lib/python-simulator";
import { DigitalRefundCallout } from "@/components/digital-refund-notice";
import { enrollAction } from "./actions";

async function getCourse(slug: string) {
  const supabase = await createClient();
  const { data } = await supabase.from("courses").select("*").eq("slug", slug).maybeSingle();
  if (!data) return null;
  const { data: lessons } = await supabase
    .from("lessons")
    .select("id, course_id, title, description, video_uid, duration_seconds, position, is_preview")
    .eq("course_id", data.id)
    .order("position");
  return { course: data as Course, lessons: (lessons ?? []) as Lesson[] };
}

export async function generateMetadata({ params }: PageProps<"/courses/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const res = await getCourse(slug);
  if (!res) return {};
  const { course } = res;
  const description = course.slug === RAG_COURSE_SLUG ? RAG_COURSE_DESCRIPTION : course.subtitle ?? undefined;
  return {
    title: course.title,
    description,
    robots: course.status === "published" ? undefined : { index: false },
    alternates: { canonical: `/courses/${course.slug}` },
    openGraph: { title: course.title, description, images: course.cover_image_url ? [course.cover_image_url] : undefined },
  };
}

export default async function CoursePage({ params, searchParams }: PageProps<"/courses/[slug]">) {
  const { slug } = await params;
  const sp = await searchParams;
  const res = await getCourse(slug);
  if (!res) notFound();
  const { course, lessons } = res;

  const ragEbook = course.slug === RAG_COURSE_SLUG;
  const roadmapEbook = course.slug === AGENTIC_AI_ROADMAP_SLUG;
  const ebook = ragEbook || roadmapEbook;
  const user = await getUser();
  const enrolled = user ? await isEnrolled(user.id, course.id) : false;
  const totalSeconds = lessons.reduce((s, l) => s + (l.duration_seconds ?? 0), 0);

  const heading = (
    <>
      <p className="eyebrow mb-3">{ebook ? "Ebook + Python labs" : "Course"}</p>
      <h1 className="text-4xl md:text-5xl">{course.title}</h1>
      {course.subtitle && <p className="mt-4 text-lg text-[#bdc8dd]">{course.subtitle}</p>}
      {ragEbook && <p className="mt-2 text-muted">458-page ebook and companion Python labs by Fabio Almeida</p>}
    </>
  );

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Course",
    name: course.title,
    description: ragEbook ? RAG_COURSE_DESCRIPTION : course.subtitle ?? course.title,
    url: `${SITE_URL}/courses/${course.slug}`,
    provider: organizationEntity,
    offers: { "@type": "Offer", price: (course.price_cents / 100).toFixed(2), priceCurrency: course.currency.toUpperCase(), category: course.price_cents ? "Paid" : "Free" },
  };

  return (
    <div className="shell py-14">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      {sp.canceled && (
        <p className="mb-6 rounded-md border border-line bg-panel px-4 py-3 text-sm text-muted">Checkout was canceled — you haven&apos;t been charged.</p>
      )}
      <Link href="/courses" className="text-sm text-blue hover:underline">← All courses</Link>
      {ebook && <header className="mt-6">{heading}</header>}
      <div className="mt-6 grid gap-10 lg:grid-cols-[1fr_360px]">
        <div className="min-w-0">
          {!ebook && heading}
          <div className="mt-8">
            {course.trailer_video_uid ? (
              <StreamPlayer videoUid={course.trailer_video_uid} title={`${course.title} trailer`} />
            ) : course.cover_image_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={course.cover_image_url} alt="" className="w-full rounded-xl border border-line" />
            ) : null}
          </div>
          <div className="mt-10"><Markdown>{course.description}</Markdown></div>

          {(!ebook || lessons.length > 0) && <>
          <h2 className="mt-14 text-2xl">Curriculum</h2>
          <p className="mt-1 text-sm text-muted">
            {lessons.length} lesson{lessons.length === 1 ? "" : "s"}
            {totalSeconds > 0 && ` · ${Math.round(totalSeconds / 60)} min total`}
          </p>
          <ol className="card mt-5 divide-y divide-line">
            {lessons.map((l, i) => {
              const open = enrolled || l.is_preview;
              return (
                <li key={l.id} className="flex items-center gap-4 px-5 py-4">
                  <span className="w-6 text-sm text-muted">{i + 1}</span>
                  <div className="min-w-0 flex-1">
                    {open ? (
                      <Link href={`/learn/${course.slug}/${l.id}`} className="hover:text-blue">{l.title}</Link>
                    ) : (
                      <span>{l.title}</span>
                    )}
                    {l.is_preview && !enrolled && <span className="ml-2 rounded bg-[#1b2a4a] px-1.5 py-0.5 text-xs text-blue">Free preview</span>}
                  </div>
                  <span className="text-sm text-muted">{formatDuration(l.duration_seconds)}</span>
                  {!open && <span aria-label="Locked" title="Enroll to unlock">🔒</span>}
                </li>
              );
            })}
            {lessons.length === 0 && <li className="px-5 py-6 text-sm text-muted">Lessons are being recorded.</li>}
          </ol>
          </>}
        </div>

        <aside className={`${ebook ? "order-first lg:order-none " : ""}lg:sticky lg:top-24 lg:self-start`}>
          <div className="card p-6">
            <p className="text-3xl font-bold">{formatPrice(course.price_cents, course.currency)}</p>
            <p className="mt-1 text-sm text-muted">{course.price_cents ? (ebook ? "One-time purchase · PDF and Python labs ZIP" : "One-time payment · lifetime access") : "Free with an account"}</p>
            {roadmapEbook && pythonSimulatorEnabled() && (
              <p className="mt-2 text-xs text-muted">The online Python Simulator is a separate subscription.</p>
            )}
            {course.status !== "published" ? (
              <p className="mt-6 text-sm text-yellow-200">Draft — publish this course to sell it.</p>
            ) : enrolled ? (
              <Link href={`/learn/${course.slug}`} className="btn mt-6 w-full">{ebook ? "Access ebook and labs" : "Continue learning →"}</Link>
            ) : (
              <>
                <form action={enrollAction} className="mt-6">
                  <input type="hidden" name="course_id" value={course.id} />
                  <button className="btn w-full">{course.price_cents ? (ebook ? "Buy ebook" : "Buy course") : "Enroll for free"}</button>
                </form>
                {course.price_cents > 0 ? <DigitalRefundCallout /> : null}
              </>
            )}
            {!user && !enrolled && <p className="mt-3 text-xs text-muted">You&apos;ll create an account first, so your course is saved to it.</p>}
            <ul className="mt-6 grid gap-2 text-sm text-[#c3ccdf]">
              {ebook ? (
                <>
                  <li>✓ {ragEbook ? "458-page ebook and companion Python labs" : "Ebook and Python project files"}</li>
                  <li>✓ Download from your RankCore account</li>
                  {lessons.length > 0 && <li>✓ {lessons.length} video {lessons.length === 1 ? "lesson" : "lessons"}</li>}
                </>
              ) : (
                <>
                  <li>✓ {lessons.length} video lessons</li>
                  <li>✓ Watch on desktop, tablet or phone</li>
                  <li>✓ Track your progress</li>
                </>
              )}
              {course.price_cents > 0 && <li>✓ Secure checkout by Stripe</li>}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
