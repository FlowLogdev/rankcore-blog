export const BOOK_SLUGS = ["agentic-ai-roadmap-2026", "linux-commands"];
export function isBook(slug: string) {
  return BOOK_SLUGS.includes(slug);
}
