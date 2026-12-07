import "server-only";
import { createClient } from "@/lib/supabase/server";
import { getPythonCourseAccess } from "./access";

type LessonMaterial = { body: string; example: string; exercise: string; expected: string };
type ProjectMaterial = { body: string };
type Materials = {
  lessons: Partial<Record<string, LessonMaterial>>;
  projects: Partial<Record<string, ProjectMaterial>>;
};

export async function getPythonMaterials(): Promise<Materials | null> {
  const { allowed, course } = await getPythonCourseAccess();
  if (!allowed || !course) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.from("python_course_materials")
    .select("content").eq("course_id", course.id).maybeSingle();
  if (error) {
    console.error("Python course materials are unavailable", error.message);
    return null;
  }
  return (data?.content as Materials | undefined) ?? null;
}
