import "server-only";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { isLocale, localeCookie, selectLocale } from "./locale";

export const getBlogLanguage = cache(async () => {
  const [cookieStore, request] = await Promise.all([cookies(), headers()]);
  const stored = cookieStore.get(localeCookie)?.value;
  const preference = isLocale(stored) ? stored : "auto";
  const locale = selectLocale(preference, request.get("accept-language") ?? "", request.get("x-vercel-ip-country") ?? "");
  return { locale, preference } as const;
});
