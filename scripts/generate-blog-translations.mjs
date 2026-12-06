import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { parseEnv } from "node:util";
import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import { splitContent } from "../src/lib/embeds.ts";
import { translationKey, translationUnits, translatable, maskTerms, walkMarkdownText } from "../src/lib/localization/text.mjs";

const settings = process.env.BLOG_TRANSLATION_ENV_FILE
  ? parseEnv(readFileSync(process.env.BLOG_TRANSLATION_ENV_FILE, "utf-8"))
  : process.env;
const endpoint = settings.NEXT_PUBLIC_SUPABASE_URL;
const key = settings.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
if (!endpoint || !key?.startsWith("sb_publishable_")) throw new Error("Published content requires the public Supabase URL and publishable key.");

const sourceUrl = new URL(endpoint);
if (sourceUrl.protocol !== "https:" || !sourceUrl.hostname.endsWith(".supabase.co")) {
  throw new Error("The published content source must be a hosted Supabase project.");
}

async function fetchPublished(table, select) {
  const url = new URL(`/rest/v1/${table}`, sourceUrl);
  url.search = new URLSearchParams({ select, status: "eq.published", order: "id.asc" }).toString();
  const records = [];
  for (let offset = 0; ; offset += 100) {
    url.searchParams.set("offset", String(offset));
    url.searchParams.set("limit", "100");
    const response = await fetch(url, { headers: { apikey: key }, signal: AbortSignal.timeout(30_000) });
    if (!response.ok) throw new Error(`Could not read published ${table}: HTTP ${response.status}`);
    const rows = await response.json();
    records.push(...rows);
    if (rows.length < 100) return records;
  }
}

const parser = unified().use(remarkParse).use(remarkGfm);
const units = new Map();
function collect(text) {
  if (!text) return "";
  for (const candidate of translationUnits(text)) {
    const source = candidate.trim();
    if (translatable(source)) units.set(translationKey(source), source);
  }
  return text;
}

function collectMarkdown(markdown) {
  for (const segment of splitContent(markdown)) {
    if (segment.type === "md") walkMarkdownText(parser.parse(segment.text), collect);
  }
}

const [posts, courses] = await Promise.all([
  fetchPublished("posts", "title,excerpt,content"),
  fetchPublished("courses", "title,subtitle,description,lessons(title)"),
]);
if (!posts.length) throw new Error("No published articles were found. Existing translations were kept.");
for (const { title, excerpt, content } of posts) {
  collect(title);
  collect(excerpt);
  collectMarkdown(content);
}
for (const { title, subtitle, description, lessons } of courses) {
  collect(title);
  collect(subtitle);
  collectMarkdown(description);
  for (const lesson of lessons ?? []) collect(lesson.title);
}
console.log(`Found ${posts.length} published articles, ${courses.length} courses, and ${units.size} unique text segments.`);

const folders = { es: "en_es", pt: "translate-en_pb-1_9" };
for (const [locale, model] of Object.entries(folders)) {
  const output = new URL(`../src/lib/localization/generated/${locale}.json`, import.meta.url);
  const previous = JSON.parse(readFileSync(output, "utf-8"));
  const missing = [...units].filter(([hash]) => !Object.hasOwn(previous, hash));
  const modelRoot = process.env.BLOG_TRANSLATION_MODELS;
  if (!modelRoot) throw new Error("Set BLOG_TRANSLATION_MODELS to the unpacked Argos model directory.");
  console.log(`Translating ${missing.length} new ${locale} segments.`);
  const input = missing.map(([hash, source]) => ({ hash, source, ...maskTerms(source) }));
  if (input.length) {
    const result = spawnSync(
      process.env.BLOG_TRANSLATION_PYTHON ?? "python3",
      [fileURLToPath(new URL("./translate-blog.py", import.meta.url)), `${modelRoot}/${model}`],
      {
        input: JSON.stringify(input),
        encoding: "utf8",
        env: { PATH: process.env.PATH },
        maxBuffer: 64 * 1024 * 1024,
        stdio: ["pipe", "pipe", "inherit"],
      },
    );
    if (result.error || result.status !== 0) throw result.error ?? new Error(`Translation failed for ${locale}.`);
    Object.assign(previous, JSON.parse(result.stdout));
  }
  const current = Object.fromEntries([...units.keys()].sort().filter((hash) => Object.hasOwn(previous, hash))
    .map((hash) => [hash, previous[hash]]));
  writeFileSync(output, JSON.stringify(current, null, 2) + "\n");
}
