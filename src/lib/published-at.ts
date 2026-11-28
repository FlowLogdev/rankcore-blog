/** Florida business timezone. Pinned so UTC servers and browsers format the same instant. */
export const PUBLISHED_TIME_ZONE = "America/New_York";

const publishedAtFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: PUBLISHED_TIME_ZONE,
  month: "short",
  day: "numeric",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

export type PublishedAtLabel = {
  /** Canonical UTC instant for the `<time dateTime>` attribute. */
  dateTime: string;
  /** Display label, e.g. "Nov 28, 2026 · 12:02 AM ET". */
  label: string;
};

function part(parts: Intl.DateTimeFormatPart[], type: Intl.DateTimeFormatPartTypes) {
  return parts.find((p) => p.type === type)?.value ?? "";
}

/**
 * Format a publish instant in America/New_York.
 * Parts are assembled explicitly so the label does not depend on ICU separators
 * (including the narrow no-break space some engines put before AM/PM).
 */
export function formatPublishedAt(iso: string | null | undefined): PublishedAtLabel | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  const parts = publishedAtFormatter.formatToParts(date);
  const month = part(parts, "month");
  const day = part(parts, "day");
  const year = part(parts, "year");
  const hour = part(parts, "hour");
  const minute = part(parts, "minute");
  const dayPeriod = part(parts, "dayPeriod");
  if (!month || !day || !year || !hour || !minute || !dayPeriod) return null;
  return {
    dateTime: date.toISOString(),
    label: `${month} ${day}, ${year} · ${hour}:${minute} ${dayPeriod} ET`,
  };
}
