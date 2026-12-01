import "server-only";
import { createClient } from "@/lib/supabase/server";
import { MAX_RETRIEVED_POSTS } from "./constants";

export type RetrievedPost = {
  slug: string;
  title: string;
  excerpt: string | null;
  snippet: string;
  rank: number;
  url: string;
};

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

async function fallbackKeywordSearch(query: string, limit: number): Promise<RetrievedPost[]> {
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
  const needle = query.trim().toLowerCase().slice(0, 80);
  const scored = data
    .map((row) => {
      const hay = `${row.title ?? ""} ${row.excerpt ?? ""}`.toLowerCase();
      const hit = needle && hay.includes(needle);
      return { row, hit };
    })
    .filter((x) => (needle ? x.hit : true))
    .slice(0, limit);

  const picked = scored.length > 0 ? scored : data.slice(0, limit).map((row) => ({ row, hit: false }));
  return picked
    .map(({ row, hit }) =>
      toPost({
        slug: row.slug,
        title: row.title,
        excerpt: row.excerpt,
        snippet: hit ? String(row.content ?? "").slice(0, 2500) : "",
        rank: hit ? 0.01 : 0,
      }),
    )
    .filter((p): p is RetrievedPost => p !== null);
}

export async function searchPublishedPosts(query: string): Promise<RetrievedPost[]> {
  const q = query.trim().slice(0, 200);
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("search_published_posts", {
    p_query: q,
    p_limit: MAX_RETRIEVED_POSTS,
  });
  if (error) {
    console.error("assistant search rpc unavailable; using keyword fallback");
    return fallbackKeywordSearch(q, MAX_RETRIEVED_POSTS);
  }
  const posts = Array.isArray(data)
    ? data.map((row) => toPost(row as Record<string, unknown>)).filter((p): p is RetrievedPost => p !== null)
    : [];
  return posts;
}
