import { createHmac } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";

const labOrigin = "https://labs.rankcore.ai";
const cors = {
  "Access-Control-Allow-Origin": labOrigin,
  "Cache-Control": "no-store",
  Vary: "Origin",
};

export function OPTIONS(request: Request) {
  if (request.headers.get("origin") !== labOrigin) return new Response(null, { status: 403 });
  return new Response(null, {
    status: 204,
    headers: {
      ...cors,
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    },
  });
}

export async function POST(request: Request) {
  const reply = (status: number, message?: string) =>
    Response.json(message ? { message } : { registered: true }, { status, headers: cors });

  if (request.headers.get("origin") !== labOrigin) return new Response(null, { status: 403 });
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get("content-type") ?? "")) {
    return reply(415, "The form could not be read.");
  }
  const text = await request.text();
  if (text.length > 2048) return reply(413, "The form is too large.");

  let data: { email?: unknown; marketingOptIn?: unknown; website?: unknown };
  try {
    data = JSON.parse(text);
    if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error();
  } catch {
    return reply(400, "The form could not be read.");
  }

  if (data.website) return reply(400, "The form could not be accepted.");
  const email = typeof data.email === "string" ? data.email.trim().toLowerCase() : "";
  if (email.length > 254 || !/^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(email)) {
    return reply(400, "Enter a valid email address.");
  }

  const key = process.env.SUPABASE_SECRET_KEY;
  if (!key) return reply(503, "Registration is temporarily unavailable. Please try again.");
  const ip = request.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const fingerprint = createHmac("sha256", key).update("free-lab:" + ip).digest("hex");
  const { data: registered, error } = await createAdminClient().rpc("register_free_lab_learner", {
    p_email: email,
    p_marketing_opt_in: data.marketingOptIn === true,
    p_fingerprint: fingerprint,
  });
  if (error) {
    console.error("Free lab registration could not be recorded", error.code);
    return reply(503, "Registration is temporarily unavailable. Please try again.");
  }
  if (!registered) return reply(429, "Too many attempts. Please try again in a few minutes.");
  return reply(201);
}
