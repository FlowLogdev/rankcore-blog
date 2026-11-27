import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { Course, Lesson } from "@/lib/types";

export async function getCourseWithLessons(slug: string) {
  const supabase = await createClient();
  const { data: course } = await supabase.from("courses").select("*").eq("slug", slug).maybeSingle();
  if (!course) return null;
  const { data: lessons } = await supabase
    .from("lessons")
    .select("id, course_id, title, description, video_uid, duration_seconds, position, is_preview, attachments")
    .eq("course_id", course.id)
    .order("position");
  return { course: course as Course, lessons: (lessons ?? []) as Lesson[] };
}

export async function getCompleted(userId: string, lessonIds: string[]) {
  if (!lessonIds.length) return new Set<string>();
  const supabase = await createClient();
  const { data } = await supabase
    .from("lesson_progress")
    .select("lesson_id")
    .eq("user_id", userId)
    .in("lesson_id", lessonIds);
  return new Set((data ?? []).map((r) => r.lesson_id as string));
}
