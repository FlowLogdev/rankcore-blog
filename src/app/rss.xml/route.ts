import { rssFeedResponse } from "@/lib/rss-response";

export const revalidate = 3600;

export async function GET() {
  return rssFeedResponse();
}
