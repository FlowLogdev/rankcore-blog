import "server-only";

const API = "https://api.cloudflare.com/client/v4";

function account() {
  const id = process.env.CLOUDFLARE_ACCOUNT_ID;
  const token = process.env.CLOUDFLARE_STREAM_API_TOKEN;
  if (!id || !token) throw new Error("Cloudflare Stream is not configured");
  return { id, token };
}

export function streamConfigured() {
  return Boolean(process.env.CLOUDFLARE_ACCOUNT_ID && process.env.CLOUDFLARE_STREAM_API_TOKEN);
}

/** Create a signed playback token (valid `hours`, max 24). Returns null if Stream isn't configured. */
export async function signedPlaybackToken(videoUid: string, hours = 4): Promise<string | null> {
  if (!streamConfigured()) return null;
  const { id, token } = account();
  const res = await fetch(`${API}/accounts/${id}/stream/${encodeURIComponent(videoUid)}/token`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ exp: Math.floor(Date.now() / 1000) + Math.min(hours, 24) * 3600 }),
    cache: "no-store",
  });
  if (!res.ok) {
    console.error("Stream token error", res.status, await res.text());
    return null;
  }
  const json = (await res.json()) as { result?: { token?: string } };
  return json.result?.token ?? null;
}

export function iframeUrl(tokenOrUid: string) {
  const code = process.env.CLOUDFLARE_STREAM_CUSTOMER_CODE;
  return code
    ? `https://customer-${code}.cloudflarestream.com/${tokenOrUid}/iframe`
    : `https://iframe.videodelivery.net/${tokenOrUid}`;
}

/** Start a tus direct-creator upload. Returns the one-time upload URL and the new video UID. */
export async function createTusUpload(opts: { uploadLength: string; uploadMetadata: string | null }) {
  const { id, token } = account();
  // Always require signed URLs so paid lessons can't be shared by link.
  const meta = ["requiresignedurls"];
  if (opts.uploadMetadata) {
    for (const pair of opts.uploadMetadata.split(",")) {
      const key = pair.trim().split(" ")[0];
      if (key === "name") meta.push(pair.trim());
    }
  }
  const res = await fetch(`${API}/accounts/${id}/stream?direct_user=true`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Tus-Resumable": "1.0.0",
      "Upload-Length": opts.uploadLength,
      "Upload-Metadata": meta.join(","),
    },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Stream upload init failed: ${res.status} ${await res.text()}`);
  return { location: res.headers.get("Location"), uid: res.headers.get("stream-media-id") };
}

export async function getVideoDetails(videoUid: string) {
  const { id, token } = account();
  const res = await fetch(`${API}/accounts/${id}/stream/${encodeURIComponent(videoUid)}`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  if (!res.ok) return null;
  const json = (await res.json()) as {
    result?: { readyToStream?: boolean; duration?: number; status?: { state?: string; pctComplete?: string } };
  };
  return json.result ?? null;
}

/** Live check used by the admin Setup panel: token valid, Stream enabled, permission OK. */
export async function streamHealth(): Promise<{ ok: boolean; detail: string }> {
  if (!streamConfigured()) return { ok: false, detail: "not configured" };
  const { id, token } = account();
  try {
    const res = await fetch(`${API}/accounts/${id}/stream?limit=1`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    const json = (await res.json().catch(() => null)) as
      | { success?: boolean; errors?: { code?: number; message?: string }[]; result?: unknown[] }
      | null;
    if (res.ok && json?.success) return { ok: true, detail: "connected" };
    const err = json?.errors?.[0];
    return { ok: false, detail: `HTTP ${res.status}${err ? ` — ${err.code}: ${err.message}` : ""}` };
  } catch (e) {
    return { ok: false, detail: e instanceof Error ? e.message : "request failed" };
  }
}
