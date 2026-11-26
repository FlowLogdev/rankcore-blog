"use client";

import { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { InlineImageButton } from "./image-upload";

export function MarkdownEditor({ name, defaultValue, label, rows = 18 }: { name: string; defaultValue?: string; label: string; rows?: number }) {
  const [value, setValue] = useState(defaultValue ?? "");
  const [tab, setTab] = useState<"write" | "preview">("write");
  return (
    <div className="field">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span>{label}</span>
        <div className="flex items-center gap-3">
          <InlineImageButton />
          <div className="flex overflow-hidden rounded border border-line text-xs">
            {(["write", "preview"] as const).map((t) => (
              <button key={t} type="button" onClick={() => setTab(t)} className={`px-3 py-1 capitalize ${tab === t ? "bg-[#202d46] text-ink" : "text-muted"}`}>{t}</button>
            ))}
          </div>
        </div>
      </div>
      <textarea name={name} className={`input ${tab === "preview" ? "hidden" : ""}`} rows={rows} value={value} onChange={(e) => setValue(e.target.value)}
        placeholder={"## Heading\n\nWrite in **Markdown**. Lists, links, tables and images are supported."} />
      {tab === "preview" && (
        <div className="card prose prose-rc min-h-48 max-w-none p-5">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>{value || "_Nothing to preview yet._"}</ReactMarkdown>
        </div>
      )}
      <p className="text-xs text-muted">Markdown: <code>## Heading</code>, <code>**bold**</code>, <code>- list</code>, <code>[link](https://…)</code></p>
    </div>
  );
}
