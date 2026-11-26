import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Flash } from "@/components/admin/flash";
import { LessonFields } from "@/components/admin/lesson-fields";
import { ConfirmSubmit } from "@/components/admin/submit";
import { deleteLesson, saveLesson } from "@/app/admin/actions";
import { getVideoDetails, streamConfigured } from "@/lib/stream";
import type { Lesson } from "@/lib/types";

export default async function EditLesson({ params, searchParams }: PageProps<"/admin/courses/[id]/lessons/[lessonId]">) {
  const { id, lessonId } = await params;
  const supabase = await createClient();
  const { data } = await supabase.from("lessons").select("*").eq("id", lessonId).eq("course_id", id).maybeSingle();
  if (!data) notFound();
  const lesson = data as Lesson;
  const video = lesson.video_uid && streamConfigured() ? await getVideoDetails(lesson.video_uid) : null;

  return (
    <div className="max-w-3xl">
      <Link href={`/admin/courses/${id}#lessons`} className="text-sm text-blue hover:underline">← Back to course</Link>
      <h1 className="mb-6 mt-3 text-3xl">Edit lesson</h1>
      <Flash sp={await searchParams} />
      {video && (
        <p className="mb-5 text-sm text-muted">
          Video status: {video.readyToStream ? "✅ ready to stream" : `⏳ ${video.status?.state ?? "processing"} ${video.status?.pctComplete ? `(${Math.round(Number(video.status.pctComplete))}%)` : ""}`}
        </p>
      )}
      <form action={saveLesson} className="grid gap-5">
        <LessonFields courseId={id} lesson={lesson} />
      </form>
      <form action={deleteLesson} className="mt-10 border-t border-line pt-6">
        <input type="hidden" name="id" value={lessonId} />
        <input type="hidden" name="course_id" value={id} />
        <ConfirmSubmit message="Delete this lesson?">Delete lesson</ConfirmSubmit>
      </form>
    </div>
  );
}
