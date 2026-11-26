"use client";

import { useRef, useState } from "react";
import * as tus from "tus-js-client";

/** Uploads a video straight to Cloudflare Stream and writes its UID into a hidden form field. */
export function VideoUpload({ name, defaultValue, label = "Video" }: { name: string; defaultValue?: string | null; label?: string }) {
  const [uid, setUid] = useState(defaultValue ?? "");
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const uploadRef = useRef<tus.Upload | null>(null);

  function start(file: File) {
    setError(null);
    setProgress(0);
    let newUid = "";
    const upload = new tus.Upload(file, {
      endpoint: "/api/admin/stream/upload",
      chunkSize: 50 * 1024 * 1024,
      retryDelays: [0, 3000, 5000, 10000, 20000],
      metadata: { name: file.name, filetype: file.type },
      onAfterResponse(_req, res) {
        const id = res.getHeader("stream-media-id");
        if (id) newUid = id;
      },
      onProgress(sent, total) {
        setProgress(Math.round((sent / total) * 100));
      },
      onSuccess() {
        setUid(newUid);
        setProgress(null);
      },
      onError(err) {
        setError(err.message || "Upload failed");
        setProgress(null);
      },
    });
    uploadRef.current = upload;
    upload.start();
  }

  return (
    <div className="field">
      <span>{label}</span>
      <input type="hidden" name={name} value={uid} />
      <div className="card grid gap-3 p-4">
        {uid ? (
          <p className="text-sm">
            ✓ Video attached <code className="ml-1 text-xs text-muted">{uid}</code>
            <button type="button" className="ml-3 text-xs text-[#ffb4c0] hover:underline" onClick={() => setUid("")}>Remove</button>
          </p>
        ) : (
          <p className="text-sm text-muted">No video attached.</p>
        )}
        {progress !== null ? (
          <div className="grid gap-1.5">
            <div className="h-2 overflow-hidden rounded bg-[#1b2333]"><div className="h-full bg-blue transition-all" style={{ width: `${progress}%` }} /></div>
            <div className="flex justify-between text-xs text-muted">
              <span>Uploading… {progress}% — keep this tab open</span>
              <button type="button" className="hover:underline" onClick={() => { uploadRef.current?.abort(); setProgress(null); }}>Cancel</button>
            </div>
          </div>
        ) : (
          <label className="btn btn-ghost w-fit cursor-pointer text-sm">
            {uid ? "Replace video" : "Upload video"}
            <input type="file" accept="video/*" className="sr-only" onChange={(e) => e.target.files?.[0] && start(e.target.files[0])} />
          </label>
        )}
        {error && <p role="alert" className="text-sm text-[#ffb4c0]">{error}</p>}
        <p className="text-xs text-muted">MP4/MOV, any size. Large files upload in chunks and resume if the connection drops. Save the form after the upload finishes.</p>
      </div>
    </div>
  );
}
