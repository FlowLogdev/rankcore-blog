"use client";

import { useActionState, useEffect, useRef } from "react";
import { addComment, type CommentState } from "./comment-actions";

export function CommentForm({ postId, slug, parentId, compact, onDone }: { postId: string; slug: string; parentId?: string; compact?: boolean; onDone?: () => void }) {
  const [state, action, pending] = useActionState<CommentState, FormData>(addComment, null);
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) {
      formRef.current?.reset();
      onDone?.();
    }
  }, [state, onDone]);
  return (
    <form ref={formRef} action={action} className="grid gap-2">
      <input type="hidden" name="post_id" value={postId} />
      <input type="hidden" name="slug" value={slug} />
      {parentId && <input type="hidden" name="parent_id" value={parentId} />}
      <label className="sr-only" htmlFor={`body-${parentId ?? "root"}`}>{parentId ? "Your reply" : "Your comment"}</label>
      <textarea id={`body-${parentId ?? "root"}`} name="body" required maxLength={5000} rows={compact ? 3 : 4}
        className="input !font-sans !min-h-0" placeholder={parentId ? "Write a reply…" : "Join the discussion…"} />
      {state?.error && <p role="alert" className="text-sm text-[#ffb4c0]">{state.error}</p>}
      <div className="flex items-center gap-3">
        <button className="btn !min-h-9 !py-1.5 text-sm" disabled={pending}>{pending ? "Checking…" : parentId ? "Reply" : "Post comment"}</button>
        <span className="text-xs text-muted">Comments are checked automatically for offensive content.</span>
      </div>
    </form>
  );
}
