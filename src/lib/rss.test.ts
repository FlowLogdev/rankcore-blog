import assert from "node:assert/strict";
import test from "node:test";
import { buildRssXml, toFeedPosts } from "./rss.ts";

const channel = {
  title: "RankCore & AI",
  link: "https://blog.rankcore.ai/blog",
  description: "Tutorials <linux>",
  feedUrl: "https://blog.rankcore.ai/rss.xml",
  siteUrl: "https://blog.rankcore.ai",
  now: new Date("2026-12-11T00:00:00.000Z"),
};

test("keeps published posts only and orders them newest first", () => {
  const posts = toFeedPosts([
    {
      status: "draft",
      slug: "secret-draft",
      title: "Do not publish",
      excerpt: "hidden",
      published_at: "2026-12-01T00:00:00.000Z",
      created_at: "2026-12-01T00:00:00.000Z",
    },
    {
      status: "published",
      slug: "older-post",
      title: "Older",
      excerpt: "first",
      published_at: "2026-01-01T00:00:00.000Z",
      created_at: "2026-01-01T00:00:00.000Z",
    },
    {
      status: "published",
      slug: "newer-post",
      title: "Newer",
      excerpt: "  ",
      published_at: "2026-06-01T15:04:05.000Z",
      created_at: "2026-01-01T00:00:00.000Z",
    },
    {
      status: "published",
      slug: "../not-a-slug",
      title: "Bad slug",
      published_at: "2026-07-01T00:00:00.000Z",
    },
    {
      status: "published",
      slug: "undated",
      title: "No date",
      published_at: null,
      created_at: "not-a-date",
    },
  ]);

  assert.deepEqual(posts.map((post) => post.slug), ["newer-post", "older-post"]);
  assert.equal(posts[0]?.excerpt, "Newer");
});

test("builds escaped RSS with title, link, description, pubDate, and guid", () => {
  const posts = toFeedPosts([
    {
      status: "published",
      slug: "older-post",
      title: "Older",
      excerpt: "First",
      published_at: "2026-01-01T00:00:00.000Z",
    },
    {
      status: "published",
      slug: "newer-post",
      title: "A & B <C>",
      excerpt: `Quotes "and' more`,
      published_at: "2026-06-01T15:04:05.000Z",
    },
  ]);
  const xml = buildRssXml({ ...channel, posts });
  const newer = xml.indexOf("https://blog.rankcore.ai/blog/newer-post");
  const older = xml.indexOf("https://blog.rankcore.ai/blog/older-post");

  assert.ok(newer > 0 && older > newer);
  assert.match(xml, /<title>A &amp; B &lt;C&gt;<\/title>/);
  assert.match(xml, /<description>Quotes &quot;and&apos; more<\/description>/);
  assert.match(xml, /<title>RankCore &amp; AI<\/title>/);
  assert.match(xml, /<description>Tutorials &lt;linux&gt;<\/description>/);
  assert.match(xml, /<pubDate>Mon, 01 Jun 2026 15:04:05 GMT<\/pubDate>/);
  assert.match(xml, /<pubDate>Thu, 01 Jan 2026 00:00:00 GMT<\/pubDate>/);
  assert.match(xml, /<guid isPermaLink="true">https:\/\/blog\.rankcore\.ai\/blog\/newer-post<\/guid>/);
  assert.match(xml, /<atom:link href="https:\/\/blog\.rankcore\.ai\/rss\.xml" rel="self" type="application\/rss\+xml"\/>/);
  assert.equal(xml.includes("secret-draft"), false);
  assert.equal(xml.includes("<script>"), false);
  assert.equal((xml.match(/<item>/g) ?? []).length, 2);
});

test("orders items newest first even when the caller does not", () => {
  const xml = buildRssXml({
    ...channel,
    posts: [
      { slug: "older-post", title: "Older", excerpt: "First", publishedAt: "2026-01-01T00:00:00.000Z" },
      { slug: "newer-post", title: "Newer", excerpt: "Second", publishedAt: "2026-06-01T15:04:05.000Z" },
    ],
  });
  assert.ok(xml.indexOf("/blog/newer-post") < xml.indexOf("/blog/older-post"));
});

test("an empty published list is still a valid channel", () => {
  const xml = buildRssXml({ ...channel, posts: [] });
  assert.match(xml, /<rss version="2.0"/);
  assert.match(xml, /<lastBuildDate>Fri, 11 Dec 2026 00:00:00 GMT<\/lastBuildDate>/);
  assert.equal(xml.includes("<item>"), false);
});
