/**
 * Facebook's share link redirects to this page URL (no vanity slug).
 * Tracking parameters from the share redirect are omitted.
 * JSON-LD sameAs lives in structured-data.ts so profiles without icons stay out of this row.
 */
export const SOCIAL_LINKS = [
  {
    name: "Facebook",
    href: "https://www.facebook.com/people/RankCore-AI-LLC/61596525461946/",
  },
  {
    name: "Instagram",
    href: "https://www.instagram.com/rankcore.ai/",
  },
  {
    name: "TikTok",
    href: "https://www.tiktok.com/@rankcore.ai",
  },
  {
    name: "YouTube",
    href: "https://www.youtube.com/@RankcoreAI",
  },
] as const;

export type SocialName = (typeof SOCIAL_LINKS)[number]["name"];
