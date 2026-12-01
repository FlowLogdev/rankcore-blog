import assert from "node:assert/strict";
import test from "node:test";
import { hashVisitor } from "./hash.ts";
import { applyToggle, emptySnapshot, nextReactionOp, parseSnapshot } from "./toggle.ts";

test("thumbs replace each other and heart stays independent", () => {
  let state = emptySnapshot();
  state = applyToggle(state, "up");
  assert.deepEqual(state.mine, { up: true, down: false, heart: false });
  assert.equal(state.counts.up, 1);

  state = applyToggle(state, "heart");
  assert.deepEqual(state.mine, { up: true, down: false, heart: true });
  assert.equal(state.counts.heart, 1);
  assert.equal(state.counts.up, 1);

  state = applyToggle(state, "down");
  assert.deepEqual(state.mine, { up: false, down: true, heart: true });
  assert.equal(state.counts.up, 0);
  assert.equal(state.counts.down, 1);

  state = applyToggle(state, "down");
  assert.equal(state.mine.down, false);
  assert.equal(state.counts.down, 0);
  assert.equal(state.mine.heart, true);
});

test("removing a reaction never drives the count negative", () => {
  const removed = applyToggle(
    { counts: { up: 0, down: 0, heart: 0 }, mine: { up: true, down: false, heart: true } },
    "up",
  );
  assert.equal(removed.counts.up, 0);
  assert.equal(removed.mine.up, false);
  const heart = applyToggle(removed, "heart");
  assert.equal(heart.counts.heart, 0);
  assert.equal(heart.mine.heart, false);
});

test("switching thumbs is one POST", () => {
  const server = applyToggle(emptySnapshot(), "up");
  const desired = applyToggle(server, "down");
  assert.deepEqual(nextReactionOp(server, desired), { method: "POST", reaction: "down" });
  assert.equal(nextReactionOp(desired, desired), null);
});

test("parseSnapshot accepts the API shape and rejects junk", () => {
  const ok = parseSnapshot({
    counts: { up: 2, down: 0, heart: 4 },
    mine: { up: true, down: false, heart: false },
  });
  assert.equal(ok?.counts.heart, 4);
  assert.equal(ok?.mine.up, true);
  assert.equal(parseSnapshot({ counts: { up: -1, down: 0, heart: 0 }, mine: { up: false, down: false, heart: false } }), null);
  assert.equal(parseSnapshot({ counts: { up: 1.5, down: 0, heart: 0 }, mine: { up: false, down: false, heart: false } }), null);
  assert.equal(parseSnapshot(null), null);
});

test("voter hash is a stable salted sha256 and changes with the secret", () => {
  const first = hashVisitor("a".repeat(32), "server-secret");
  const second = hashVisitor("a".repeat(32), "server-secret");
  const otherVisitor = hashVisitor("b".repeat(32), "server-secret");
  const otherSecret = hashVisitor("a".repeat(32), "other-secret");
  assert.equal(first, second);
  assert.match(first, /^[a-f0-9]{64}$/);
  assert.notEqual(first, otherVisitor);
  assert.notEqual(first, otherSecret);
  assert.equal(first.includes("server-secret"), false);
});
