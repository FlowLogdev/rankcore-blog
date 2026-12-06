import { locales, type Locale } from "@/lib/localization/locale";
import { formatPublishedAt, PUBLISHED_TIME_ZONE } from "@/lib/published-at";

/** Server-rendered publish instant. The label is built with an explicit timezone, so it does not drift between UTC hosts and browsers. */
export function PublishedTime({ iso, locale = "en" }: { iso: string | null | undefined; locale?: Locale }) {
  const formatted = formatPublishedAt(iso);
  if (!formatted) return null;
  const label = locale === "en" ? formatted.label : new Intl.DateTimeFormat(locales[locale].tag, {
    dateStyle: "medium", timeStyle: "short", timeZone: PUBLISHED_TIME_ZONE,
  }).format(new Date(formatted.dateTime)) + " ET";
  return <time dateTime={formatted.dateTime}>{label}</time>;
}
