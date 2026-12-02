import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { CourseForm } from "@/components/admin/course-form";
import { Flash } from "@/components/admin/flash";
import { LessonFields } from "@/components/admin/lesson-fields";
import { ConfirmSubmit } from "@/components/admin/submit";
import { deleteCourse, moveLesson, saveLesson } from "@/app/admin/actions";
import { formatDuration } from "@/lib/site";
import { parseAttachments } from "@/lib/embeds";
import type { Course, Lesson } from "@/lib/types";

export default async function EditCourse({ params, searchParams }: PageProps<"/admin/courses/[id]">) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: course } = await supabase.from("courses").select("*").eq("id", id).maybeSingle();
  if (!course) notFound();
  const [{ data: lessons }, { data: downloads, error: downloadsError }] = await Promise.all([
    supabase.from("lessons").select("*").eq("course_id", id).order("position"),
    supabase.from("course_downloads").select("attachments").eq("course_id", id).maybeSingle(),
  ]);
  if (downloadsError) throw downloadsError;

  return (
    <div className="grid gap-12">
      <div>
        <h1 className="mb-6 text-3xl">Edit course</h1>
        <Flash sp={await searchParams} />
        <CourseForm course={course as Course} files={parseAttachments(downloads?.attachments)} />
      </div>

      <section id="lessons" className="scroll-mt-24">
        <h2 className="text-2xl">Lessons</h2>
        <ol className="card mt-4 divide-y divide-line">
          {(lessons as Lesson[] | null)?.map((l, i, arr) => (
            <li key={l.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
              <span className="w-6 text-sm text-muted">{i + 1}</span>
              <Link href={`/admin/courses/${id}/lessons/${l.id}`} className="flex-1 hover:text-blue">{l.title}</Link>
              {l.is_preview && <span className="rounded bg-[#1b2a4a] px-1.5 py-0.5 text-xs text-blue">Preview</span>}
              <span className="text-xs text-muted">{l.video_uid ? `🎬 ${formatDuration(l.duration_seconds) || "video"}` : "no video"}</span>
              <form action={moveLesson} className="flex gap-1">
                <input type="hidden" name="course_id" value={id} />
                <input type="hidden" name="id" value={l.id} />
                <button name="dir" value="up" disabled={i === 0} className="rounded border border-line px-2 text-sm disabled:opacity-30" aria-label="Move up">↑</button>
                <button name="dir" value="down" disabled={i === arr.length - 1} className="rounded border border-line px-2 text-sm disabled:opacity-30" aria-label="Move down">↓</button>
              </form>
            </li>
          ))}
          {!lessons?.length && <li className="px-5 py-6 text-sm text-muted">No lessons yet — add the first one below.</li>}
        </ol>

        <details className="card mt-6 p-5" open={!lessons?.length}>
          <summary className="cursor-pointer font-semibold">+ Add a lesson</summary>
          <form action={saveLesson} className="mt-5 grid gap-5">
            <LessonFields courseId={id} />
          </form>
        </details>
      </section>

      <form action={deleteCourse} className="border-t border-line pt-6">
        <input type="hidden" name="id" value={id} />
        <ConfirmSubmit message="Delete this course and all its lessons?">Delete course</ConfirmSubmit>
      </form>
    </div>
  );
}
