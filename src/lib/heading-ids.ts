import GithubSlugger from "github-slugger";
import type { Heading, Node, Root } from "mdast";
import { toString } from "mdast-util-to-string";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import { unified } from "unified";

const MIN_DEPTH = 2;
const MAX_DEPTH = 4;

type HeadingProps = { id?: string };

function headingData(node: Heading): { hProperties?: HeadingProps } {
  return (node.data ??= {}) as { hProperties?: HeadingProps };
}

function explicitId(node: Heading): string | undefined {
  const id = headingData(node).hProperties?.id;
  return typeof id === "string" && id.length > 0 ? id : undefined;
}

/** Keep a hand-authored id from being reused by a later generated slug. */
function reserve(slugger: GithubSlugger, id: string) {
  if (!Object.hasOwn(slugger.occurrences, id)) slugger.occurrences[id] = 0;
}

function walk(node: Node, visit: (heading: Heading) => void) {
  if (node.type === "heading") {
    const heading = node as Heading;
    if (heading.depth >= MIN_DEPTH && heading.depth <= MAX_DEPTH) visit(heading);
    return;
  }
  if ("children" in node && Array.isArray(node.children)) {
    for (const child of node.children) walk(child, visit);
  }
}

/**
 * Stable h2–h4 ids for one markdown segment.
 * Pass the same slugger through every segment of a post so duplicates get `-1`, `-2`, …
 * Ids already stored on a heading are kept and still count toward deduping.
 */
export function planHeadingIds(markdown: string, slugger: GithubSlugger): string[] {
  const processor = unified().use(remarkParse).use(remarkGfm);
  const tree = processor.runSync(processor.parse(markdown)) as Root;
  const ids: string[] = [];
  walk(tree, (heading) => {
    const existing = explicitId(heading);
    if (existing) {
      reserve(slugger, existing);
      ids.push(existing);
      return;
    }
    ids.push(slugger.slug(toString(heading)));
  });
  return ids;
}

/** Apply ids planned from the source text. Skips headings that already have an id. */
export function remarkApplyHeadingIds(ids: readonly string[]) {
  return () => (tree: Root) => {
    let index = 0;
    walk(tree, (heading) => {
      const planned = ids[index++] ?? "";
      if (explicitId(heading) || !planned) return;
      const data = headingData(heading);
      data.hProperties = { ...data.hProperties, id: planned };
    });
  };
}
