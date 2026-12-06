import Link from "next/link";
import { messages } from "@/lib/localization/messages";
import type { Locale } from "@/lib/localization/locale";
import { visiblePages } from "@/lib/pagination";

const pageLink =
  "inline-flex h-10 min-w-10 items-center justify-center rounded-[7px] border border-[#3d4b65] px-2.5 text-sm text-ink hover:bg-[#202d46]";
const currentPage =
  "inline-flex h-10 min-w-10 items-center justify-center rounded-[7px] bg-action px-2.5 text-sm font-bold text-[#10172e]";
const edgeLink = "btn btn-ghost !min-h-10 !px-3 !py-1.5 text-sm";
const edgeDisabled = "btn btn-ghost pointer-events-none !min-h-10 !px-3 !py-1.5 text-sm opacity-40";

export function Pagination({
  page,
  totalPages,
  hrefFor,
  label = "Pagination",
  locale = "en",
}: {
  page: number;
  totalPages: number;
  hrefFor: (page: number) => string;
  label?: string;
  locale?: Locale;
}) {
  if (totalPages < 1) return null;
  const text = messages[locale];
  const summary = text.pageSummary(page, totalPages);
  if (totalPages === 1) {
    return <p className="mt-8 text-center text-sm text-muted">{summary}</p>;
  }
  const prev = page > 1 ? hrefFor(page - 1) : null;
  const next = page < totalPages ? hrefFor(page + 1) : null;
  const items = visiblePages(page, totalPages);

  return (
    <nav aria-label={label} className="mt-8 flex flex-wrap items-center justify-center gap-2">
      <p className="mb-1 w-full text-center text-sm text-muted">{summary}</p>
      {prev ? (
        <Link href={prev} rel="prev" className={edgeLink}>
          {text.previous}
        </Link>
      ) : (
        <span className={edgeDisabled} aria-disabled="true">
          {text.previous}
        </span>
      )}
      <ol className="flex flex-wrap items-center justify-center gap-2">
        {items.map((item, index) =>
          item === "ellipsis" ? (
            <li key={`ellipsis-${index}`} className="px-1 text-muted" aria-hidden="true">
              …
            </li>
          ) : item === page ? (
            <li key={item}>
              <span aria-current="page" className={currentPage}>
                {item}
              </span>
            </li>
          ) : (
            <li key={item}>
              <Link href={hrefFor(item)} className={pageLink}>
                {item}
              </Link>
            </li>
          ),
        )}
      </ol>
      {next ? (
        <Link href={next} rel="next" className={edgeLink}>
          {text.next}
        </Link>
      ) : (
        <span className={edgeDisabled} aria-disabled="true">
          {text.next}
        </span>
      )}
    </nav>
  );
}
