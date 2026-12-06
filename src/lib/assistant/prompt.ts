import { MAIN_SITE } from "@/lib/site";
import { buildAssistantPolicy } from "./policy";
import type { RetrievedPost } from "./types";

export function buildAssistantInstructions(posts: RetrievedPost[]) {
  return buildAssistantPolicy(posts, MAIN_SITE);
}
