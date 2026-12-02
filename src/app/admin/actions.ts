"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { grantEnrollment } from "@/lib/enroll";
import { getVideoDetails, streamConfigured } from "@/lib/stream";
import { slugify } from "@/lib/site";
import { parseAttachments } from "@/lib/embeds";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const orNull = (v: string) => (v === "" ? null : v);

function fail(path: string, message: string): never {
  redirect(`${path}${path.includes("?") ? "&" : "?"}error=${encodeURIComponent(message)}`);
}

// ---------------- posts ----------------
export async function savePost(formData: FormData) {
  const profile = await requireAdmin();
  const supabase = await createClient();
  const id = str(formData, "id");
  const title = str(formData, "title");
  const slug = slugify(str(formData, "slug") || title);
  const intent = str(formData, "intent"); // save | publish | unpublish
  const back = id ? `/admin/posts/${id}` : "/admin/posts/new";
  if (!title || !slug) fail(back, "Title is required.");

  const row: Record<string, unknown> = {
    title,
    slug,
    excerpt: orNull(str(formData, "excerpt")),
    content: String(formData.get("content") ?? ""),
    cover_image_url: orNull(str(formData, "cover_image_url")),
    video_uid: orNull(str(formData, "video_uid")),
    tags: str(formData, "tags").split(",").map((t) => t.trim()).filter(Boolean),
    attachments: parseAttachments(formData.get("attachments"), `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/files/`),
  };
  if (intent === "publish") {
    row.status = "published";
    row.published_at = orNull(str(formData, "published_at")) ?? new Date().toISOString();
  } else if (intent === "unpublish") {
    row.status = "draft";
  }

  const res = id
    ? await supabase.from("posts").update(row).eq("id", id).select("id").single()
    : await supabase.from("posts").insert({ ...row, author_id: profile.id }).select("id").single();
  if (res.error) fail(back, res.error.code === "23505" ? "That URL slug is already used." : res.error.message);

  revalidatePath("/", "layout");
  redirect(`/admin/posts/${res.data.id}?saved=1`);
}

export async function deletePost(formData: FormData) {
  await requireAdmin();
  const supabase = await createClient();
  await supabase.from("posts").delete().eq("id", str(formData, "id"));
  revalidatePath("/", "layout");
  redirect("/admin/posts");
}

// ---------------- courses ----------------
export async function saveCourse(formData: FormData) {
  await requireAdmin();
  const supabase = await createClient();
  const id = str(formData, "id");
  const title = str(formData, "title");
  const slug = slugify(str(formData, "slug") || title);
  const back = id ? `/admin/courses/${id}` : "/admin/courses/new";
  if (!title || !slug) fail(back, "Title is required.");

  const price = Number(str(formData, "price") || "0");
  if (!Number.isFinite(price) || price < 0) fail(back, "Price must be 0 or more.");
  const price_cents = Math.round(price * 100);
  if (price_cents > 0 && price_cents < 50) fail(back, "Paid courses must cost at least $0.50.");

  const intent = str(formData, "intent");
  const downloads = parseAttachments(formData.get("course_downloads"))
    .map(({ name, path, size, type }) => ({ name, path, size, type }));
  const publishWithDownloads = intent === "publish" && downloads.length > 0;
  const row: Record<string, unknown> = {
    title,
    slug,
    subtitle: orNull(str(formData, "subtitle")),
    description: String(formData.get("description") ?? ""),
    cover_image_url: orNull(str(formData, "cover_image_url")),
    trailer_video_uid: orNull(str(formData, "trailer_video_uid")),
    price_cents,
    currency: "usd",
  };
  if (intent === "publish" && !publishWithDownloads) row.status = "published";
  if (intent === "unpublish") row.status = "draft";

  const res = id
    ? await supabase.from("courses").update(row).eq("id", id).select("id").single()
    : await supabase.from("courses").insert(row).select("id").single();
  if (res.error) fail(back, res.error.code === "23505" ? "That URL slug is already used." : res.error.message);

  const courseId = res.data.id;
  const editPath = `/admin/courses/${courseId}`;
  if (formData.has("course_downloads") && (id || downloads.length)) {
    const { error } = await supabase.from("course_downloads").upsert({ course_id: courseId, attachments: downloads });
    if (error) fail(editPath, "The course details were saved. Add the files again and retry saving.");
  }
  if (publishWithDownloads) {
    const { error } = await supabase.from("courses").update({ status: "published" }).eq("id", courseId);
    if (error) fail(editPath, "The files were saved. Retry publishing the course.");
  }

  revalidatePath("/", "layout");
  redirect(`${editPath}?saved=1`);
}

