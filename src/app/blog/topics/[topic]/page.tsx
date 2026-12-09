import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { BlogTopicNav } from "@/components/blog-topic-nav";
import { Empty, PostCard } from "@/components/cards";
import { Pagination } from "@/components/pagination";
import { BLOG_TOPICS, blogTopicPath } from "@/lib/blog-topics";
import { messages } from "@/lib/localization/messages";
import { getBlogLanguage } from "@/lib/localization/server";
import { isPageInRange, parsePageParam, totalPagesFor } from "@/lib/pagination";
import { getPublishedPostsPage } from "@/lib/posts";

type TopicPageProps = PageProps<"/blog/topics/[topic]">;

async function getTopicPage({ params, searchParams }: TopicPageProps) {
  const [{ topic: slug }, { page: raw }] = await Promise.all([params, searchParams]);
  const topic = BLOG_TOPICS.find((item) => item.slug === slug);
  const page = parsePageParam(raw);
  if (!topic || page === null) notFound();
  if (raw !== undefined && page === 1) permanentRedirect(blogTopicPath(topic));

  const { posts, total } = await getPublishedPostsPage(page, topic);
  if (!isPageInRange(page, total)) notFound();
  return { topic, page, posts, totalPages: totalPagesFor(total) };
}

export async function generateMetadata(props: TopicPageProps): Promise<Metadata> {
  const { topic, page, totalPages } = await getTopicPage(props);
  return {
    title: page > 1 ? `${topic.label} Tutorials, page ${page}` : `${topic.label} Tutorials`,
    description: topic.description,
    alternates: { canonical: blogTopicPath(topic, page) },
    robots: totalPages ? undefined : { index: false },
    pagination: {
      previous: page > 1 ? blogTopicPath(topic, page - 1) : null,
      next: page < totalPages ? blogTopicPath(topic, page + 1) : null,
    },
  };
}

export default async function TopicPage(props: TopicPageProps) {
  const [{ topic, page, posts, totalPages }, { locale }] = await Promise.all([getTopicPage(props), getBlogLanguage()]);
  const text = messages[locale];

  return (
    <div className="shell py-14">
      <Link className="eyebrow mb-3 inline-block hover:text-ink" href="/blog">{text.allPosts}</Link>
      <h1 className="text-4xl md:text-6xl">{topic.label}</h1>
      <p className="mt-4 max-w-2xl text-muted" lang="en">{topic.description}</p>
      <BlogTopicNav locale={locale} activeTopic={topic} />
      <div className="mt-10">
        {posts.length ? (
          <>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {posts.map((post) => <PostCard key={post.slug} post={post} locale={locale} />)}
            </div>
            <Pagination page={page} totalPages={totalPages} hrefFor={(next) => blogTopicPath(topic, next)} label={text.posts} locale={locale} />
          </>
        ) : <Empty>{text.noPosts}</Empty>}
      </div>
    </div>
  );
}
