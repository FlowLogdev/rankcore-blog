"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getPythonCourseAccess, getPythonLessonRows } from "@/lib/python-course/access";
import { pythonSyllabus } from "@/lib/python-course/product";

export async function setPythonCourseProgress(slug: string, complete: boolean) {
  const item = pythonSyllabus.find((entry) => entry.slug === slug);
  const { profile, course, enrolled } = await getPythonCourseAccess();
  if (!item || !profile || !course || !enrolled) throw new Error("Course access required.");
  const row = (await getPythonLessonRows(course.id)).get(item.number);
  if (!row) throw new Error("This lesson is not available yet.");
  const supabase = await createClient();
  const { error } = complete
    ? await supabase.from("lesson_progress").upsert(
        { user_id: profile.id, lesson_id: row.id },
        { onConflict: "user_id,lesson_id", ignoreDuplicates: true },
      )
    : await supabase.from("lesson_progress").delete().eq("user_id", profile.id).eq("lesson_id", row.id);
  if (error) throw error;
  revalidatePath("/python-course");
  revalidatePath(`/python-course/lesson/${item.slug}`);
}
