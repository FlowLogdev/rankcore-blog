"use client";

import { useState } from "react";
import { messages } from "@/lib/localization/messages";
import { locales, type Locale } from "@/lib/localization/locale";
import { CommentForm } from "./comment-form";
import { deleteComment } from "./comment-actions";

export type CommentNode = {
  id: string;
  parent_id: string | null;
  user_id: string | null;
  author_name: string;
  body: string | null;
  deleted_by: string | null;
  created_at: string;
  children: CommentNode[];
};

type Ctx = { postId: string; slug: string; viewerId: string | null; isAdmin: boolean; locale: Locale };

function timeAgo(iso: string, locale: Locale) {
  const elapsed = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  const tag = locales[locale].tag;
  const formatter = new Intl.RelativeTimeFormat(tag, { numeric: "auto", style: "narrow" });
  if (elapsed < 60) return formatter.format(0, "second");
  if (elapsed < 3600) return formatter.format(-Math.floor(elapsed / 60), "minute");
  if (elapsed < 86400) return formatter.format(-Math.floor(elapsed / 3600), "hour");
  if (elapsed < 86400 * 30) return formatter.format(-Math.floor(elapsed / 86400), "day");
  return new Date(iso).toLocaleDateString(tag, { dateStyle: "medium" });
}

function Comment({ c, ctx, depth }: { c: CommentNode; ctx: Ctx; depth: number }) {
  const text = messages[ctx.locale];
  const [replying, setReplying] = useState(false);
  const canDelete = ctx.isAdmin || (ctx.viewerId && c.user_id === ctx.viewerId && !c.deleted_by);
  return (
    <li className={depth > 0 ? "border-l border-line pl-4 sm:pl-6" : ""}>
      <div className="py-3">
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="grid h-7 w-7 place-items-center rounded-full bg-[#1b2a4a] text-xs font-bold text-blue" aria-hidden="true">
            {c.author_name.slice(0, 1).toUpperCase()}
          </span>
          <span className="font-semibold">{c.deleted_by ? text.deleted : c.author_name}</span>
          <span className="text-xs text-muted">{timeAgo(c.created_at, ctx.locale)}</span>
        </div>
        <p className={`mt-1.5 whitespace-pre-wrap break-words text-[.95rem] ${c.body ? "text-[#d5ddec]" : "italic text-muted"}`}>
          {c.body ?? text.deletedComment}
        </p>
        <div className="mt-1.5 flex gap-4 text-xs">
          {ctx.viewerId && depth < 6 && (
            <button type="button" className="text-blue hover:underline" onClick={() => setReplying((r) => !r)}>{replying ? text.cancel : text.reply}</button>
          )}
          {canDelete && (
            <form action={deleteComment} onSubmit={(e) => {
              const msg = ctx.isAdmin ? text.deleteThread : text.deleteOwn;
              if (!window.confirm(msg)) e.preventDefault();
            }}>
              <input type="hidden" name="id" value={c.id} />
              <input type="hidden" name="slug" value={ctx.slug} />
              <button className="text-[#ffb4c0] hover:underline">{text.delete}{ctx.isAdmin && c.user_id !== ctx.viewerId ? ` (${text.admin})` : ""}</button>
            </form>
          )}
        </div>
        {replying && (
          <div className="mt-3">
            <CommentForm postId={ctx.postId} slug={ctx.slug} parentId={c.id} locale={ctx.locale} compact onDone={() => setReplying(false)} />
          </div>
        )}
      </div>
      {c.children.length > 0 && (
        <ul>{c.children.map((ch) => <Comment key={ch.id} c={ch} ctx={ctx} depth={depth + 1} />)}</ul>
      )}
    </li>
  );
}

export function CommentThread({ comments, ...ctx }: Ctx & { comments: CommentNode[] }) {
  return <ul className="divide-y divide-line">{comments.map((c) => <Comment key={c.id} c={c} ctx={ctx} depth={0} />)}</ul>;
}
