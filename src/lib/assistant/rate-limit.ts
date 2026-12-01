import { createHash } from "node:crypto";
import { RATE_LIMIT_MAX, RATE_LIMIT_WINDOW_MS } from "./constants";

type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();

function clientIp(request: Request) {
  const vercel = request.headers.get("x-vercel-forwarded-for");
  const forwarded = request.headers.get("x-forwarded-for");
  const real = request.headers.get("x-real-ip");
  const raw = (vercel || forwarded || real || "").split(",")[0]?.trim() || "unknown";
  return raw;
}

function bucketKey(ip: string) {
  return createHash("sha256").update(ip).digest("hex").slice(0, 16);
}

function prune(now: number) {
  if (buckets.size < 200) return;
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
}

/**
 * In-memory per-instance limit. Not a global store, but enough to curb abuse
 * on a preview/production function instance without logging the IP.
 */
export function rateLimit(request: Request): { ok: true } | { ok: false; retryAfterSec: number } {
  const now = Date.now();
  prune(now);
  const key = bucketKey(clientIp(request));
  const existing = buckets.get(key);
  if (!existing || existing.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return { ok: true };
  }
  if (existing.count >= RATE_LIMIT_MAX) {
    return { ok: false, retryAfterSec: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)) };
  }
  existing.count += 1;
  return { ok: true };
}