export async function deleteCourse(formData: FormData) {
  await requireAdmin();
  const supabase = await createClient();
  const id = str(formData, "id");
  const { count } = await supabase.from("enrollments").select("id", { count: "exact", head: true }).eq("course_id", id);
  if (count) fail(`/admin/courses/${id}`, `This course has ${count} student(s). Unpublish it instead of deleting.`);
  await supabase.from("courses").delete().eq("id", id);
  revalidatePath("/", "layout");
  redirect("/admin/courses");
}

// ---------------- lessons ----------------
async function durationFor(uid: string | null) {
  if (!uid || !streamConfigured()) return null;
  const v = await getVideoDetails(uid);
  return v?.duration && v.duration > 0 ? Math.round(v.duration) : null;
}

export async function saveLesson(formData: FormData) {
  await requireAdmin();
  const supabase = await createClient();
  const id = str(formData, "id");
  const courseId = str(formData, "course_id");
  const title = str(formData, "title");
  const back = id ? `/admin/courses/${courseId}/lessons/${id}` : `/admin/courses/${courseId}`;
  if (!title) fail(back, "Lesson title is required.");

  const video_uid = orNull(str(formData, "video_uid"));
  const row: Record<string, unknown> = {
    course_id: courseId,
    title,
    description: String(formData.get("description") ?? ""),
    video_uid,
    is_preview: formData.get("is_preview") === "on",
    attachments: parseAttachments(formData.get("attachments")).map(({ name, path, size, type }) => ({ name, path, size, type })),
    duration_seconds: await durationFor(video_uid),
  };

  if (id) {
    const { error } = await supabase.from("lessons").update(row).eq("id", id);
    if (error) fail(back, error.message);
  } else {
    const { data: last } = await supabase.from("lessons").select("position").eq("course_id", courseId).order("position", { ascending: false }).limit(1).maybeSingle();
    const { error } = await supabase.from("lessons").insert({ ...row, position: (last?.position ?? -1) + 1 });
    if (error) fail(back, error.message);
  }
  revalidatePath("/", "layout");
  redirect(`/admin/courses/${courseId}?saved=1#lessons`);
}

export async function moveLesson(formData: FormData) {
  await requireAdmin();
  const supabase = await createClient();
  const courseId = str(formData, "course_id");
  const id = str(formData, "id");
  const dir = str(formData, "dir") === "up" ? -1 : 1;
  const { data: lessons } = await supabase.from("lessons").select("id, position").eq("course_id", courseId).order("position");
  if (!lessons) return;
  const i = lessons.findIndex((l) => l.id === id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= lessons.length) return;
  [lessons[i], lessons[j]] = [lessons[j], lessons[i]];
  await Promise.all(lessons.map((l, idx) => supabase.from("lessons").update({ position: idx }).eq("id", l.id)));
  revalidatePath(`/admin/courses/${courseId}`);
  revalidatePath("/", "layout");
}

export async function deleteLesson(formData: FormData) {
  await requireAdmin();
  const supabase = await createClient();
  const courseId = str(formData, "course_id");
  await supabase.from("lessons").delete().eq("id", str(formData, "id"));
  revalidatePath("/", "layout");
  redirect(`/admin/courses/${courseId}#lessons`);
}

// ---------------- students ----------------
export async function grantAccess(formData: FormData) {
  await requireAdmin();
  const email = str(formData, "email").toLowerCase();
  const courseId = str(formData, "course_id");
  const admin = createAdminClient();
  const { data: profile } = await admin.from("profiles").select("id").ilike("email", email).maybeSingle();
  if (!profile) fail("/admin/students", `No account found for ${email}. Ask them to create one first.`);
  await grantEnrollment(profile.id, courseId, "admin");
  revalidatePath("/admin/students");
  redirect(`/admin/students?granted=${encodeURIComponent(email)}`);
}

export async function revokeAccess(formData: FormData) {
  await requireAdmin();
  const supabase = await createClient();
  await supabase.from("enrollments").delete().eq("id", str(formData, "id"));
  revalidatePath("/admin/students");
}
