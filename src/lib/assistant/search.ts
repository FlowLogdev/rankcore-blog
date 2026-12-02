import "server-only";
import { createClient } from "@/lib/supabase/server";
import { MAX_RETRIEVED_POSTS } from "./constants";
import { parseAssistantSlug } from "./slug";
import type { RetrievedPost } from "./types";

export type { RetrievedPost } from "./types";

function siteOrigin() {
  const raw = (process.env.NEXT_PUBLIC_SITE_URL || "https://blog.rankcore.ai").replace(/\/$/, "");
  return raw;
}

function toPost(row: {
  slug?: unknown;
  title?: unknown;
  excerpt?: unknown;
  snippet?: unknown;
  rank?: unknown;
}): RetrievedPost | null {
  if (typeof row.slug !== "string" || typeof row.title !== "string") return null;
  return {
    slug: row.slug,
    title: row.title,
    excerpt: typeof row.excerpt === "string" ? row.excerpt : null,
    snippet: typeof row.snippet === "string" ? row.snippet : "",
    rank: typeof row.rank === "number" ? row.rank : 0,
    url: `${siteOrigin()}/blog/${row.slug}`,
  };
}

function tokens(query: string): string[] {
  const words = query
    .toLowerCase()
    .split(/[^a-z0-9+]+/i)
    .map((w) => w.trim())
    .filter((w) => w.length >= 2);
  const ops = query.match(/[=!<>/*+]{2,}/g) ?? [];
  return [...new Set([...words, ...ops])].slice(0, 24);
}

function cleanContent(content: string): string {
  return content
    .replace(/!\[[^\]]*\]\([^)]+\)/g, " ")
    .replace(/\*Slide \d+ of \d+\.\*/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function snippetAround(content: string, query: string, maxChars: number): string {
  const cleaned = cleanContent(content);
  if (!cleaned) return "";
  const toks = tokens(query);
  const lower = cleaned.toLowerCase();
  const hits: number[] = [];
  for (const tok of toks) {
    let from = 0;
    const needle = tok.toLowerCase();
    while (from < lower.length) {
      const at = lower.indexOf(needle, from);
      if (at === -1) break;
      hits.push(at);
      from = at + needle.length;
      if (hits.length > 8) break;
    }
    if (hits.length > 8) break;
  }
  if (hits.length === 0) return cleaned.slice(0, Math.min(1200, maxChars));
  const windows = hits.slice(0, 4).map((at) => {
    const start = Math.max(0, at - 400);
    const end = Math.min(cleaned.length, at + 800);
    return cleaned.slice(start, end);
  });
  const opening = cleaned.slice(0, 1000);
  const joined = [opening, ...windows].join(" ... ");
  return joined.slice(0, maxChars);
}

async function fallbackKeywordSearch(
  query: string,
  limit: number,
  slug?: string | null,
): Promise<RetrievedPost[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("posts")
    .select("slug, title, excerpt, content, published_at")
    .eq("status", "published")
    .order("published_at", { ascending: false })
    .limit(40);
  if (error || !data) {
    console.error("assistant search fallback failed");
    return [];
  }
  const toks = tokens(query);
  const scored = data
    .map((row) => {
      const title = String(row.title ?? "");
      const excerpt = String(row.excerpt ?? "");
      const content = String(row.content ?? "");
      const hayTitle = `${title} ${excerpt}`.toLowerCase();
      const hayAll = `${hayTitle} ${content.toLowerCase()}`;
      let score = 0;
      if (slug && row.slug === slug) score += 100;
      for (const tok of toks) {
        const t = tok.toLowerCase();
        if (title.toLowerCase().includes(t)) score += 6;
        else if (excerpt.toLowerCase().includes(t)) score += 2;
        else if (hayAll.includes(t)) score += 1;
      }
      return { row, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);

  const picked = (scored.length > 0 ? scored : data.slice(0, limit).map((row) => ({ row, score: 0 }))).slice(
    0,
    limit,
  );

  return picked
    .map(({ row, score }) =>
      toPost({
        slug: row.slug,
        title: row.title,
        excerpt: row.excerpt,
        snippet: score > 0 ? snippetAround(String(row.content ?? ""), query, row.slug === slug ? 5500 : 3600) : "",
        rank: score,
      }),
    )
    .filter((p): p is RetrievedPost => p !== null);
}

export async function searchPublishedPosts(
  query: string,
  slug?: string | null,
): Promise<RetrievedPost[]> {
  const q = query.trim().slice(0, 200);
  const pageSlug = parseAssistantSlug(slug);
  const supabase = await createClient();
  const args: { p_query: string; p_limit: number; p_slug?: string } = {
    p_query: q,
    p_limit: MAX_RETRIEVED_POSTS,
  };
  if (pageSlug) args.p_slug = pageSlug;
  const { data, error } = await supabase.rpc("search_published_posts", args);
  if (error) {
    console.error("assistant search rpc unavailable; using keyword fallback");
    return fallbackKeywordSearch(q, MAX_RETRIEVED_POSTS, pageSlug);
  }
  const posts = Array.isArray(data)
    ? data.map((row) => toPost(row as Record<string, unknown>)).filter((p): p is RetrievedPost => p !== null)
    : [];
  return posts;
}
