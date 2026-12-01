import "server-only";
import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { hashVisitor } from "./hash";

/** Anonymous visitor id. httpOnly, so page scripts cannot read it. */
export const VISITOR_COOKIE = "rc_vid";

const VISITOR_ID = /^[a-f0-9]{32}$/;

export function visitorCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 400,
  };
}

function reactionSecret() {
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!secret) throw new Error("reaction identity unavailable");
  return secret;
}

export function validVisitorId(value: string | undefined | null): value is string {
  return Boolean(value && VISITOR_ID.test(value));
}

export async function readVisitorId() {
  const jar = await cookies();
  const value = jar.get(VISITOR_COOKIE)?.value;
  return validVisitorId(value) ? value : null;
}

/** Existing visitor hash, or null when this browser has no reaction cookie yet. */
export async function readVisitorHash() {
  const visitorId = await readVisitorId();
  if (!visitorId) return null;
  return hashVisitor(visitorId, reactionSecret());
}

/**
 * Anonymous id for a vote. New visitors get an httpOnly cookie; callers should
 * also set it on the route response so the proxy cannot drop it.
 */
export async function ensureVisitorIdentity() {
  const existing = await readVisitorId();
  const isNew = !existing;
  const visitorId = existing ?? randomBytes(16).toString("hex");
  if (isNew) {
    const jar = await cookies();
    jar.set(VISITOR_COOKIE, visitorId, visitorCookieOptions());
  }
  return { visitorId, isNew, hash: hashVisitor(visitorId, reactionSecret()) };
}
