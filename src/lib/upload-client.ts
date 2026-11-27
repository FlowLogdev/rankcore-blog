"use client";

import * as tus from "tus-js-client";
import { createClient } from "./supabase/client";
import type { Attachment } from "./embeds";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
// Direct storage hostname is recommended for large resumable uploads.
const TUS_ENDPOINT = SUPABASE_URL.replace(".supabase.co", ".storage.supabase.co") + "/storage/v1/upload/resumable";

function safeName(name: string) {
  const dot = name.lastIndexOf(".");
  const base = (dot > 0 ? name.slice(0, dot) : name).normalize("NFKD").replace(/[^\w.-]+/g, "-").replace(/-+/g, "-").slice(0, 80) || "file";
  const ext = dot > 0 ? name.slice(dot + 1).toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 10) : "";
  return ext ? `${base}.${ext}` : base;
}

/** Resumable upload of any file to Supabase Storage (works for multi-GB files). */
export async function uploadFile(
  file: File,
  bucket: "files" | "course-files" | "media",
  onProgress?: (pct: number) => void,
): Promise<Attachment> {
  const supabase = createClient();
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new Error("Your session expired — please sign in again.");

  const path = `${new Date().toISOString().slice(0, 7)}/${crypto.randomUUID().slice(0, 8)}-${safeName(file.name)}`;
  const contentType = file.type || "application/octet-stream";

  await new Promise<void>((resolve, reject) => {
    const upload = new tus.Upload(file, {
      endpoint: TUS_ENDPOINT,
      retryDelays: [0, 3000, 5000, 10000, 20000],
      headers: { authorization: `Bearer ${token}`, "x-upsert": "false" },
      uploadDataDuringCreation: true,
      removeFingerprintOnSuccess: true,
      metadata: { bucketName: bucket, objectName: path, contentType, cacheControl: "31536000" },
      chunkSize: 6 * 1024 * 1024, // Supabase requires exactly 6MB chunks
      onError: (e) => reject(new Error(String((e as Error).message || e).includes("413") ? "File is larger than the storage limit (raise it in Supabase → Storage → Settings)." : (e as Error).message)),
      onProgress: (sent, total) => onProgress?.(Math.round((sent / total) * 100)),
      onSuccess: () => resolve(),
    });
    upload.findPreviousUploads().then((prev) => {
      if (prev.length) upload.resumeFromPreviousUpload(prev[0]);
      upload.start();
    });
  });

  const url = bucket === "course-files" ? undefined : supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl;
  return { name: file.name, path, url, size: file.size, type: contentType };
}
