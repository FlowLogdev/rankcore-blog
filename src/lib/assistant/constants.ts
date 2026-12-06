/** Non-reasoning, fast, low-cost model via Vercel AI Gateway. Pricing is per token. */
export const ASSISTANT_MODEL = "google/gemini-2.5-flash-lite";

/** Fallback if the primary model is unavailable. Reasoning effort is set to minimal. */
export const ASSISTANT_FALLBACK_MODEL = "openai/gpt-5-nano";

export const MAX_MESSAGE_CHARS = 500;
export const MAX_HISTORY_MESSAGES = 8;
export const MAX_RETRIEVED_POSTS = 5;
/**
 * Room for a concrete walkthrough: numbered steps plus a command or config
 * snippet. The prompt still asks for a tight answer, so this is a ceiling.
 */
export const MAX_OUTPUT_TOKENS = 2400;
export const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
export const RATE_LIMIT_MAX = 8;
