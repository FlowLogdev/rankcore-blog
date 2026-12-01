export const REACTIONS = ["up", "down", "heart"] as const;

export type ReactionName = (typeof REACTIONS)[number];

export type ReactionSnapshot = {
  counts: Record<ReactionName, number>;
  mine: Record<ReactionName, boolean>;
};

const POST_ID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isPostId(value: string) {
  return POST_ID.test(value);
}

export function isReaction(value: unknown): value is ReactionName {
  return value === "up" || value === "down" || value === "heart";
}
