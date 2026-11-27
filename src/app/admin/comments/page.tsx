import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { deleteComment } from "@/app/blog/[slug]/comment-actions";
import { formatDate } from "@/lib/site";

export default async function AdminComments() {
  const supabase = await createClient();
  const [{ data: comments }, { data: log }] = await Promise.all([
    supabase
      .from("comments")
      .select("id, author_name, body, deleted_by, created_at, parent_id, posts(slug, title)")
      .is("deleted_by", null)
      .order("created_at", { ascending: false })
      .limit(100),
    supabase.from("moderation_log").select("id, author_email, body, verdict, category, reason, created_at, posts(slug, title)").order("created_at", { ascending: false }).limit(50),
  ]);
  const botOn = Boolean(process.env.ANTHROPIC_API_KEY);

  return (
    <div className="grid gap-12">
      <div>
        <h1 className="text-3xl">Comments</h1>
        <p className="mt-2 text-sm text-muted">
          Moderation bot: {botOn ? "✅ Claude AI + word filter" : "⚠️ word filter only — add ANTHROPIC_API_KEY to enable AI moderation"}.
          Deleting a comment here also deletes its replies.
        </p>
        <div className="card mt-5 divide-y divide-line">
          {comments?.map((c) => {
            const post = c.posts as unknown as { slug: string; title: string } | null;
            return (
              <div key={c.id} className="flex flex-wrap items-start gap-3 px-5 py-4">
                <div className="min-w-0 flex-1">
                  <p className="text-sm"><strong>{c.author_name}</strong> <span className="text-muted">{c.parent_id ? "replied" : "commented"} on</span>{" "}
                    {post && <Link href={`/blog/${post.slug}#comments`} className="text-blue hover:underline">{post.title}</Link>}
                    <span className="text-muted"> · {formatDate(c.created_at)}</span></p>
                  <p className="mt-1 line-clamp-3 whitespace-pre-wrap text-sm text-[#d5ddec]">{c.body}</p>
                </div>
                <form action={deleteComment}>
                  <input type="hidden" name="id" value={c.id} />
                  <input type="hidden" name="slug" value={post?.slug ?? ""} />
                  <button className="text-xs text-[#ffb4c0] hover:underline">Delete</button>
                </form>
              </div>
            );
          })}
          {!comments?.length && <p className="px-5 py-8 text-center text-muted">No comments yet.</p>}
        </div>
      </div>

      <div>
        <h2 className="text-2xl">Blocked by the bot</h2>
        <div className="card mt-4 divide-y divide-line">
          {log?.map((l) => (
            <div key={l.id} className="px-5 py-4 text-sm">
              <p>
                <span className={l.verdict === "blocked" ? "text-[#ffb4c0]" : "text-yellow-200"}>{l.verdict === "blocked" ? `Blocked · ${l.category}` : "Posted without AI check"}</span>
                <span className="text-muted"> · {l.author_email} · {formatDate(l.created_at)}</span>
              </p>
              <p className="mt-1 line-clamp-2 text-muted">“{l.body}”</p>
              {l.reason && <p className="mt-1 text-xs text-muted">Reason: {l.reason}</p>}
            </div>
          ))}
          {!log?.length && <p className="px-5 py-8 text-center text-muted">Nothing blocked yet.</p>}
        </div>
      </div>
    </div>
  );
}
