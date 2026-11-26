"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

async function uploadToMedia(file: File) {
  const supabase = createClient();
  const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
  const path = `${new Date().toISOString().slice(0, 7)}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from("media").upload(path, file, { cacheControl: "31536000", contentType: file.type });
  if (error) throw error;
  return supabase.storage.from("media").getPublicUrl(path).data.publicUrl;
}

export function ImageUpload({ name, defaultValue, label = "Cover image" }: { name: string; defaultValue?: string | null; label?: string }) {
  const [url, setUrl] = useState(defaultValue ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function upload(file: File) {
    setBusy(true);
    setError(null);
    try { setUrl(await uploadToMedia(file)); } catch (e) { setError((e as Error).message); }
    setBusy(false);
  }

  return (
    <div className="field">
      <span>{label}</span>
      <div className="card grid gap-3 p-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {url && <img src={url} alt="" className="max-h-48 w-fit rounded border border-line" />}
        <input className="input" name={name} value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://… or upload" />
        <label className="btn btn-ghost w-fit cursor-pointer text-sm">
          {busy ? "Uploading…" : "Upload image"}
          <input type="file" accept="image/*" className="sr-only" disabled={busy} onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
        </label>
        {error && <p role="alert" className="text-sm text-[#ffb4c0]">{error}</p>}
      </div>
    </div>
  );
}

/** Upload an image and copy a Markdown snippet to paste into the content. */
export function InlineImageButton() {
  const [msg, setMsg] = useState<string | null>(null);
  async function upload(file: File) {
    setMsg("Uploading…");
    try {
      const md = `![${file.name.replace(/\.[^.]+$/, "")}](${await uploadToMedia(file)})`;
      try { await navigator.clipboard.writeText(md); setMsg("Copied! Paste it into the content."); } catch { setMsg(md); }
    } catch (e) {
      setMsg((e as Error).message);
    }
  }
  return (
    <span className="inline-flex items-center gap-2 text-xs">
      <label className="cursor-pointer text-blue hover:underline">
        + Insert image
        <input type="file" accept="image/*" className="sr-only" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
      </label>
      {msg && <span className="break-all text-muted">{msg}</span>}
    </span>
  );
}
