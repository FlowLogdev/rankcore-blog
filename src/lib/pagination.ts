export const POSTS_PER_PAGE = 12;

export type PageItem = number | "ellipsis";

/** Accepts a missing param as page 1. Rejects 0, negatives, decimals, and junk. */
export function parsePageParam(raw: string | string[] | undefined): number | null {
  if (raw === undefined) return 1;
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (!value || !/^[1-9]\d*$/.test(value)) return null;
  const page = Number(value);
  if (!Number.isSafeInteger(page)) return null;
  return page;
}

export function totalPagesFor(total: number, perPage = POSTS_PER_PAGE): number {
  if (total <= 0) return 0;
  return Math.ceil(total / perPage);
}

/** Page 1 of an empty list is the empty state. Any later page is out of range. */
export function isPageInRange(page: number, total: number, perPage = POSTS_PER_PAGE): boolean {
  if (page < 1) return false;
  if (total <= 0) return page === 1;
  return page <= totalPagesFor(total, perPage);
}

/** Page 1 is the bare list URL so it stays the canonical entry. */
export function blogPagePath(page: number): string {
  return page <= 1 ? "/blog" : `/blog?page=${page}`;
}

/**
 * Numbered window: 1 2 3 … last, always keeping the first, last, and neighbors
 * of the current page. Seven or fewer pages are listed in full.
 */
export function visiblePages(current: number, total: number): PageItem[] {
  if (total <= 0) return [];
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const items: PageItem[] = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  if (start > 2) items.push("ellipsis");
  for (let n = start; n <= end; n++) items.push(n);
  if (end < total - 1) items.push("ellipsis");
  items.push(total);
  return items;
}
