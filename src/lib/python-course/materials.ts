import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { getPythonCourseAccess } from "./access";
import { pythonCourse } from "./product";

type LessonMaterial = { body: string; example: string; exercise: string; expected: string };
type ProjectMaterial = { body: string; command: string };
type Materials = {
  lessons: Partial<Record<string, LessonMaterial>>;
  projects: Partial<Record<string, ProjectMaterial>>;
};

export async function getPythonMaterials(): Promise<Materials | null> {
  const access = await getPythonCourseAccess();
  if (!access.allowed) return null;
  const client = process.env.SUPABASE_SECRET_KEY ? createAdminClient() : await createClient();
  const { data, error } = await client.storage
    .from("course-files").download(`${pythonCourse.slug}/materials.json`);
  if (error || !data) {
    console.error("Python course materials are unavailable", error?.message);
    return null;
  }
  return JSON.parse(await data.text()) as Materials;
}
