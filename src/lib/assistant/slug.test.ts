import assert from "node:assert/strict";
import test from "node:test";
import { currentPostSlug, parseAssistantSlug } from "./slug.ts";

test("accepts a normal published-post slug", () => {
  assert.equal(
    parseAssistantSlug("agentic-ai-roadmap-2026-from-zero-to-production-agents"),
    "agentic-ai-roadmap-2026-from-zero-to-production-agents",
  );
  assert.equal(parseAssistantSlug("  What-Is-CUDA  "), "what-is-cuda");
});

test("rejects junk slugs", () => {
  assert.equal(parseAssistantSlug(""), null);
  assert.equal(parseAssistantSlug("../etc/passwd"), null);
  assert.equal(parseAssistantSlug("foo/bar"), null);
  assert.equal(parseAssistantSlug("foo bar"), null);
  assert.equal(parseAssistantSlug(-1), null);
  assert.equal(parseAssistantSlug(null), null);
});

test("reads a post slug from the blog path and ignores other routes", () => {
  assert.equal(
    currentPostSlug("/blog/agentic-ai-roadmap-2026-from-zero-to-production-agents"),
    "agentic-ai-roadmap-2026-from-zero-to-production-agents",
  );
  assert.equal(currentPostSlug("/blog/agentic-ai-roadmap-2026-from-zero-to-production-agents/"), "agentic-ai-roadmap-2026-from-zero-to-production-agents");
  assert.equal(currentPostSlug("/blog"), null);
  assert.equal(currentPostSlug("/blog/"), null);
  assert.equal(currentPostSlug("/blog/page/2"), null);
  assert.equal(currentPostSlug("/admin"), null);
  assert.equal(currentPostSlug("/"), null);
});
