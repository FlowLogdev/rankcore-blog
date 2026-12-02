import assert from "node:assert/strict";
import test from "node:test";
import { searchQueryFromMessages } from "./query.ts";

const SEARCH_BUDGET = 200;

test("joins the last few user turns so a follow-up keeps earlier terms", () => {
  assert.equal(
    searchQueryFromMessages(["Tell me about the Agentic AI Roadmap", "and how many hours is each phase?"]),
    "Tell me about the Agentic AI Roadmap and how many hours is each phase?",
  );
});

test("ignores blank turns and keeps a single question that is already under 500 characters", () => {
  assert.equal(searchQueryFromMessages(["", "  CUDA  "]), "CUDA");
  const long = "x".repeat(300);
  assert.equal(searchQueryFromMessages([long]), long);
});

test("keeps a short follow-up when an earlier turn already fills the 200-character budget", () => {
  const earlier = "a".repeat(240);
  const followUp = "how many hours is each phase?";
  const query = searchQueryFromMessages([earlier, followUp]);

  assert.equal(query.endsWith(followUp), true);
  assert.equal(query.includes(followUp), true);
  assert.equal(query.length, SEARCH_BUDGET);
  assert.equal(query.startsWith("a"), true);
});
