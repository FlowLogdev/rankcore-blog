import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { emptySnapshot } from "./toggle";
import { REACTIONS, isReaction, type ReactionName, type ReactionSnapshot } from "./types";
import { readVisitorHash } from "./voter";

function fail(error: unknown): never {
  const code =
    error && typeof error === "object" && "code" in error ? String((error as { code?: unknown }).code ?? "") : "";
  if (/^[0-9A-Z]{5}$/.test(code)) console.error("post reaction query failed", code);
  else console.error("post reaction query failed");
  throw new Error("post reaction query failed");
}

export async function publishedPostExists(postId: string) {
  const db = createAdminClient();
  const { data, error } = await db.from("posts").select("id").eq("id", postId).eq("status", "published").maybeSingle();
  if (error) fail(error);
  return Boolean(data);
}

export async function loadSnapshot(postId: string, voterHash: string | null): Promise<ReactionSnapshot> {
  const db = createAdminClient();
  const countsPromise = Promise.all(
    REACTIONS.map(async (reaction) => {
      const { count, error } = await db
        .from("post_reactions")
        .select("id", { count: "exact", head: true })
        .eq("post_id", postId)
        .eq("reaction", reaction);
      if (error) fail(error);
      return [reaction, count ?? 0] as const;
    }),
  );
  const minePromise = voterHash
    ? db.from("post_reactions").select("reaction").eq("post_id", postId).eq("voter_hash", voterHash)
    : Promise.resolve({ data: [] as { reaction: string }[], error: null });

  const [countRows, mineResult] = await Promise.all([countsPromise, minePromise]);
  if (mineResult.error) fail(mineResult.error);

  const snapshot = emptySnapshot();
  for (const [reaction, count] of countRows) snapshot.counts[reaction] = count;
  for (const row of mineResult.data ?? []) {
    if (isReaction(row.reaction)) snapshot.mine[row.reaction] = true;
  }
  return snapshot;
}

/** Counts for the post page. A failed read shows zeros so the article still renders. */
export async function getReactionSnapshot(postId: string): Promise<ReactionSnapshot> {
  try {
    const voterHash = await readVisitorHash();
    return await loadSnapshot(postId, voterHash);
  } catch {
    console.error("reaction snapshot failed");
    return emptySnapshot();
  }
}

export async function addReaction(postId: string, reaction: ReactionName, voterHash: string) {
  const db = createAdminClient();
  if (reaction === "up" || reaction === "down") {
    const other: ReactionName = reaction === "up" ? "down" : "up";
    const { error } = await db
      .from("post_reactions")
      .delete()
      .eq("post_id", postId)
      .eq("voter_hash", voterHash)
      .eq("reaction", other);
    if (error) fail(error);
  }
  const { error } = await db.from("post_reactions").insert({
    post_id: postId,
    reaction,
    voter_hash: voterHash,
  });
  if (error && error.code !== "23505") fail(error);
}

export async function removeReaction(postId: string, reaction: ReactionName, voterHash: string) {
  const db = createAdminClient();
  const { error } = await db
    .from("post_reactions")
    .delete()
    .eq("post_id", postId)
    .eq("voter_hash", voterHash)
    .eq("reaction", reaction);
  if (error) fail(error);
}
