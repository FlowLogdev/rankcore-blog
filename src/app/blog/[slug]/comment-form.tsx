"use client";

import { useActionState, useEffect, useRef } from "react";
import { messages } from "@/lib/localization/messages";
import type { Locale } from "@/lib/localization/locale";
import { addComment, type CommentState } from "./comment-actions";

export function CommentForm({ postId, slug, parentId, compact, onDone, locale }: { postId: string; slug: string; parentId?: string; compact?: boolean; onDone?: () => void; locale: Locale }) {
  const text = messages[locale];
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
      <label className="sr-only" htmlFor={`body-${parentId ?? "root"}`}>{parentId ? text.yourReply : text.yourComment}</label>
      <textarea id={`body-${parentId ?? "root"}`} name="body" required maxLength={5000} rows={compact ? 3 : 4}
        className="input !font-sans !min-h-0" placeholder={parentId ? text.writeReply : text.writeComment} />
      {state?.error && <p role="alert" className="text-sm text-[#ffb4c0]">{state.error}</p>}
      <div className="flex items-center gap-3">
        <button className="btn !min-h-9 !py-1.5 text-sm" disabled={pending}>{pending ? text.checking : parentId ? text.reply : text.postComment}</button>
        <span className="text-xs text-muted">{text.moderation}</span>
      </div>
    </form>
  );
}
