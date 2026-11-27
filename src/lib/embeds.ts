/**
 * Content embeds, WordPress-style: a line that contains ONLY one of these becomes an embed.
 *   https://www.youtube.com/watch?v=ID | https://youtu.be/ID | /shorts/ID | /embed/ID
 *   [stream:VIDEO_UID]                  (video uploaded to Cloudflare Stream)
 *   https://…/file.mp4|webm|mov|m4v      (video file uploaded to the site — plays inline)
 * Everything else is Markdown.
 */
export type Segment =
  | { type: "md"; text: string }
  | { type: "youtube"; id: string }
  | { type: "stream"; uid: string }
  | { type: "video"; url: string };

const YT = /^https?:\/\/(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})(?:[?&#].*)?$/;
const STREAM = /^\[stream:([A-Za-z0-9]{20,40})\]$/;
const VIDEO = /^(https:\/\/\S+\.(?:mp4|webm|mov|m4v))(?:\?\S*)?$/i;

export function youtubeId(url: string) {
  return url.trim().match(YT)?.[1] ?? null;
}

export function splitContent(content: string): Segment[] {
  const out: Segment[] = [];
  let buf: string[] = [];
  let inFence = false;
  const flush = () => {
    if (buf.join("").trim()) out.push({ type: "md", text: buf.join("\n") });
    buf = [];
  };
  for (const raw of content.split(/\r?\n/)) {
    if (/^\s*(```|~~~)/.test(raw)) inFence = !inFence;
    const line = raw.trim();
    if (!inFence) {
      const yt = line.match(YT);
      const st = line.match(STREAM);
      const vd = line.match(VIDEO);
      if (yt) { flush(); out.push({ type: "youtube", id: yt[1] }); continue; }
      if (st) { flush(); out.push({ type: "stream", uid: st[1] }); continue; }
      if (vd) { flush(); out.push({ type: "video", url: vd[1] }); continue; }
    }
    buf.push(raw);
  }
  flush();
  return out;
}

export type Attachment = { name: string; path: string; url?: string; size: number; type: string };

export function parseAttachments(raw: unknown, bucketPrefix?: string): Attachment[] {
  let arr: unknown = raw;
  if (typeof raw === "string") {
    try { arr = JSON.parse(raw); } catch { return []; }
  }
  if (!Array.isArray(arr)) return [];
  return arr
    .filter((a): a is Attachment =>
      a && typeof a === "object" && typeof a.name === "string" && typeof a.path === "string" &&
      typeof a.size === "number" && typeof a.type === "string")
    .filter((a) => !bucketPrefix || !a.url || a.url.startsWith(bucketPrefix))
    .slice(0, 100)
    .map((a) => ({ name: a.name.slice(0, 200), path: a.path.slice(0, 500), url: a.url, size: a.size, type: a.type.slice(0, 120) }));
}

export function formatBytes(n: number) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 ** 2) return `${(n / 1024).toFixed(0)} KB`;
  if (n < 1024 ** 3) return `${(n / 1024 ** 2).toFixed(1)} MB`;
  return `${(n / 1024 ** 3).toFixed(2)} GB`;
}
