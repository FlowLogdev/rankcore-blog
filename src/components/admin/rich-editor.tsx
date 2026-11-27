"use client";

import { useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import * as tus from "tus-js-client";
import { splitContent, youtubeId, type Attachment } from "@/lib/embeds";
import { uploadFile } from "@/lib/upload-client";
import { FileVideo, YouTubeEmbed } from "@/components/embeds";

type Props = {
  name: string;
  label: string;
  defaultValue?: string;
  rows?: number;
  /** Called when a file is uploaded through the toolbar so it can also be listed as a download. */
  onAttachment?: (a: Attachment) => void;
  /** Public bucket for toolbar uploads. */
  bucket?: "files" | "media";
  allowStream?: boolean;
};

function streamUpload(file: File, onProgress: (p: number) => void) {
  return new Promise<string>((resolve, reject) => {
    let uid = "";
    const upload = new tus.Upload(file, {
      endpoint: "/api/admin/stream/upload",
      chunkSize: 50 * 1024 * 1024,
      retryDelays: [0, 3000, 5000, 10000, 20000],
      metadata: { name: file.name, filetype: file.type },
      onAfterResponse(_req, res) { const id = res.getHeader("stream-media-id"); if (id) uid = id; },
      onProgress: (s, t) => onProgress(Math.round((s / t) * 100)),
      onSuccess: () => (uid ? resolve(uid) : reject(new Error("No video ID returned"))),
      onError: (e) => reject(e),
    });
    upload.start();
  });
}

export function RichEditor({ name, label, defaultValue, rows = 22, onAttachment, bucket = "files", allowStream = true }: Props) {
  const [value, setValue] = useState(defaultValue ?? "");
  const [tab, setTab] = useState<"write" | "preview">("write");
  const [status, setStatus] = useState<string | null>(null);
  const [yt, setYt] = useState("");
  const ref = useRef<HTMLTextAreaElement>(null);

  function insert(before: string, after = "", placeholder = "") {
    const ta = ref.current;
    if (!ta) return setValue((v) => v + before + placeholder + after);
    const { selectionStart: s, selectionEnd: e } = ta;
    const selected = value.slice(s, e) || placeholder;
    const next = value.slice(0, s) + before + selected + after + value.slice(e);
    setValue(next);
    requestAnimationFrame(() => {
      ta.focus();
      ta.setSelectionRange(s + before.length, s + before.length + selected.length);
    });
  }
  const block = (text: string) => insert(`\n\n${text}\n\n`);

  async function onFiles(files: FileList | null, kind: "image" | "file" | "stream") {
    if (!files?.length) return;
    for (const file of Array.from(files)) {
      try {
        if (kind === "stream") {
          const uid = await streamUpload(file, (p) => setStatus(`Uploading ${file.name} to video hosting… ${p}%`));
          block(`[stream:${uid}]`);
        } else {
          const a = await uploadFile(file, kind === "image" ? "media" : bucket, (p) => setStatus(`Uploading ${file.name}… ${p}%`));
          if (file.type.startsWith("image/")) block(`![${file.name.replace(/\.[^.]+$/, "")}](${a.url})`);
          else if (file.type.startsWith("video/") && /\.(mp4|webm|mov|m4v)$/i.test(a.path)) block(a.url!);
          else block(`[⬇ Download ${file.name}](${a.url}?download=)`);
          if (kind === "file") onAttachment?.(a);
        }
        setStatus(`✓ ${file.name} added`);
      } catch (e) {
        setStatus(`✗ ${file.name}: ${(e as Error).message}`);
      }
    }
  }

  function addYouTube() {
    const id = youtubeId(yt);
    if (!id) return setStatus("That doesn't look like a YouTube link.");
    block(`https://www.youtube.com/watch?v=${id}`);
    setYt("");
    setStatus("✓ YouTube video added");
  }

  const tool = "rounded px-2 py-1 text-xs hover:bg-[#202d46] text-[#c3ccdf]";
  return (
    <div className="field">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span>{label}</span>
        <div className="flex overflow-hidden rounded border border-line text-xs">
          {(["write", "preview"] as const).map((t) => (
            <button key={t} type="button" onClick={() => setTab(t)} className={`px-3 py-1 capitalize ${tab === t ? "bg-[#202d46] text-ink" : "text-muted"}`}>{t}</button>
          ))}
        </div>
      </div>

      <div className={`card overflow-hidden ${tab === "preview" ? "hidden" : ""}`}>
        <div className="flex flex-wrap items-center gap-1 border-b border-line bg-[#0d131e] p-1.5" role="toolbar" aria-label="Formatting">
          <button type="button" className={`${tool} font-bold`} onClick={() => insert("**", "**", "bold text")}>B</button>
          <button type="button" className={`${tool} italic`} onClick={() => insert("_", "_", "italic text")}>I</button>
          <button type="button" className={tool} onClick={() => insert("\n## ", "", "Heading")}>H2</button>
          <button type="button" className={tool} onClick={() => insert("\n### ", "", "Subheading")}>H3</button>
          <button type="button" className={tool} onClick={() => insert("\n- ", "", "List item")}>• List</button>
          <button type="button" className={tool} onClick={() => insert("\n1. ", "", "Step")}>1. List</button>
          <button type="button" className={tool} onClick={() => insert("\n> ", "", "Quote")}>❝ Quote</button>
          <button type="button" className={tool} onClick={() => insert("[", "](https://)", "link text")}>🔗 Link</button>
          <button type="button" className={tool} onClick={() => insert("\n```\n", "\n```\n", "code")}>{"</>"}</button>
          <span className="mx-1 h-5 w-px bg-line" />
          <label className={`${tool} cursor-pointer`}>🖼 Image<input type="file" accept="image/*" multiple className="sr-only" onChange={(e) => { onFiles(e.target.files, "image"); e.target.value = ""; }} /></label>
          {allowStream && (
            <label className={`${tool} cursor-pointer`} title="Streams in high quality; not downloadable">🎬 Video<input type="file" accept="video/*" className="sr-only" onChange={(e) => { onFiles(e.target.files, "stream"); e.target.value = ""; }} /></label>
          )}
          <label className={`${tool} cursor-pointer`} title="Any file: PDF, ZIP, MP4… visitors can download it">📎 File / download<input type="file" multiple className="sr-only" onChange={(e) => { onFiles(e.target.files, "file"); e.target.value = ""; }} /></label>
          <span className="ml-auto flex items-center gap-1">
            <input value={yt} onChange={(e) => setYt(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addYouTube(); } }}
              placeholder="Paste YouTube link" className="w-44 rounded border border-line bg-[#0b1019] px-2 py-1 text-xs" aria-label="YouTube link" />
            <button type="button" className={tool} onClick={addYouTube}>▶ Add YouTube</button>
          </span>
        </div>
        <textarea ref={ref} name={name} className="input !rounded-none !border-0" rows={rows} value={value} onChange={(e) => setValue(e.target.value)}
          placeholder={"Write your post here…\n\nTip: paste a YouTube link on its own line to embed the video."} />
      </div>

      {tab === "preview" && (
        <div className="card prose prose-rc min-h-48 max-w-none p-6">
          {value.trim() ? splitContent(value).map((s, i) =>
            s.type === "youtube" ? <YouTubeEmbed key={i} id={s.id} /> :
            s.type === "video" ? <FileVideo key={i} url={s.url} /> :
            s.type === "stream" ? <div key={i} className="not-prose my-6 grid aspect-video place-items-center rounded-xl border border-line bg-panel text-sm text-muted">🎬 Uploaded video (plays on the live post)</div> :
            <ReactMarkdown key={i} remarkPlugins={[remarkGfm]}>{s.text}</ReactMarkdown>,
          ) : <p><em>Nothing to preview yet.</em></p>}
        </div>
      )}

      <div className="flex flex-wrap justify-between gap-2 text-xs text-muted">
        <span>{status ?? "Markdown supported. YouTube / video links on their own line become players."}</span>
        <span>{value.length.toLocaleString()} characters</span>
      </div>
    </div>
  );
}
