"use server";

import { revalidatePath } from "next/cache";
import { getProfile } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { moderateComment } from "@/lib/moderation";

export type CommentState = { error?: string; ok?: boolean } | null;

export async function addComment(_: CommentState, formData: FormData): Promise<CommentState> {
  const profile = await getProfile();
  if (!profile) return { error: "Please sign in to comment." };

  const postId = String(formData.get("post_id") ?? "");
  const parentId = String(formData.get("parent_id") ?? "") || null;
  const slug = String(formData.get("slug") ?? "");
  const body = String(formData.get("body") ?? "").trim();
  if (body.length < 2) return { error: "Write a little more before posting." };
  if (body.length > 5000) return { error: "Comments are limited to 5,000 characters." };

  const db = createAdminClient();
  const { data: post } = await db.from("posts").select("id, status").eq("id", postId).maybeSingle();
  if (!post || post.status !== "published") return { error: "This post isn't accepting comments." };

  if (parentId) {
    const { data: parent } = await db.from("comments").select("id, post_id, deleted_at").eq("id", parentId).maybeSingle();
    if (!parent || parent.post_id !== postId) return { error: "That comment no longer exists." };
  }

  // Simple rate limit: 5 comments per minute per account (admins exempt).
  if (!profile.is_admin) {
    const since = new Date(Date.now() - 60_000).toISOString();
    const { count } = await db.from("comments").select("id", { count: "exact", head: true }).eq("user_id", profile.id).gte("created_at", since);
    if ((count ?? 0) >= 5) return { error: "You're commenting too fast. Please wait a minute." };
  }

  // Moderation bot (admins skip it).
  const verdict = profile.is_admin ? null : await moderateComment(body);
  if (verdict && !verdict.allowed) {
    await db.from("moderation_log").insert({
      post_id: postId, user_id: profile.id, author_email: profile.email, body,
      verdict: "blocked", category: verdict.category, reason: verdict.reason,
    });
    return { error: `Your comment was removed by our moderation bot: ${verdict.reason || "it breaks our community rules."}` };
  }
  if (verdict?.checkedBy === "none" && process.env.ANTHROPIC_API_KEY) {
    await db.from("moderation_log").insert({
      post_id: postId, user_id: profile.id, author_email: profile.email, body,
      verdict: "allowed_unchecked", category: null, reason: "Moderation service unavailable",
    });
  }

  const authorName = profile.full_name?.trim() || profile.email.split("@")[0];
  const { error } = await db.from("comments").insert({ post_id: postId, parent_id: parentId, user_id: profile.id, author_name: authorName, body });
  if (error) return { error: "Couldn't post your comment. Please try again." };

  revalidatePath(`/blog/${slug}`);
  return { ok: true };
}

export async function deleteComment(formData: FormData) {
  const profile = await getProfile();
  if (!profile) return;
  const id = String(formData.get("id") ?? "");
  const slug = String(formData.get("slug") ?? "");
  const db = createAdminClient();
  const { data: c } = await db.from("comments").select("id, user_id").eq("id", id).maybeSingle();
  if (!c) return;

  if (profile.is_admin) {
    // Admin removes the comment and its whole reply thread.
    await db.from("comments").delete().eq("id", id);
  } else if (c.user_id === profile.id) {
    const { count } = await db.from("comments").select("id", { count: "exact", head: true }).eq("parent_id", id);
    if (count) {
      // Keep other people's replies; blank out the author's text.
      await db.from("comments").update({ body: null, deleted_at: new Date().toISOString(), deleted_by: "author" }).eq("id", id);
    } else {
      await db.from("comments").delete().eq("id", id);
    }
  } else {
    return;
  }
  revalidatePath(`/blog/${slug}`);
  revalidatePath("/admin/comments");
}
