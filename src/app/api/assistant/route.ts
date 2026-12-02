import type { GatewayProviderOptions } from "@ai-sdk/gateway";
import { convertToModelMessages, streamText, type UIMessage } from "ai";
import { MAIN_SITE } from "@/lib/site";
import {
  ASSISTANT_FALLBACK_MODEL,
  ASSISTANT_MODEL,
  MAX_HISTORY_MESSAGES,
  MAX_MESSAGE_CHARS,
  MAX_OUTPUT_TOKENS,
} from "@/lib/assistant/constants";
import { isAllowedOrigin } from "@/lib/assistant/origin";
import { buildAssistantInstructions } from "@/lib/assistant/prompt";
import { rateLimit } from "@/lib/assistant/rate-limit";
import { searchQueryFromMessages } from "@/lib/assistant/query";
import { searchPublishedPosts } from "@/lib/assistant/search";
import { parseAssistantSlug } from "@/lib/assistant/slug";

export const maxDuration = 30;

function jsonError(status: number, message: string, extra?: Record<string, string>) {
  return new Response(JSON.stringify({ error: message }), {
    status,
    headers: { "Content-Type": "application/json", ...extra },
  });
}

function textFromParts(message: UIMessage) {
  return (message.parts ?? [])
    .filter((part) => part.type === "text")
    .map((part) => ("text" in part ? String(part.text) : ""))
    .join("\n")
    .trim();
}

function sanitizeMessages(input: unknown): UIMessage[] | null {
  if (!Array.isArray(input)) return null;
  const cleaned: UIMessage[] = [];
  for (const raw of input) {
    if (!raw || typeof raw !== "object") continue;
    const role = (raw as { role?: unknown }).role;
    if (role !== "user" && role !== "assistant") continue;
    const parts = (raw as { parts?: unknown }).parts;
    const textParts = Array.isArray(parts)
      ? parts
          .filter((part) => part && typeof part === "object" && (part as { type?: unknown }).type === "text")
          .map((part) => ({
            type: "text" as const,
            text: String((part as { text?: unknown }).text ?? "").slice(0, MAX_MESSAGE_CHARS),
          }))
      : [];
    const id = (raw as { id?: unknown }).id;
    cleaned.push({
      id: typeof id === "string" ? id : crypto.randomUUID(),
      parts: textParts,
      role,
    });
  }
  return cleaned.slice(-MAX_HISTORY_MESSAGES);
}

export async function POST(request: Request) {
  if (!isAllowedOrigin(request)) {
    return jsonError(403, "Forbidden");
  }

  const limited = rateLimit(request);
  if (!limited.ok) {
    return jsonError(429, "Too many questions. Please try again in a few minutes.", {
      "Retry-After": String(limited.retryAfterSec),
    });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError(400, "Invalid request.");
  }

  const messages = sanitizeMessages((body as { messages?: unknown })?.messages);
  if (!messages || messages.length === 0) {
    return jsonError(400, "Please enter a question.");
  }

  const lastUser = [...messages].reverse().find((m) => m.role === "user");
  const question = lastUser ? textFromParts(lastUser) : "";
  if (!question) {
    return jsonError(400, "Please enter a question.");
  }
  if (question.length > MAX_MESSAGE_CHARS) {
    return jsonError(400, `Please keep questions under ${MAX_MESSAGE_CHARS} characters.`);
  }

  const pageSlug = parseAssistantSlug((body as { slug?: unknown })?.slug);
  const retrievalQuery = searchQueryFromMessages(
    messages.filter((m) => m.role === "user").map((m) => textFromParts(m)),
  ) || question;

  let posts;
  try {
    posts = await searchPublishedPosts(retrievalQuery, pageSlug);
  } catch {
    console.error("assistant retrieval failed");
    return jsonError(500, "The assistant is temporarily unavailable.");
  }

  try {
    const result = streamText({
      model: ASSISTANT_MODEL,
      instructions: buildAssistantInstructions(posts),
      messages: await convertToModelMessages(messages),
      maxOutputTokens: MAX_OUTPUT_TOKENS,
      providerOptions: {
        gateway: {
          models: [ASSISTANT_FALLBACK_MODEL],
          tags: ["rankcore-assistant"],
        } satisfies GatewayProviderOptions,
        openai: {
          reasoningEffort: "minimal",
        },
      },
    });

    return result.toUIMessageStreamResponse();
  } catch (error) {
    // Do not log request bodies or visitor text.
    console.error("assistant generation failed");
    const message =
      error instanceof Error && /credit|billing|payment|api key|unauthorized|oidc/i.test(error.message)
        ? `The assistant could not reach the model provider. Please try again later, or contact RankCore AI at ${MAIN_SITE}.`
        : "The assistant is temporarily unavailable.";
    return jsonError(503, message);
  }
}
