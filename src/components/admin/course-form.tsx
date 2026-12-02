import Link from "next/link";
import type { Course } from "@/lib/types";
import { saveCourse } from "@/app/admin/actions";
import { ImageUpload } from "./image-upload";
import { RichEditor } from "./rich-editor";
import { VideoUpload } from "./video-upload";
import { AttachmentsField } from "./attachments-field";
import type { Attachment } from "@/lib/embeds";
import { Submit } from "./submit";

export function CourseForm({ course, files }: { course?: Course; files?: Attachment[] }) {
  const published = course?.status === "published";
  return (
    <form action={saveCourse} className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <input type="hidden" name="id" value={course?.id ?? ""} />
      <div className="grid gap-5">
        <label className="field">Course title<input className="input text-lg" name="title" defaultValue={course?.title} required /></label>
        <label className="field">Subtitle (one-line promise)<input className="input" name="subtitle" defaultValue={course?.subtitle ?? ""} /></label>
        <RichEditor name="description" label="Sales page description (what they'll learn, who it's for…)" defaultValue={course?.description} rows={14} bucket="media" />
      </div>
      <div className="grid content-start gap-5">
        <div className="card grid gap-3 p-4">
          <p className="text-sm">Status: <strong>{published ? "Published (on sale)" : "Draft"}</strong></p>
          <Submit className="btn btn-ghost">Save</Submit>
          {published ? (
            <button name="intent" value="unpublish" className="btn btn-ghost text-sm">Unpublish</button>
          ) : (
            <button name="intent" value="publish" className="btn">Publish course</button>
          )}
          {course && <Link href={`/courses/${course.slug}`} target="_blank" className="text-center text-sm text-blue hover:underline">View sales page ↗</Link>}
        </div>
        <label className="field">Price (USD, 0 = free)
          <input className="input" name="price" type="number" min="0" step="0.01" defaultValue={course ? (course.price_cents / 100).toFixed(2) : "49.00"} />
        </label>
        <label className="field">URL slug<input className="input" name="slug" defaultValue={course?.slug} placeholder="auto from title" pattern="[a-z0-9-]*" /></label>
        <ImageUpload name="cover_image_url" defaultValue={course?.cover_image_url} />
        <VideoUpload name="trailer_video_uid" defaultValue={course?.trailer_video_uid} label="Trailer video (public, optional)" />
        <AttachmentsField
          name="course_downloads"
          defaultValue={files}
          bucket="course-files"
          label="Course files (private)"
          hint="Add PDFs or other files for enrolled students. Wait for each upload to finish before saving."
        />
      </div>
    </form>
  );
}
