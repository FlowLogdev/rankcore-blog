/** Public RSS document for published blog posts. Pure so the XML can be tested without a database. */

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const ILLEGAL_XML = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g;

export type FeedPostSource = {
  slug?: string | null;
  title?: string | null;
  excerpt?: string | null;
  published_at?: string | null;
  created_at?: string | null;
  status?: string | null;
};

export type FeedPost = {
  slug: string;
  title: string;
  excerpt: string;
  publishedAt: string;
};

export type RssChannel = {
  title: string;
  link: string;
  description: string;
  feedUrl: string;
  language?: string;
  siteUrl: string;
  posts: FeedPost[];
  now?: Date;
};

export function escapeXml(value: string): string {
  return value
    .replace(ILLEGAL_XML, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function validIso(value: string | null | undefined): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString();
}

/** Published posts only, newest first. Drafts and rows without a public slug or date are dropped. */
export function toFeedPosts(rows: FeedPostSource[]): FeedPost[] {
  const posts: FeedPost[] = [];
  for (const row of rows) {
    if (row.status !== "published") continue;
    const slug = row.slug?.trim() ?? "";
    const title = row.title?.replace(ILLEGAL_XML, "").trim() ?? "";
    if (!SLUG.test(slug) || !title) continue;
    const publishedAt = validIso(row.published_at) ?? validIso(row.created_at);
    if (!publishedAt) continue;
    const excerpt = row.excerpt?.replace(ILLEGAL_XML, "").trim() || title;
    posts.push({ slug, title, excerpt, publishedAt });
  }
  posts.sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt) || a.slug.localeCompare(b.slug));
  return posts;
}

function rfc822(iso: string): string | null {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date.toUTCString();
}

export function buildRssXml(channel: RssChannel): string {
  const siteUrl = channel.siteUrl.replace(/\/$/, "");
  const ordered = channel.posts
    .map((post) => ({ post, pubDate: rfc822(post.publishedAt) }))
    .filter((entry): entry is { post: FeedPost; pubDate: string } => entry.pubDate !== null)
    .sort((a, b) => Date.parse(b.post.publishedAt) - Date.parse(a.post.publishedAt) || a.post.slug.localeCompare(b.post.slug));
  const items = ordered.map(({ post, pubDate }) => {
    const link = `${siteUrl}/blog/${post.slug}`;
    return [
      "    <item>",
      `      <title>${escapeXml(post.title)}</title>`,
      `      <link>${escapeXml(link)}</link>`,
      `      <description>${escapeXml(post.excerpt)}</description>`,
      `      <pubDate>${escapeXml(pubDate)}</pubDate>`,
      `      <guid isPermaLink="true">${escapeXml(link)}</guid>`,
      "    </item>",
    ].join("\n");
  });
  const lastBuild = ordered[0]?.pubDate ?? (channel.now ?? new Date()).toUTCString();

  return [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">`,
    `  <channel>`,
    `    <title>${escapeXml(channel.title)}</title>`,
    `    <link>${escapeXml(channel.link)}</link>`,
    `    <description>${escapeXml(channel.description)}</description>`,
    `    <language>${escapeXml(channel.language ?? "en")}</language>`,
    `    <lastBuildDate>${escapeXml(lastBuild)}</lastBuildDate>`,
    `    <atom:link href="${escapeXml(channel.feedUrl)}" rel="self" type="application/rss+xml"/>`,
    ...items,
    `  </channel>`,
    `</rss>`,
    ``,
  ].join("\n");
}
