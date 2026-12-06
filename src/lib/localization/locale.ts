export const locales = {
  en: { name: "English", tag: "en-US" },
  es: { name: "Español", tag: "es" },
  pt: { name: "Português", tag: "pt-BR" },
} as const;
export type Locale = keyof typeof locales;
export const localeCookie = "rankcore_blog_language";

const countries: Partial<Record<string, Locale>> = {
  AR: "es", BO: "es", CL: "es", CO: "es", CR: "es", CU: "es", DO: "es",
  EC: "es", ES: "es", GQ: "es", GT: "es", HN: "es", MX: "es", NI: "es",
  PA: "es", PE: "es", PR: "es", PY: "es", SV: "es", UY: "es", VE: "es",
  AO: "pt", BR: "pt", CV: "pt", GW: "pt", MZ: "pt", PT: "pt", ST: "pt",
};

export function isLocale(value: string | undefined): value is Locale {
  return value !== undefined && Object.hasOwn(locales, value);
}

export function selectLocale(preference: string | undefined, acceptLanguage: string, country: string): Locale {
  if (isLocale(preference)) return preference;
  const browserLanguages = acceptLanguage.split(",").map((entry) => {
    const [tag, quality] = entry.trim().split(";");
    const weight = quality ? Number(quality.trim().match(/^q=(0(?:\.\d{0,3})?|1(?:\.0{0,3})?)$/i)?.[1]) : 1;
    return { language: tag.toLowerCase().split("-")[0], weight };
  }).filter(({ weight }) => weight > 0).sort((a, b) => b.weight - a.weight);
  const browser = browserLanguages.find(({ language }) => isLocale(language))?.language;
  if (isLocale(browser)) return browser;
  const region = country.toUpperCase();
  return Object.hasOwn(countries, region) ? countries[region] ?? "en" : "en";
}
