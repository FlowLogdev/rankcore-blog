import "server-only";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import type { Post } from "@/lib/types";
import { isPageInRange, POSTS_PER_PAGE } from "@/lib/pagination";

export type PostCardData = Pick<Post, "slug" | "title" | "excerpt" | "cover_image_url" | "published_at" | "video_uid">;

export const getPublishedPostsPage = cache(async (page: number) => {
  const supabase = await createClient();
  // Count first. PostgREST answers an offset past the last row with 416
  // (PGRST103) instead of an empty page, which would turn a bad ?page= into a 500.
  const { count, error: countError } = await supabase
    .from("posts")
    .select("id", { count: "exact", head: true })
    .eq("status", "published");
  if (countError || count === null) {
    console.error(countError);
    throw new Error("Could not load posts");
  }
  if (!isPageInRange(page, count)) return { posts: [] as PostCardData[], total: count };

  const from = (page - 1) * POSTS_PER_PAGE;
  const to = from + POSTS_PER_PAGE - 1;
  const { data, error } = await supabase
    .from("posts")
    .select("slug, title, excerpt, cover_image_url, published_at, video_uid")
    .eq("status", "published")
    .order("published_at", { ascending: false })
    .range(from, to);
  if (error) {
    console.error(error);
    throw new Error("Could not load posts");
  }
  return { posts: (data ?? []) as PostCardData[], total: count };
});
