import "server-only";
import { cache } from "react";
import { getProfile, isEnrolled } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { pythonCourse } from "./product";

export const getPythonCourseAccess = cache(async () => {
  const [supabase, profile] = await Promise.all([createClient(), getProfile()]);
  const readCourse = (client: typeof supabase) => client.from("courses")
    .select("id, status, price_cents").eq("slug", pythonCourse.slug).maybeSingle();
  const result = await readCourse(supabase);
  if (result.error) throw result.error;

  // A withdrawn public offer can still have existing buyers.
  const recovery = !result.data && profile && process.env.SUPABASE_SECRET_KEY
    ? await readCourse(createAdminClient())
    : null;
  if (recovery?.error) throw recovery.error;
  const course = result.data ?? recovery?.data ?? null;
  const enrolled = Boolean(course && profile && await isEnrolled(profile.id, course.id));
  const available = course?.status === "published" && course.price_cents > 0;
  return { course, profile, enrolled, available, allowed: Boolean(profile?.is_admin || enrolled) };
});

export async function getPythonLessonRows(courseId: string) {
  const access = await getPythonCourseAccess();
  if (!access.allowed || access.course?.id !== courseId) throw new Error("Course access required.");
  const client = process.env.SUPABASE_SECRET_KEY ? createAdminClient() : await createClient();
  const { data, error } = await client.from("lessons")
    .select("id, position, video_uid").eq("course_id", courseId);
  if (error) throw error;
  return new Map(data.map((row) => [row.position, row]));
}
