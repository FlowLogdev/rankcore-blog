import Link from "next/link";
import { AGENTIC_AI_ROADMAP_SLUG } from "@/lib/academy-products";
import { createClient } from "@/lib/supabase/server";
import { CourseCard, Empty, PostCard } from "@/components/cards";
import { totalPagesFor } from "@/lib/pagination";
import type { Course, Post } from "@/lib/types";


export default async function Home() {
  const supabase = await createClient();
  const [{ data: posts, count: postCount }, { data: courses }] = await Promise.all([
    supabase
      .from("posts")
      .select("slug, title, excerpt, cover_image_url, published_at, video_uid", { count: "exact" })
      .eq("status", "published")
      .order("published_at", { ascending: false })
      .limit(6),
    supabase
      .from("courses")
      .select("id, slug, title, subtitle, cover_image_url, price_cents, currency, lessons(count)")
      .eq("status", "published")
      .order("created_at", { ascending: false })
      .limit(3),
  ]);
  const blogPages = totalPagesFor(postCount ?? 0);

  return (
    <>
      <section className="relative isolate overflow-hidden border-b border-line">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/rankcore-hero.jpg" alt="" aria-hidden="true" className="pointer-events-none absolute right-0 top-1/2 -z-10 hidden w-[min(50vw,560px)] -translate-y-1/2 opacity-70 mix-blend-lighten md:block" />
        <div className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,#080b12_10%,#080b12e6_40%,transparent_70%)]" />
        <div className="shell py-20 md:py-28">
          <p className="eyebrow mb-5">Blog &amp; Academy</p>
          <h1 className="max-w-3xl text-5xl md:text-7xl">
            Learn to rank, grow and build with <span className="text-[#9bb4ff]">AI</span>.
          </h1>
          <p className="mt-6 max-w-xl text-lg text-[#bdc8dd]">
            Free articles and video tutorials, plus step-by-step courses you can take at your own pace.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/courses" className="btn">Browse courses →</Link>
            <Link href="/blog" className="btn btn-ghost">Read the blog</Link>
          </div>
        </div>
      </section>

      <section className="shell py-16">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <p className="eyebrow mb-2">Academy</p>
            <h2 className="text-3xl md:text-4xl">Courses</h2>
          </div>
          <Link href="/courses" className="text-sm text-blue hover:underline">All courses →</Link>
        </div>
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
        ) : (
          <Empty>New courses are coming soon.</Empty>
        )}
      </section>

      <section className="shell py-8">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <p className="eyebrow mb-2">Blog</p>
            <h2 className="text-3xl md:text-4xl">Latest posts</h2>
          </div>
          <Link href="/blog" className="text-sm text-blue hover:underline">All posts →</Link>
        </div>
        {posts?.length ? (
          <>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {posts.map((p) => <PostCard key={p.slug} post={p as Post} />)}
            </div>
            <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-2">
              <Link href="/blog" className="btn btn-ghost">Browse all posts →</Link>
              {postCount !== null && blogPages > 0 && (
                <p className="text-sm text-muted">
                  {postCount} {postCount === 1 ? "post" : "posts"} · {blogPages} {blogPages === 1 ? "page" : "pages"}
                </p>
              )}
            </div>
          </>
        ) : (
          <Empty>The first posts are on their way.</Empty>
        )}
      </section>
    </>
  );
}
