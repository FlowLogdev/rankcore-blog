import { messages } from "@/lib/localization/messages";
import type { Locale } from "@/lib/localization/locale";
import { formatBytes, type Attachment } from "@/lib/embeds";

function icon(type: string) {
  if (type.startsWith("video/")) return "🎬";
  if (type.startsWith("image/")) return "🖼";
  if (type.startsWith("audio/")) return "🎧";
  if (type.includes("pdf")) return "📕";
  if (type.includes("zip") || type.includes("compressed")) return "🗜";
  return "📄";
}

/** files: [{...attachment, href}] where href is a public or signed download URL. */
export function Downloads({ title, files, locale = "en" }: { title?: string; files: (Attachment & { href: string })[]; locale?: Locale }) {
  if (!files.length) return null;
  const text = messages[locale];
  const heading = title ?? text.downloads;
  return (
    <section className="card mt-12 p-5" aria-label={heading}>
      <h2 className="text-lg">⬇ {heading}</h2>
      <ul className="mt-3 divide-y divide-line">
        {files.map((f) => (
          <li key={f.path} className="flex items-center gap-3 py-2.5 text-sm">
            <span aria-hidden="true">{icon(f.type)}</span>
            <span className="min-w-0 flex-1 truncate">{f.name}</span>
            <span className="text-xs text-muted">{formatBytes(f.size)}</span>
            <a href={f.href} className="btn btn-ghost !min-h-8 !py-1 text-xs" rel="nofollow">{text.download}</a>
          </li>
        ))}
      </ul>
    </section>
  );
}
