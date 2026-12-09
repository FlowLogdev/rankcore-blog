import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { BlogTopicNav } from "@/components/blog-topic-nav";
import { Empty, PostCard } from "@/components/cards";
import { Pagination } from "@/components/pagination";
import { blogPagePath, isPageInRange, parsePageParam, totalPagesFor } from "@/lib/pagination";
import { getBlogLanguage } from "@/lib/localization/server";
import { messages } from "@/lib/localization/messages";
import { getPublishedPostsPage } from "@/lib/posts";

const description = "Technical tutorials on Linux, Python, coding, Kubernetes, AWS, and AI, including Claude, ChatGPT, and Gemini.";

export async function generateMetadata({ searchParams }: PageProps<"/blog">): Promise<Metadata> {
  const page = parsePageParam((await searchParams).page);
  if (page === null) return { title: "Blog", robots: { index: false } };

  const { total } = await getPublishedPostsPage(page);
  const totalPages = totalPagesFor(total);
  if (!isPageInRange(page, total)) return { title: "Blog", robots: { index: false } };

  return {
    title: page > 1 ? `Tech Blog, page ${page}` : "Tech Education Blog",
    description,
    alternates: { canonical: blogPagePath(page) },
    pagination: {
      previous: page > 1 ? blogPagePath(page - 1) : null,
      next: page < totalPages ? blogPagePath(page + 1) : null,
    },
  };
}

export default async function BlogIndex({ searchParams }: PageProps<"/blog">) {
  const raw = (await searchParams).page;
  const page = parsePageParam(raw);
  if (page === null) notFound();
  // ?page=1 duplicates /blog. Send it to the canonical list.
  if (raw !== undefined && page === 1) permanentRedirect("/blog");

  const [{ posts, total }, { locale }] = await Promise.all([getPublishedPostsPage(page), getBlogLanguage()]);
  const text = messages[locale];
  const totalPages = totalPagesFor(total);
  if (!isPageInRange(page, total)) notFound();

  return (
    <div className="shell py-14">
      <p className="eyebrow mb-3">{text.blog}</p>
      <h1 className="text-4xl md:text-6xl">{text.articleList}</h1>
      <p className="mt-4 max-w-2xl text-muted">{text.freeArticles}</p>
      <BlogTopicNav locale={locale} />
      <div className="mt-10">
        {posts.length ? (
          <>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {posts.map((p) => (
                <PostCard key={p.slug} post={p} locale={locale} />
              ))}
            </div>
            <Pagination page={page} totalPages={totalPages} hrefFor={blogPagePath} label={text.posts} locale={locale} />
          </>
        ) : (
          <Empty>{text.noPosts}</Empty>
        )}
      </div>
    </div>
  );
}
