import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ReactMarkdown from "react-markdown";
import GithubSlugger from "github-slugger";
import type { Heading, Root } from "mdast";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import { unified } from "unified";
import { planHeadingIds, remarkApplyHeadingIds } from "./heading-ids.ts";

const rehearsal = "## Rehearsal: walk an interviewer through one miss\n";

test("slugs the rehearsal heading the way GitHub does", () => {
  const ids = planHeadingIds(rehearsal, new GithubSlugger());
  assert.deepEqual(ids, ["rehearsal-walk-an-interviewer-through-one-miss"]);
});

test("dedupes repeated headings and ignores h1 and h5", () => {
  const ids = planHeadingIds("# Title\n\n## Hello\n\n### Hello!\n\n##### Skip\n\n#### Keep\n", new GithubSlugger());
  assert.deepEqual(ids, ["hello", "hello-1", "keep"]);
});

test("dedupes the same heading across separately rendered segments", () => {
  const slugger = new GithubSlugger();
  assert.deepEqual(planHeadingIds("## Summary\n", slugger), ["summary"]);
  assert.deepEqual(planHeadingIds("### Summary\n", slugger), ["summary-1"]);
});

test("keeps an id that is already on the heading", () => {
  const processor = unified().use(remarkParse).use(remarkGfm);
  const tree = processor.runSync(processor.parse("## Hello\n\n## Hello\n")) as Root;
  const [first, second] = tree.children as Heading[];
  first.data = { hProperties: { id: "custom-id" } };
  remarkApplyHeadingIds(["hello", "hello-1"])()(tree);
  assert.equal(first.data?.hProperties && "id" in first.data.hProperties && first.data.hProperties.id, "custom-id");
  const secondProps = second.data?.hProperties as { id?: string } | undefined;
  assert.equal(secondProps?.id, "hello-1");
});

test("renders the rehearsal id on the h2", () => {
  const ids = planHeadingIds(rehearsal, new GithubSlugger());
  const html = renderToStaticMarkup(createElement(ReactMarkdown, {
    remarkPlugins: [remarkGfm, remarkApplyHeadingIds(ids)],
  }, rehearsal));
  assert.match(html, /<h2 id="rehearsal-walk-an-interviewer-through-one-miss">Rehearsal: walk an interviewer through one miss<\/h2>/);
});
