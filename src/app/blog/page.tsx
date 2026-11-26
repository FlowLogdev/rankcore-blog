import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { Empty, PostCard } from "@/components/cards";
import type { Post } from "@/lib/types";

export const metadata: Metadata = {
  title: "Blog",
  description: "Articles and video tutorials on AI, SEO and growth.",
  alternates: { canonical: "/blog" },
};

export default async function BlogIndex() {
  const supabase = await createClient();
  const { data: posts } = await supabase
    .from("posts")
    .select("slug, title, excerpt, cover_image_url, published_at, video_uid")
    .eq("status", "published")
    .order("published_at", { ascending: false });

  return (
    <div className="shell py-14">
      <p className="eyebrow mb-3">Blog</p>
      <h1 className="text-4xl md:text-6xl">Articles &amp; video tutorials</h1>
      <div className="mt-10">
        {posts?.length ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {posts.map((p) => <PostCard key={p.slug} post={p as Post} />)}
          </div>
        ) : (
          <Empty>No posts yet — check back soon.</Empty>
        )}
      </div>
    </div>
  );
}
