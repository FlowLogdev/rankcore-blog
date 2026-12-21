import Link from "next/link";
import { BlogTopicNav } from "@/components/blog-topic-nav";
import { createClient } from "@/lib/supabase/server";
import { Empty, PostCard } from "@/components/cards";
import { getBlogLanguage } from "@/lib/localization/server";
import { messages } from "@/lib/localization/messages";
import { totalPagesFor } from "@/lib/pagination";

export default async function Home() {
  const [{ locale }, supabase] = await Promise.all([getBlogLanguage(), createClient()]);
  const text = messages[locale];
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
            RankCore <span className="text-[#9bb4ff]">{text.blog}</span>
          </h1>
          <p className="mt-4 max-w-xl text-lg text-[#bdc8dd]">
            {text.freeArticles}
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/blog" className="btn">{text.readBlog} →</Link>
            <Link href="/courses" className="btn btn-ghost">{text.browseCourses}</Link>
            <Link href="https://academy.rankcore.ai/" className="btn btn-ghost">{({ en: "RankCore AI Academy", es: "Academia RankCore AI", pt: "Academia RankCore AI" })[locale]}</Link>
          </div>
          <BlogTopicNav locale={locale} />
        </div>
      </section>

      <section className="shell py-8">
        <h2 className="mb-6 text-3xl md:text-4xl">{text.latestPosts}</h2>
        {posts?.length ? (
          <>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {posts.map((post) => <PostCard key={post.slug} post={post} locale={locale} />)}
            </div>
            <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-2">
              <Link href="/blog" className="btn btn-ghost">{text.browsePosts} →</Link>
              {postCount !== null && blogPages > 0 && (
                <p className="text-sm text-muted">
                  {text.postCount(postCount)} · {text.pageCount(blogPages)}
                </p>
              )}
            </div>
          </>
        ) : (
          <Empty>{text.firstPosts}</Empty>
        )}
      </section>
    </>
  );
}
