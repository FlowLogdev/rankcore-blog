import "server-only";
import { fetchPublishedPostRows } from "@/lib/rss-feed";
import { buildRssXml, toFeedPosts } from "@/lib/rss";
import { SITE_NAME, SITE_URL } from "@/lib/site";

const FEED_DESCRIPTION =
  "Learn Linux, Python, coding, Kubernetes, AWS, and AI with RankCore AI tutorials, courses, and labs.";

export async function rssFeedResponse(): Promise<Response> {
  const posts = toFeedPosts(await fetchPublishedPostRows());
  const xml = buildRssXml({
    title: SITE_NAME,
    link: `${SITE_URL}/blog`,
    description: FEED_DESCRIPTION,
    feedUrl: `${SITE_URL}/rss.xml`,
    language: "en",
    siteUrl: SITE_URL,
    posts,
  });
  return new Response(xml, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
    },
  });
}
