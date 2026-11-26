import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { StatusPill } from "@/components/admin/flash";
import { formatDate } from "@/lib/site";

export default async function AdminPosts() {
  const supabase = await createClient();
  const { data: posts } = await supabase.from("posts").select("id, title, slug, status, published_at, updated_at").order("updated_at", { ascending: false });
  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-3xl">Blog posts</h1>
        <Link href="/admin/posts/new" className="btn">New post</Link>
      </div>
      <div className="card divide-y divide-line">
        {posts?.map((p) => (
          <Link key={p.id} href={`/admin/posts/${p.id}`} className="flex flex-wrap items-center gap-3 px-5 py-4 hover:bg-[#151d2b]">
            <span className="flex-1 font-medium">{p.title}</span>
            <StatusPill status={p.status} />
            <span className="text-sm text-muted">{formatDate(p.published_at ?? p.updated_at)}</span>
          </Link>
        ))}
        {!posts?.length && <p className="px-5 py-8 text-center text-muted">No posts yet. Write your first one!</p>}
      </div>
    </div>
  );
}
