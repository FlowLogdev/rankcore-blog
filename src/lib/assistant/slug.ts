/** Validate a blog post slug from the widget or request body. */
export function parseAssistantSlug(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const slug = raw.trim().toLowerCase();
  if (slug.length < 1 || slug.length > 200) return null;
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return null;
  return slug;
}

/** Pull /blog/<slug> from the current path. Ignores /blog, pagination, and admin. */
export function currentPostSlug(pathname: string | null | undefined): string | null {
  if (!pathname) return null;
  const match = pathname.match(/^\/blog\/([a-z0-9]+(?:-[a-z0-9]+)*)\/?$/i);
  if (!match) return null;
  return parseAssistantSlug(match[1]);
}
