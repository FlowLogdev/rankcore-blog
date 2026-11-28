import { formatPublishedAt } from "@/lib/published-at";

/** Server-rendered publish instant. The label is built with an explicit timezone, so it does not drift between UTC hosts and browsers. */
export function PublishedTime({ iso }: { iso: string | null | undefined }) {
  const formatted = formatPublishedAt(iso);
  if (!formatted) return null;
  return <time dateTime={formatted.dateTime}>{formatted.label}</time>;
}
