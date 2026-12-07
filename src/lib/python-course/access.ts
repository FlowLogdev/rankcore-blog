import "server-only";
import { cache } from "react";
import { getProfile, isEnrolled } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { pythonCourse } from "./product";

export const getPythonCourseAccess = cache(async () => {
  const profile = await getProfile();
  const { data: course, error } = await createAdminClient().from("courses")
    .select("id, status, price_cents").eq("slug", pythonCourse.slug).maybeSingle();
  if (error) throw error;
  const enrolled = Boolean(course && profile && await isEnrolled(profile.id, course.id));
  const available = course?.status === "published" && course.price_cents > 0;
  return { course, profile, enrolled, available, allowed: Boolean(profile?.is_admin || enrolled) };
});

export async function getPythonLessonRows(courseId: string) {
  const access = await getPythonCourseAccess();
  if (!access.allowed || access.course?.id !== courseId) throw new Error("Course access required.");
  const { data, error } = await createAdminClient().from("lessons")
    .select("id, position, video_uid").eq("course_id", courseId);
  if (error) throw error;
  return new Map(data.map((row) => [row.position, row]));
}
