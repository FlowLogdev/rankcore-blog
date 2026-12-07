import { readFile } from "node:fs/promises";
import { basename } from "node:path";
import { createClient } from "@supabase/supabase-js";

const args = process.argv.slice(2);
const apply = args[0] === "--apply";
const [price, pdf, zip] = apply ? args.slice(1) : args;
const priceCents = Number(price);
if (!Number.isSafeInteger(priceCents) || priceCents <= 0 || !pdf || !zip) {
  throw new Error("Usage: node scripts/seed-python-course.mjs [--apply] PRICE_CENTS BOOK.pdf LABS.zip");
}
const slug = "python-from-first-line-to-portfolio";
const syllabus = JSON.parse(await readFile(new URL("../src/lib/python-course/syllabus.json", import.meta.url), "utf8"));
const materials = await readFile(new URL("../.python-course-private/materials.json", import.meta.url));
const files = await Promise.all([
  [pdf, "application/pdf"], [zip, "application/zip"],
].map(async ([file, type]) => {
  const bytes = await readFile(file);
  const name = basename(file);
  return { name, bytes, size: bytes.length, type, path: `${slug}/${name}` };
}));
console.log(JSON.stringify({ apply, slug, priceCents, records: syllabus.length, privateFiles: files.map(({ name, size }) => ({ name, size })) }, null, 2));
if (!apply) process.exit(0);

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) throw new Error("Set the approved Academy Supabase URL and server key.");
const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
function check({ data, error }) {
  if (error) throw new Error(error.message);
  return data;
}

let course = check(await supabase.from("courses").select("id,status,price_cents").eq("slug", slug).maybeSingle());
if (course?.status === "published") throw new Error("The product is already published. Use the Academy admin to maintain it.");
if (course && course.price_cents !== priceCents) throw new Error("Draft price differs. Review the draft in Academy admin before continuing.");
if (!course) {
  course = check(await supabase.from("courses").insert({
    slug,
    title: "Python from First Line to Portfolio",
    subtitle: "24 lessons, 24 labs, and three portfolio projects.",
    description: "Learn Python with practical labs, a course PDF, companion notebooks and scripts, and three portfolio projects. Begin with the free sample on the Python portal.",
    cover_image_url: "https://blog.rankcore.ai/python-portfolio-cover.jpg",
    price_cents: priceCents,
    currency: "usd",
    status: "draft",
  }).select("id,status,price_cents").single());
}
const rows = check(await supabase.from("lessons").select("position,title").eq("course_id", course.id));
const existing = new Map(rows.map(({ position, title }) => [position, title]));
if (existing.size !== rows.length || syllabus.some(({ number, title }) => existing.has(number) && existing.get(number) !== title)) {
  throw new Error("Existing lesson positions differ from the supplied curriculum. Review them before importing.");
}
const missing = syllabus.filter(({ number }) => !existing.has(number)).map(({ number, title }) => ({
  course_id: course.id, position: number, title, is_preview: false,
}));
if (missing.length) check(await supabase.from("lessons").insert(missing));

const materialsPath = `${slug}/materials.json`;
check(await supabase.storage.from("course-files").upload(materialsPath, materials, { contentType: "application/json", upsert: true }));
for (const { path, bytes, type } of files) {
  check(await supabase.storage.from("course-files").upload(path, bytes, { contentType: type, upsert: true }));
}
check(await supabase.from("course_downloads").upsert({
  course_id: course.id,
  attachments: files.map(({ name, path, size, type }) => ({ name, path, size, type })),
}, { onConflict: "course_id" }));
console.log(`Draft ready with ${syllabus.length} course items and two private downloads.`);
