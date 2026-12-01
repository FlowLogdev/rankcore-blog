/** Small, fast, low-cost model via Vercel AI Gateway. Pricing is per token. */
export const ASSISTANT_MODEL = "openai/gpt-5-nano";

/** Fallback if the primary model is unavailable. */
export const ASSISTANT_FALLBACK_MODEL = "google/gemini-2.5-flash-lite";

export const MAX_MESSAGE_CHARS = 500;
export const MAX_HISTORY_MESSAGES = 8;
export const MAX_RETRIEVED_POSTS = 5;
export const MAX_OUTPUT_TOKENS = 500;
export const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
export const RATE_LIMIT_MAX = 8;
