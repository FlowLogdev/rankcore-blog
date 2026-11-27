"use client";

import { useState } from "react";
import { formatBytes, type Attachment } from "@/lib/embeds";
import { uploadFile } from "@/lib/upload-client";

/** Manages a JSON list of downloadable files in a hidden input. */
export function AttachmentsField({
  name,
  defaultValue,
  bucket,
  label,
  hint,
  items: controlled,
  onChange,
}: {
  name: string;
  defaultValue?: Attachment[];
  bucket: "files" | "course-files";
  label: string;
  hint?: string;
  items?: Attachment[];
  onChange?: (items: Attachment[]) => void;
}) {
  const [local, setLocal] = useState<Attachment[]>(defaultValue ?? []);
  const items = controlled ?? local;
  const set = (next: Attachment[]) => (onChange ? onChange(next) : setLocal(next));
  const [progress, setProgress] = useState<string | null>(null);

  async function add(files: FileList | null) {
    if (!files) return;
    let next = items;
    for (const f of Array.from(files)) {
      try {
        const a = await uploadFile(f, bucket, (p) => setProgress(`${f.name}: ${p}%`));
        next = [...next, a];
        set(next);
      } catch (e) {
        setProgress(`✗ ${f.name}: ${(e as Error).message}`);
        return;
      }
    }
    setProgress(null);
  }

  return (
    <div className="field">
      <span>{label}</span>
      <input type="hidden" name={name} value={JSON.stringify(items)} />
      <div className="card grid gap-2 p-4">
        {items.length === 0 && <p className="text-sm text-muted">No files yet.</p>}
        {items.map((a, i) => (
          <div key={a.path} className="flex items-center gap-2 text-sm">
            <span className="min-w-0 flex-1 truncate">📄 {a.name}</span>
            <span className="text-xs text-muted">{formatBytes(a.size)}</span>
            <button type="button" className="text-xs text-[#ffb4c0] hover:underline" onClick={() => set(items.filter((_, j) => j !== i))}>Remove</button>
          </div>
        ))}
        <label className="btn btn-ghost mt-1 w-fit cursor-pointer text-sm">
          + Add files
          <input type="file" multiple className="sr-only" onChange={(e) => { add(e.target.files); e.target.value = ""; }} />
        </label>
        {progress && <p className="text-xs text-muted">{progress}</p>}
        {hint && <p className="text-xs text-muted">{hint}</p>}
      </div>
    </div>
  );
}
