import { NextResponse } from "next/server";
import { isAllowedOrigin } from "@/lib/assistant/origin";
import { addReaction, loadSnapshot, publishedPostExists, removeReaction } from "@/lib/reactions/data";
import { rateLimitReactions } from "@/lib/reactions/rate-limit";
import { isPostId, isReaction, type ReactionName } from "@/lib/reactions/types";
import { ensureVisitorIdentity, readVisitorHash, VISITOR_COOKIE, visitorCookieOptions } from "@/lib/reactions/voter";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const HEADERS = {
  "Cache-Control": "private, no-store",
  Vary: "Cookie",
};

function json(body: unknown, status = 200, extra?: Record<string, string>) {
  return NextResponse.json(body, { status, headers: { ...HEADERS, ...extra } });
}

function guard(request: Request, id: string) {
  if (!isAllowedOrigin(request)) return json({ error: "Forbidden" }, 403);
  if (!isPostId(id)) return json({ error: "Not found" }, 404);
  const limited = rateLimitReactions(request);
  if (!limited.ok) {
    return json({ error: "Too many reactions. Please wait a minute." }, 429, {
      "Retry-After": String(limited.retryAfterSec),
    });
  }
  return null;
}

async function readReaction(request: Request): Promise<ReactionName | Response> {
  const query = new URL(request.url).searchParams.get("reaction");
  const declaredLength = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(declaredLength) && declaredLength > 200) return json({ error: "Invalid request." }, 400);
  let raw = "";
  try {
    raw = await request.text();
  } catch {
    return json({ error: "Invalid request." }, 400);
  }
  if (raw.length > 200) return json({ error: "Invalid request." }, 400);

  let fromBody: unknown;
  if (raw.trim()) {
    try {
      const parsed = JSON.parse(raw) as { reaction?: unknown };
      fromBody = parsed && typeof parsed === "object" ? parsed.reaction : undefined;
    } catch {
      return json({ error: "Invalid request." }, 400);
    }
  }
  if (isReaction(fromBody)) return fromBody;
  if (request.method === "DELETE" && isReaction(query)) return query;
  return json({ error: "Unknown reaction." }, 400);
}

async function snapshotResponse(postId: string, voterHash: string | null) {
  return json(await loadSnapshot(postId, voterHash));
}

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const blocked = guard(request, id);
  if (blocked) return blocked;
  try {
    if (!(await publishedPostExists(id))) return json({ error: "Not found" }, 404);
    return await snapshotResponse(id, await readVisitorHash());
  } catch {
    console.error("reaction read failed");
    return json({ error: "Couldn't load reactions." }, 500);
  }
}

async function mutate(request: Request, id: string, mode: "add" | "remove") {
  const blocked = guard(request, id);
  if (blocked) return blocked;
  const reaction = await readReaction(request);
  if (reaction instanceof Response) return reaction;
  try {
    if (!(await publishedPostExists(id))) return json({ error: "Not found" }, 404);
    const identity = await ensureVisitorIdentity();
    if (mode === "add") await addReaction(id, reaction, identity.hash);
    else await removeReaction(id, reaction, identity.hash);
    const response = await snapshotResponse(id, identity.hash);
    if (identity.isNew) response.cookies.set(VISITOR_COOKIE, identity.visitorId, visitorCookieOptions());
    return response;
  } catch {
    console.error("reaction update failed");
    return json({ error: "Couldn't save that reaction." }, 500);
  }
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return mutate(request, id, "add");
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return mutate(request, id, "remove");
}
