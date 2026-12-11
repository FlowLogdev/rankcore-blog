import { MAIN_SITE } from "./site.ts";
import { SOCIAL_LINKS } from "./social.ts";

/** Stable id for RankCore AI LLC. Shared by the blog and rankcore.ai. */
export const ORGANIZATION_ID = "https://rankcore.ai/#organization";
export const ORGANIZATION_NAME = "RankCore AI LLC";

/** This site, as its own WebSite node, linked back to the company site. */
export const BLOG_URL = "https://blog.rankcore.ai";
export const BLOG_WEBSITE_ID = "https://blog.rankcore.ai/#website";
export const MAIN_WEBSITE_ID = "https://rankcore.ai/#website";
export const BLOG_WEBSITE_NAME = "RankCore AI Blog & Academy";

/**
 * Official profiles that are not in the icon row.
 * Instagram, TikTok, and YouTube are listed again so a missing icon link is still added.
 */
const ADDITIONAL_SAME_AS = [
  BLOG_URL,
  "https://www.instagram.com/rankcore.ai/",
  "https://www.tiktok.com/@rankcore.ai",
  "https://www.youtube.com/@RankcoreAI",
  "https://whop.com/rankcore-ai/",
  "https://x.com/RankCoreAI",
  "https://github.com/FlowLogdev",
] as const;

/** Compare URLs ignoring host case and a trailing slash, and keep the first spelling. */
export function dedupeUrls(urls: readonly string[]): string[] {
  const seen = new Set<string>();
  const unique: string[] = [];
  for (const raw of urls) {
    const url = raw.trim();
    if (!url) continue;
    const key = urlKey(url);
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push(url);
  }
  return unique;
}

function urlKey(url: string): string {
  try {
    const parsed = new URL(url);
    const path = parsed.pathname.replace(/\/+$/, "") || "/";
    return `${parsed.protocol}//${parsed.host.toLowerCase()}${path}${parsed.search}${parsed.hash}`;
  } catch {
    return url.trim().replace(/\/+$/, "").toLowerCase();
  }
}

export const organizationSameAs = dedupeUrls([
  ...SOCIAL_LINKS.map((link) => link.href),
  ...ADDITIONAL_SAME_AS,
]);

export const organizationEntity = {
  "@type": "Organization" as const,
  "@id": ORGANIZATION_ID,
  name: ORGANIZATION_NAME,
  url: MAIN_SITE,
  sameAs: organizationSameAs,
};

export const websiteEntity = {
  "@type": "WebSite" as const,
  "@id": BLOG_WEBSITE_ID,
  name: BLOG_WEBSITE_NAME,
  url: BLOG_URL,
  publisher: { "@id": ORGANIZATION_ID },
  isPartOf: { "@id": MAIN_WEBSITE_ID },
};

/** Organization + WebSite graph rendered from the root layout (including the homepage). */
export const siteGraph = {
  "@context": "https://schema.org",
  "@graph": [organizationEntity, websiteEntity],
};

/** Used when a post has no author name in its data. */
export const organizationAuthor = {
  "@type": "Organization" as const,
  name: ORGANIZATION_NAME,
  url: MAIN_SITE,
};

export type PostAuthor = {
  name: string;
  url?: string;
};

type AuthorSource = {
  author_id?: string | null;
  author_name?: string | null;
  author?: unknown;
};

function trimmed(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const text = value.trim();
  return text || null;
}

function httpUrl(value: unknown): string | undefined {
  const text = trimmed(value);
  if (!text) return undefined;
  try {
    const parsed = new URL(text);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return undefined;
    return text;
  } catch {
    return undefined;
  }
}

/** Author name already present on the post row. Does not look up related profiles. */
export function authorFromPost(post: AuthorSource): PostAuthor | null {
  const author = Array.isArray(post.author) ? post.author[0] : post.author;
  if (typeof author === "string") {
    const name = trimmed(author);
    return name ? { name } : null;
  }
  if (author && typeof author === "object") {
    const record = author as Record<string, unknown>;
    const name = trimmed(record.name) ?? trimmed(record.full_name);
    if (!name) return authorNameOnly(post);
    const url = httpUrl(record.url);
    return url ? { name, url } : { name };
  }
  return authorNameOnly(post);
}

function authorNameOnly(post: AuthorSource): PostAuthor | null {
  const name = trimmed(post.author_name);
  return name ? { name } : null;
}

export function blogPostAuthor(author?: PostAuthor | null) {
  const name = author?.name.trim();
  if (!name) return organizationAuthor;
  const url = httpUrl(author?.url);
  return url ? { "@type": "Person" as const, name, url } : { "@type": "Person" as const, name };
}

export type BlogPostingInput = {
  headline: string;
  description?: string | null;
  datePublished?: string | null;
  dateModified?: string | null;
  image?: string | null;
  url: string;
  author?: PostAuthor | null;
};

export function blogPostingJsonLd(input: BlogPostingInput) {
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: input.headline,
    description: input.description,
    datePublished: input.datePublished,
    dateModified: input.dateModified,
    image: input.image,
    url: input.url,
    publisher: organizationEntity,
    author: blogPostAuthor(input.author),
  };
}

/** Drop null and undefined so JSON.stringify cannot emit them. Escape `<` for safe embedding. */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(compactJsonLd(data)).replace(/</g, "\\u003c");
}

export const siteGraphJsonLd = serializeJsonLd(siteGraph);

function compactJsonLd(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.filter((item) => item !== undefined && item !== null).map((item) => compactJsonLd(item));
  }
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
      if (item === undefined || item === null) continue;
      if (typeof item === "string" && item.trim() === "") continue;
      out[key] = compactJsonLd(item);
    }
    return out;
  }
  return value;
}
