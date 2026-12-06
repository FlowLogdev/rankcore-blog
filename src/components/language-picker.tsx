"use client";

import { localeCookie, locales, type Locale } from "@/lib/localization/locale";

export function LanguagePicker({
  locale, preference, label, automatic,
}: {
  locale: Locale;
  preference: Locale | "auto";
  label: string;
  automatic: string;
}) {
  return (
    <select
      aria-label={label}
      title={`${label} · ${preference === "auto" ? automatic + " · " : ""}${locales[locale].name}`}
      value={preference}
      translate="no"
      className="h-11 w-[6.75rem] rounded-md border border-line bg-bg px-1.5 text-sm text-ink sm:w-auto sm:px-2"
      onChange={({ currentTarget: { value } }) => {
        const lifetime = value === "auto" ? 0 : 31_536_000;
        const secure = location.protocol === "https:" ? "; Secure" : "";
        document.cookie = `${localeCookie}=${value}; Path=/; Max-Age=${lifetime}; SameSite=Lax${secure}`;
        location.reload();
      }}
    >
      <option value="auto">🌐 Auto</option>
      {Object.entries(locales).map(([language, { name, tag }]) => (
        <option key={language} value={language} lang={tag}>{name}</option>
      ))}
    </select>
  );
}
