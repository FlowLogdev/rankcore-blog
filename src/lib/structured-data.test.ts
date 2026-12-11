import assert from "node:assert/strict";
import test from "node:test";
import {
  BLOG_URL,
  BLOG_WEBSITE_ID,
  MAIN_WEBSITE_ID,
  ORGANIZATION_ID,
  authorFromPost,
  blogPostingJsonLd,
  dedupeUrls,
  organizationAuthor,
  organizationEntity,
  serializeJsonLd,
  siteGraph,
  websiteEntity,
} from "./structured-data.ts";

const REQUIRED_SAME_AS = [
  "https://www.facebook.com/people/RankCore-AI-LLC/61596525461946/",
  "https://www.instagram.com/rankcore.ai/",
  "https://www.tiktok.com/@rankcore.ai",
  "https://www.youtube.com/@RankcoreAI",
  "https://blog.rankcore.ai",
  "https://whop.com/rankcore-ai/",
  "https://x.com/RankCoreAI",
  "https://github.com/FlowLogdev",
];

test("organization uses the company id and keeps each official profile once", () => {
  assert.equal(organizationEntity["@type"], "Organization");
  assert.equal(organizationEntity["@id"], ORGANIZATION_ID);
  assert.equal(organizationEntity.name, "RankCore AI LLC");
  assert.equal(organizationEntity.url, "https://rankcore.ai");
  assert.deepEqual(organizationEntity.sameAs, REQUIRED_SAME_AS);
  assert.equal(new Set(organizationEntity.sameAs).size, organizationEntity.sameAs.length);
});

test("dedupes profile URLs without changing the first spelling", () => {
  assert.deepEqual(
    dedupeUrls([
      "https://www.youtube.com/@RankcoreAI",
      "https://www.YouTube.com/@RankcoreAI/",
      " https://www.instagram.com/rankcore.ai/ ",
      "https://www.instagram.com/rankcore.ai",
      "",
    ]),
    ["https://www.youtube.com/@RankcoreAI", "https://www.instagram.com/rankcore.ai/"],
  );
});

test("website points at the blog and the RankCore AI organization", () => {
  assert.equal(websiteEntity["@type"], "WebSite");
  assert.equal(websiteEntity["@id"], BLOG_WEBSITE_ID);
  assert.equal(websiteEntity.name, "RankCore AI Blog & Academy");
  assert.equal(websiteEntity.url, BLOG_URL);
  assert.deepEqual(websiteEntity.publisher, { "@id": ORGANIZATION_ID });
  assert.deepEqual(websiteEntity.isPartOf, { "@id": MAIN_WEBSITE_ID });
  assert.deepEqual(siteGraph["@graph"], [organizationEntity, websiteEntity]);
});

test("blog posts publish as RankCore AI and fall back to the company author", () => {
  const jsonLd = blogPostingJsonLd({
    headline: "Hello <world>",
    description: "",
    datePublished: null,
    dateModified: "2026-01-01T00:00:00.000Z",
    image: "  ",
    url: "https://blog.rankcore.ai/blog/hello",
    author: null,
  });
  assert.equal(jsonLd.publisher["@id"], ORGANIZATION_ID);
  assert.equal(jsonLd.publisher.name, "RankCore AI LLC");
  assert.equal(jsonLd.publisher.url, "https://rankcore.ai");
  assert.deepEqual(jsonLd.author, organizationAuthor);
  assert.deepEqual(organizationAuthor, {
    "@type": "Organization",
    name: "RankCore AI LLC",
    url: "https://rankcore.ai",
  });

  const raw = serializeJsonLd(jsonLd);
  assert.equal(raw.includes("undefined"), false);
  assert.equal(raw.includes("null"), false);
  assert.match(raw, /\\u003c/);
  const parsed = JSON.parse(raw) as {
    headline: string;
    description?: string;
    image?: string;
    datePublished?: string;
    author: { "@type": string; name: string };
    publisher: { "@id": string; sameAs: string[] };
  };
  assert.equal(parsed.headline, "Hello <world>");
  assert.equal(parsed.description, undefined);
  assert.equal(parsed.image, undefined);
  assert.equal(parsed.datePublished, undefined);
  assert.equal(parsed.author["@type"], "Organization");
  assert.equal(parsed.publisher["@id"], ORGANIZATION_ID);
  assert.deepEqual(parsed.publisher.sameAs, REQUIRED_SAME_AS);
});

test("uses a person author when the post data includes a name", () => {
  assert.deepEqual(authorFromPost({ author_name: "  Ada Lovelace  " }), { name: "Ada Lovelace" });
  assert.deepEqual(authorFromPost({ author: { full_name: "Grace Hopper", url: " https://example.com/grace " } }), {
    name: "Grace Hopper",
    url: "https://example.com/grace",
  });
  assert.deepEqual(authorFromPost({ author: { name: "Ada", url: "javascript:alert(1)" } }), { name: "Ada" });
  assert.equal(authorFromPost({ author_name: "   " }), null);
  assert.equal(authorFromPost({}), null);

  const jsonLd = blogPostingJsonLd({
    headline: "Notes",
    url: "https://blog.rankcore.ai/blog/notes",
    author: authorFromPost({ author: "Alan Kay" }),
  });
  assert.deepEqual(jsonLd.author, { "@type": "Person", name: "Alan Kay" });
});

test("site graph serializes as JSON", () => {
  const parsed = JSON.parse(serializeJsonLd(siteGraph)) as {
    "@graph": Array<{ "@id": string; "@type": string }>;
  };
  assert.deepEqual(
    parsed["@graph"].map((node) => node["@id"]),
    [ORGANIZATION_ID, BLOG_WEBSITE_ID],
  );
});
