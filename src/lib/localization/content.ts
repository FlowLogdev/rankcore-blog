import "server-only";
import { cache } from "react";
import { gunzipSync } from "node:zlib";
import type { Locale } from "./locale";
import es from "./generated/es.json";
import pt from "./generated/pt.json";
import { translationKey, translationUnits } from "./text.mjs";

type Catalog = Record<string, string>;
const bundled: Record<Exclude<Locale, "en">, Catalog> = { es, pt };

export const getTranslator = cache(async (locale: Locale) => {
  if (locale === "en") return (text: string) => text;
  let catalog = bundled[locale];
  if (process.env.VERCEL_ENV === "production") {
    try {
      const response = await fetch(
        `https://raw.githubusercontent.com/FlowLogdev/rankcore-blog/blog-translations/v1/${locale}.json.gz`,
        { next: { revalidate: 1800 }, signal: AbortSignal.timeout(2000) },
      );
      if (response.ok) {
        const compressed = Buffer.from(await response.arrayBuffer());
        const current = JSON.parse(gunzipSync(compressed, { maxOutputLength: 32 * 1024 * 1024 }).toString("utf8"));
        if (current && typeof current === "object" && !Array.isArray(current)) catalog = current;
      }
    } catch {
      // Bundled translations keep the blog readable when GitHub is unavailable.
    }
  }
  return (text: string) => translationUnits(text).map((segment) => {
    const source = segment.trim();
    const translated = source ? catalog[translationKey(source)] : undefined;
    if (typeof translated !== "string" || !translated) return segment;
    return segment.slice(0, segment.length - segment.trimStart().length) + translated
      + segment.slice(segment.trimEnd().length);
  }).join("");
});
