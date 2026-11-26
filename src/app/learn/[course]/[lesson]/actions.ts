"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export async function toggleComplete(formData: FormData) {
  const lessonId = String(formData.get("lesson_id"));
  const path = String(formData.get("path"));
  const complete = formData.get("complete") === "1";
  const user = await requireUser();
  const supabase = await createClient();
  // RLS ensures the user is enrolled in the lesson's course.
  if (complete) {
    await supabase.from("lesson_progress").upsert({ user_id: user.id, lesson_id: lessonId });
  } else {
    await supabase.from("lesson_progress").delete().eq("user_id", user.id).eq("lesson_id", lessonId);
  }
  if (path.startsWith("/learn/")) revalidatePath(path);
}
