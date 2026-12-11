import "server-only";
import type { FeedPostSource } from "@/lib/rss";

const PAGE_SIZE = 100;
const MAX_PAGES = 10;

/**
 * Published posts only, newest first.
 * Uses the public API key with no user session, so admin-only draft rows stay out
 * even before the status filter. The status filter is still applied by the caller.
 */
export async function fetchPublishedPostRows(): Promise<FeedPostSource[]> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return [];

  const rows: FeedPostSource[] = [];
  for (let page = 0; page < MAX_PAGES; page += 1) {
    const endpoint = new URL("/rest/v1/posts", url);
    endpoint.searchParams.set("select", "slug,title,excerpt,published_at,created_at,status");
    endpoint.searchParams.set("status", "eq.published");
    endpoint.searchParams.set("order", "published_at.desc.nullslast,created_at.desc");
    endpoint.searchParams.set("limit", String(PAGE_SIZE));
    endpoint.searchParams.set("offset", String(page * PAGE_SIZE));

    const response = await fetch(endpoint, {
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
        Accept: "application/json",
      },
      next: { revalidate: 3600 },
    });
    if (!response.ok) throw new Error(`Could not load the feed (${response.status})`);
    const data: unknown = await response.json();
    if (!Array.isArray(data)) throw new Error("Could not load the feed");
    rows.push(...(data as FeedPostSource[]));
    if (data.length < PAGE_SIZE) break;
  }
  return rows;
}
