import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/lib/types";
import { CommentForm } from "./comment-form";
import { CommentThread, type CommentNode } from "./comment-thread";

export async function Comments({ postId, slug, profile }: { postId: string; slug: string; profile: Profile | null }) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("comments")
    .select("id, parent_id, user_id, author_name, body, deleted_by, created_at")
    .eq("post_id", postId)
    .order("created_at", { ascending: true })
    .limit(1000);

  const byId = new Map<string, CommentNode>();
  (data ?? []).forEach((c) => byId.set(c.id, { ...c, children: [] }));
  const roots: CommentNode[] = [];
  byId.forEach((c) => {
    const parent = c.parent_id ? byId.get(c.parent_id) : null;
    if (parent) parent.children.push(c);
    else roots.push(c);
  });
  const visible = (data ?? []).filter((c) => !c.deleted_by).length;

  return (
    <section id="comments" className="mt-16 scroll-mt-24">
      <h2 className="text-2xl">Comments {visible > 0 && <span className="text-muted">({visible})</span>}</h2>
      <div className="mt-5">
        {profile ? (
          <CommentForm postId={postId} slug={slug} />
        ) : (
          <div className="card p-5 text-sm text-muted">
            <Link href={`/login?next=${encodeURIComponent(`/blog/${slug}#comments`)}`} className="text-blue hover:underline">Sign in</Link> or{" "}
            <Link href={`/signup?next=${encodeURIComponent(`/blog/${slug}#comments`)}`} className="text-blue hover:underline">create a free account</Link> to join the discussion.
          </div>
        )}
      </div>
      <div className="mt-6">
        {roots.length ? (
          <CommentThread comments={roots} postId={postId} slug={slug} viewerId={profile?.id ?? null} isAdmin={Boolean(profile?.is_admin)} />
        ) : (
          <p className="text-sm text-muted">No comments yet — be the first.</p>
        )}
      </div>
    </section>
  );
}
