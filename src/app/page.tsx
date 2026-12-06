import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Empty, PostCard } from "@/components/cards";
import { totalPagesFor } from "@/lib/pagination";

export default async function Home() {
  const supabase = await createClient();
  const { data: posts, count: postCount } = await supabase
    .from("posts")
    .select("slug, title, excerpt, cover_image_url, published_at, video_uid", { count: "exact" })
    .eq("status", "published")
    .order("published_at", { ascending: false })
    .limit(6);
  const blogPages = totalPagesFor(postCount ?? 0);

  return (
    <>
      <section className="relative isolate overflow-hidden border-b border-line">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/rankcore-hero.jpg" alt="" aria-hidden="true" className="pointer-events-none absolute right-0 top-1/2 -z-10 hidden w-[min(50vw,560px)] -translate-y-1/2 opacity-70 mix-blend-lighten md:block" />
        <div className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,#080b12_10%,#080b12e6_40%,transparent_70%)]" />
        <div className="shell py-10 md:py-16">
          <h1 className="max-w-3xl text-4xl md:text-6xl">
            RankCore <span className="text-[#9bb4ff]">Blog</span>
          </h1>
          <p className="mt-4 max-w-xl text-lg text-[#bdc8dd]">
            Free articles and video tutorials on AI, SEO and growth.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/blog" className="btn">Read the blog →</Link>
            <Link href="/courses" className="btn btn-ghost">Browse courses</Link>
          </div>
        </div>
      </section>

      <section className="shell py-8">
        <h2 className="mb-6 text-3xl md:text-4xl">Latest posts</h2>
        {posts?.length ? (
          <>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {posts.map((post) => <PostCard key={post.slug} post={post} />)}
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
