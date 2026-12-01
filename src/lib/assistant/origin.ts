import { SITE_URL } from "@/lib/site";

function hostnameAllowed(hostname: string) {
  if (hostname === "blog.rankcore.ai") return true;
  if (hostname === "rankcore-blog.vercel.app") return true;
  if (hostname === "localhost" || hostname === "127.0.0.1") return true;
  // Vercel preview and unique URLs for this project only.
  if (/^rankcore-blog(-git-[a-z0-9-]+)?-flowlogdev-s-projects\.vercel\.app$/.test(hostname)) {
    return true;
  }
  try {
    const siteHost = new URL(SITE_URL).hostname;
    if (hostname === siteHost) return true;
  } catch {
    // SITE_URL can be unset in some test contexts.
  }
  return false;
}

/** Same-site POSTs from this blog (production, preview, or local). */
export function isAllowedOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (origin) {
    try {
      return hostnameAllowed(new URL(origin).hostname);
    } catch {
      return false;
    }
  }
  const referer = request.headers.get("referer");
  if (referer) {
    try {
      return hostnameAllowed(new URL(referer).hostname);
    } catch {
      return false;
    }
  }
  // Non-browser clients omit both; refuse.
  return false;
}
