import assert from "node:assert/strict";
import test from "node:test";
import { searchQueryFromMessages } from "./query.ts";

test("joins the last few user turns so a follow-up keeps earlier terms", () => {
  assert.equal(
    searchQueryFromMessages(["Tell me about the Agentic AI Roadmap", "and how many hours is each phase?"]),
    "Tell me about the Agentic AI Roadmap and how many hours is each phase?",
  );
});

test("ignores blank turns and caps length", () => {
  assert.equal(searchQueryFromMessages(["", "  CUDA  "]), "CUDA");
  const long = "x".repeat(300);
  assert.equal(searchQueryFromMessages([long]).length, 200);
});
