import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Markdown } from "@/components/markdown";
import { StreamPlayer } from "@/components/stream-player";
import { PublishedTime } from "@/components/published-time";
import { SITE_URL } from "@/lib/site";
import { authorFromPost, blogPostingJsonLd, serializeJsonLd } from "@/lib/structured-data";
import { getBlogLanguage } from "@/lib/localization/server";
import { messages } from "@/lib/localization/messages";
import { getTranslator } from "@/lib/localization/content";
import { getProfile } from "@/lib/auth";
import { Downloads } from "@/components/downloads";
import { parseAttachments } from "@/lib/embeds";
import { PostReactions, PostReactionsProvider } from "@/components/post-reactions";
import { getReactionSnapshot } from "@/lib/reactions/data";
import { Comments } from "./comments";
import { RAG_COURSE_PATH } from "@/lib/academy-products";

const RAG_GUIDES = new Set([
  "what-is-rag-retrieval-augmented-generation-explained",
  "rag-vs-cag-retrieval-vs-cache-augmented-generation",
  "reranking-for-rag-full-guide-from-zero-to-advanced",
]);
import type { Post } from "@/lib/types";

async function getPost(slug: string) {
  const supabase = await createClient();
  const { data } = await supabase.from("posts").select("*").eq("slug", slug).maybeSingle();
  return data as Post | null;
}

/** Prefer a name already on the post. Profile names are only visible when RLS allows the read. */
async function resolveAuthor(post: Post) {
  const present = authorFromPost(post);
  if (present || !post.author_id) return present;
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.from("profiles").select("full_name").eq("id", post.author_id).maybeSingle();
    if (error) return null;
    const name = data?.full_name?.trim();
    return name ? { name } : null;
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: PageProps<"/blog/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) return {};
  return {
    title: post.title,
    description: post.excerpt ?? undefined,
    alternates: { canonical: `/blog/${post.slug}` },
    robots: post.status === "published" ? undefined : { index: false },
    openGraph: {
      type: "article",
      title: post.title,
      description: post.excerpt ?? undefined,
      publishedTime: post.published_at ?? undefined,
      images: post.cover_image_url ? [post.cover_image_url] : undefined,
    },
  };
}

export default async function PostPage({ params }: PageProps<"/blog/[slug]">) {
  const { slug } = await params;
  const postPromise = getPost(slug);
  const profilePromise = getProfile();
  const post = await postPromise;
  if (!post) notFound();
  const [profile, reactions, language, author] = await Promise.all([
    profilePromise,
    post.status === "published" ? getReactionSnapshot(post.id) : Promise.resolve(null),
    getBlogLanguage(),
    resolveAuthor(post),
  ]);
  const locale = post.status === "published" ? language.locale : "en";
  const text = messages[locale];
  const translateText = await getTranslator(locale);
  const title = translateText(post.title);
  const downloads = parseAttachments(post.attachments)
    .filter((a) => a.url)
    .map((a) => ({ ...a, href: `${a.url}?download=${encodeURIComponent(a.name)}` }));

  const jsonLd = blogPostingJsonLd({
    headline: post.title,
    description: post.excerpt,
    datePublished: post.published_at,
    dateModified: post.updated_at,
    image: post.cover_image_url,
    url: `${SITE_URL}/blog/${post.slug}`,
    author,
  });

  const ragGuide = RAG_GUIDES.has(post.slug);
  const article = (
    <article className="shell post-page max-w-3xl pt-14">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }} />
      {post.status !== "published" ? (
        <p className="mb-6 rounded-md border border-yellow-700 bg-yellow-950/40 px-3 py-2 text-sm text-yellow-200">Draft preview — only admins can see this.</p>
      ) : null}
      <Link href="/blog" className="text-sm text-blue hover:underline">← {text.allPosts}</Link>
      <h1 className="mt-4 text-4xl md:text-5xl">{title}</h1>
      <p className="mt-3 text-sm text-muted">
        <PublishedTime iso={post.published_at ?? post.created_at} locale={locale} />
        {post.tags.length > 0 ? ` · ${post.tags.join(", ")}` : null}
      </p>
      {reactions ? <PostReactions variant="compact" locale={locale} /> : null}
      {post.video_uid ? (
        <div className="mt-8"><StreamPlayer videoUid={post.video_uid} title={title} /></div>
      ) : post.cover_image_url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={post.cover_image_url} alt="" className="mt-8 w-full rounded-xl border border-line" />
      ) : null}
      <div className="mt-10"><Markdown locale={locale}>{post.content}</Markdown></div>
      <Downloads files={downloads} locale={locale} />
      {reactions ? <PostReactions variant="full" locale={locale} /> : null}
      <div className="card mt-14 flex flex-col items-start gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-semibold">{text.goDeeper}</p>
          <p className="text-sm text-muted">{ragGuide ? text.ragGuidePrompt : text.coursePrompt}</p>
        </div>
        <Link href={ragGuide ? RAG_COURSE_PATH : "/courses"} className="btn">{ragGuide ? text.ragGuideLink : text.seeCourses}</Link>
      </div>
      {post.status === "published" ? <Comments postId={post.id} slug={post.slug} profile={profile} locale={locale} /> : null}
    </article>
  );

  if (!reactions) return article;
  return (
    <PostReactionsProvider postId={post.id} initial={reactions}>
      {article}
    </PostReactionsProvider>
  );
}
