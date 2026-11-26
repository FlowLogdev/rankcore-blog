import type { Lesson } from "@/lib/types";
import { MarkdownEditor } from "./markdown-editor";
import { VideoUpload } from "./video-upload";
import { Submit } from "./submit";

export function LessonFields({ courseId, lesson }: { courseId: string; lesson?: Lesson }) {
  return (
    <>
      <input type="hidden" name="course_id" value={courseId} />
      <input type="hidden" name="id" value={lesson?.id ?? ""} />
      <label className="field">Lesson title<input className="input" name="title" defaultValue={lesson?.title} required /></label>
      <VideoUpload name="video_uid" defaultValue={lesson?.video_uid} label="Lesson video (private — only enrolled students)" />
      <MarkdownEditor name="description" label="Notes / resources (optional)" defaultValue={lesson?.description} rows={8} />
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="is_preview" defaultChecked={lesson?.is_preview} className="h-4 w-4 accent-[#8aa8ff]" />
        Free preview (anyone can watch this lesson)
      </label>
      <Submit>{lesson ? "Save lesson" : "Add lesson"}</Submit>
    </>
  );
}
