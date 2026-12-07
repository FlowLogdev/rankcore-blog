import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { getPythonCourseAccess } from "./access";
import { pythonCourse } from "./product";

type LessonMaterial = { body: string; example: string; exercise: string; expected: string };
type ProjectMaterial = { body: string; command: string };
type Materials = {
  lessons: Partial<Record<string, LessonMaterial>>;
  projects: Partial<Record<string, ProjectMaterial>>;
};

export async function getPythonMaterials(): Promise<Materials | null> {
  if (!(await getPythonCourseAccess()).allowed) return null;
  const { data, error } = await createAdminClient().storage
    .from("course-files").download(`${pythonCourse.slug}/materials.json`);
  if (error || !data) {
    console.error("Python course materials are unavailable", error?.message);
    return null;
  }
  return JSON.parse(await data.text()) as Materials;
}
