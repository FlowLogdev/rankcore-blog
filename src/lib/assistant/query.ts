const SEARCH_QUERY_BUDGET = 200;
const MAX_LATEST_CHARS = 500;

/** Build a retrieval query from recent user turns so follow-ups still find the post. */
export function searchQueryFromMessages(texts: string[]): string {
  const cleaned = texts.map((t) => t.trim()).filter(Boolean);
  if (cleaned.length === 0) return "";

  const latest = cleaned[cleaned.length - 1].slice(0, MAX_LATEST_CHARS);
  const parts: string[] = [];
  let used = latest.length;

  for (let i = cleaned.length - 2; i >= 0; i--) {
    const room = SEARCH_QUERY_BUDGET - used - 1;
    if (room <= 0) break;
    const piece = cleaned[i].slice(0, room).trim();
    if (!piece) break;
    parts.unshift(piece);
    used += piece.length + 1;
  }

  return [...parts, latest].join(" ");
}
