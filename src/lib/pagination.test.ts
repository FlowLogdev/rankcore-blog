import assert from "node:assert/strict";
import test from "node:test";
import { blogPagePath, isPageInRange, parsePageParam, totalPagesFor, visiblePages } from "./pagination.ts";

test("parses a missing page as 1 and rejects junk", () => {
  assert.equal(parsePageParam(undefined), 1);
  assert.equal(parsePageParam("2"), 2);
  assert.equal(parsePageParam(["3", "4"]), 3);
  assert.equal(parsePageParam("1"), 1);
  for (const bad of ["0", "-1", "01", "1.5", "foo", "", "1e2"]) {
    assert.equal(parsePageParam(bad), null, bad);
  }
});

test("treats an empty first page as in range and later pages as not", () => {
  assert.equal(isPageInRange(1, 0), true);
  assert.equal(isPageInRange(2, 0), false);
  assert.equal(isPageInRange(1, 8), true);
  assert.equal(isPageInRange(2, 8), false);
  assert.equal(isPageInRange(2, 8, 3), true);
  assert.equal(isPageInRange(3, 8, 3), true);
  assert.equal(isPageInRange(4, 8, 3), false);
});

test("counts pages from the published total", () => {
  assert.equal(totalPagesFor(0), 0);
  assert.equal(totalPagesFor(8), 1);
  assert.equal(totalPagesFor(12), 1);
  assert.equal(totalPagesFor(13), 2);
  assert.equal(totalPagesFor(8, 3), 3);
});

test("page 1 keeps the bare /blog path", () => {
  assert.equal(blogPagePath(1), "/blog");
  assert.equal(blogPagePath(0), "/blog");
  assert.equal(blogPagePath(2), "/blog?page=2");
});

test("shows every page when there are seven or fewer", () => {
  assert.deepEqual(visiblePages(1, 1), [1]);
  assert.deepEqual(visiblePages(2, 3), [1, 2, 3]);
});

test("collapses a long list around the current page", () => {
  assert.deepEqual(visiblePages(1, 10), [1, 2, "ellipsis", 10]);
  assert.deepEqual(visiblePages(2, 10), [1, 2, 3, "ellipsis", 10]);
  assert.deepEqual(visiblePages(5, 10), [1, "ellipsis", 4, 5, 6, "ellipsis", 10]);
  assert.deepEqual(visiblePages(10, 10), [1, "ellipsis", 9, 10]);
});
