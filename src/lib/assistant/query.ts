/** Build a retrieval query from recent user turns so follow-ups still find the post. */
export function searchQueryFromMessages(texts: string[]): string {
  const cleaned = texts.map((t) => t.trim()).filter(Boolean);
  return cleaned.slice(-3).join(" ").trim().slice(0, 200);
}
