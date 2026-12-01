import { REACTIONS, type ReactionName, type ReactionSnapshot } from "./types";

export function emptySnapshot(): ReactionSnapshot {
  return {
    counts: { up: 0, down: 0, heart: 0 },
    mine: { up: false, down: false, heart: false },
  };
}

/** Toggle one reaction. Up and down replace each other. Heart is independent. */
export function applyToggle(snapshot: ReactionSnapshot, reaction: ReactionName): ReactionSnapshot {
  const counts = { ...snapshot.counts };
  const mine = { ...snapshot.mine };

  if (reaction === "heart") {
    mine.heart = !mine.heart;
    counts.heart = Math.max(0, counts.heart + (mine.heart ? 1 : -1));
    return { counts, mine };
  }

  const other: ReactionName = reaction === "up" ? "down" : "up";
  if (mine[reaction]) {
    mine[reaction] = false;
    counts[reaction] = Math.max(0, counts[reaction] - 1);
    return { counts, mine };
  }
  if (mine[other]) {
    mine[other] = false;
    counts[other] = Math.max(0, counts[other] - 1);
  }
  mine[reaction] = true;
  counts[reaction] += 1;
  return { counts, mine };
}

/**
 * Next write that moves the server toward the visitor's desired reactions.
 * Adding the opposite thumb also clears the other one on the server, so a
 * switch is a single POST.
 */
export function nextReactionOp(
  server: ReactionSnapshot,
  desired: ReactionSnapshot,
): { method: "POST" | "DELETE"; reaction: ReactionName } | null {
  if (desired.mine.up && !server.mine.up) return { method: "POST", reaction: "up" };
  if (desired.mine.down && !server.mine.down) return { method: "POST", reaction: "down" };
  if (server.mine.up && !desired.mine.up) return { method: "DELETE", reaction: "up" };
  if (server.mine.down && !desired.mine.down) return { method: "DELETE", reaction: "down" };
  if (desired.mine.heart !== server.mine.heart) {
    return { method: desired.mine.heart ? "POST" : "DELETE", reaction: "heart" };
  }
  return null;
}

export function parseSnapshot(value: unknown): ReactionSnapshot | null {
  if (!value || typeof value !== "object") return null;
  const record = value as { counts?: unknown; mine?: unknown };
  if (!record.counts || typeof record.counts !== "object" || !record.mine || typeof record.mine !== "object") {
    return null;
  }
  const counts = record.counts as Record<string, unknown>;
  const mine = record.mine as Record<string, unknown>;
  const snapshot = emptySnapshot();
  for (const reaction of REACTIONS) {
    const count = counts[reaction];
    const flagged = mine[reaction];
    if (typeof count !== "number" || !Number.isInteger(count) || count < 0 || count > 1_000_000) return null;
    if (typeof flagged !== "boolean") return null;
    snapshot.counts[reaction] = count;
    snapshot.mine[reaction] = flagged;
  }
  return snapshot;
}
