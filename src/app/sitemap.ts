import type { MetadataRoute } from "next";
import { createClient } from "@supabase/supabase-js";
import { BLOG_TOPICS, blogTopicPath, blogTopicFilter } from "@/lib/blog-topics";
import { SITE_URL } from "@/lib/site";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, changeFrequency: "daily", priority: 1 },
    { url: `${SITE_URL}/blog`, changeFrequency: "daily", priority: 0.9 },
    { url: `${SITE_URL}/br`, changeFrequency: "monthly", priority: 0.9 },
    { url: `${SITE_URL}/courses`, changeFrequency: "weekly", priority: 0.9 },
    { url: `${SITE_URL}/python-simulator`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${SITE_URL}/refund-policy`, changeFrequency: "yearly", priority: 0.3 },
  ];
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) return base;
  const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!);
  const [{ data: posts }, { data: courses }, topics] = await Promise.all([
    supabase.from("posts").select("slug, updated_at").eq("status", "published"),
    supabase.from("courses").select("slug, updated_at").eq("status", "published"),
    Promise.all(BLOG_TOPICS.map(async (topic) => {
      const { count } = await supabase.from("posts").select("id", { head: true, count: "exact" })
        .eq("status", "published").or(blogTopicFilter(topic));
      return count ? { url: `${SITE_URL}${blogTopicPath(topic)}` } : null;
    })),
  ]);
  return [
    ...base,
    ...topics.filter((topic) => topic !== null),
    ...(posts ?? []).map((p) => ({ url: `${SITE_URL}/blog/${p.slug}`, lastModified: p.updated_at, priority: 0.7 })),
    ...(courses ?? []).map((c) => ({ url: `${SITE_URL}/courses/${c.slug}`, lastModified: c.updated_at, priority: 0.8 })),
  ];
}
