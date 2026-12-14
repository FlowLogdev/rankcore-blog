import { createAdminClient } from "@/lib/supabase/admin";
import {
  boundedText, cleanEmail, createSubmission, FormRejection, reject, rejection,
} from "@/lib/public-form.mjs";

const labOrigin = "https://labs.rankcore.ai";
const cors = {
  "Access-Control-Allow-Origin": labOrigin,
  "Cache-Control": "no-store",
  Vary: "Origin",
};

const failures: Record<number, string> = {
  400: "Check the form and enter a valid email address.",
  403: "Complete the security check and try again.",
  409: "Registration is already in progress. Please try again.",
  413: "The form is too large.",
  415: "The form could not be read.",
  429: "Too many attempts. Please try again in a few minutes.",
  503: "Registration is temporarily unavailable. Please try again.",
};

export function OPTIONS(request: Request) {
  if (request.headers.get("origin") !== labOrigin) return new Response(null, { status: 403 });
  return new Response(null, {
    status: 204,
    headers: {
      ...cors,
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    },
  });
}

export function GET(request: Request) {
  if (request.headers.get("origin") !== labOrigin) return new Response(null, { status: 403 });
  const turnstileSiteKey = process.env.TURNSTILE_SITE_KEY;
  if (!turnstileSiteKey) return new Response(null, { status: 503, headers: cors });
  return Response.json({ turnstileSiteKey }, { headers: cors });
}

export async function POST(request: Request) {
  const action = "lab_registration";
  try {
    if (request.headers.get("origin") !== labOrigin) reject(403, "unexpected_origin");
    const client = createAdminClient();
    const db = async (name: string, args: Record<string, string>) => {
      const { data, error } = await client.rpc(name, args);
      if (error) reject(503, "guard_store_unavailable");
      return data;
    };
    const guard = await createSubmission({
      headers: request.headers, action, origins: [labOrigin], db,
      secret: process.env.TURNSTILE_SECRET, hashKey: process.env.FORM_HASH_KEY,
      edgeSecret: process.env.FORM_EDGE_SECRET,
    });
    if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get("content-type") ?? "")) reject(415, "invalid_content_type");
    if (!request.body || Number(request.headers.get("content-length")) > 4096) reject(413, "body_too_large");
    const raw = await boundedText(request.body as unknown as AsyncIterable<Uint8Array>, 4096);
    let data: { email?: unknown; marketingOptIn?: unknown; website?: unknown; turnstileToken?: unknown };
    try { data = JSON.parse(raw); }
    catch { return reject(400, "invalid_json"); }
    if (!data || typeof data !== "object" || Array.isArray(data)) reject(400, "invalid_json");
    if (data.website !== "") reject(400, "honeypot");
    if (typeof data.marketingOptIn !== "boolean") reject(400, "invalid_consent");

    const email = cleanEmail(data.email).toLowerCase();
    await guard.verify(data.turnstileToken);
    const reserve = guard.reserve([email, data.marketingOptIn]);
    const reservation = await reserve.catch(async (error: unknown) => {
      if (!(error instanceof FormRejection) || error.status !== 409) throw error;
      const { data: existing, error: lookupError } = await client.from("free_lab_registrations")
        .select("marketing_opted_in_at").eq("email", email).maybeSingle();
      if (lookupError) reject(503, "registration_store_unavailable");
      if (!existing || (data.marketingOptIn && !existing.marketing_opted_in_at)) throw error;
      rejection(error, action);
      return null;
    });
    if (!reservation) return Response.json({ registered: true }, { headers: cors });
    const { data: registered, error } = await client.rpc("register_free_lab_learner", {
      p_email: email,
      p_marketing_opt_in: data.marketingOptIn,
      p_fingerprint: reservation.key,
    });
    if (error || !registered) {
      await reservation.release();
      reject(error ? 503 : 429, error ? "registration_store_unavailable" : "registration_limit");
    }
    return Response.json({ registered: true }, { status: 201, headers: cors });
  } catch (error) {
    const { status, retryAfter } = rejection(error, action);
    if (request.headers.get("origin") !== labOrigin) return new Response(null, { status: 403 });
    return Response.json({ message: failures[status] ?? failures[503] }, {
      status, headers: { ...cors, ...(retryAfter ? { "Retry-After": String(retryAfter) } : {}) },
    });
  }
}
