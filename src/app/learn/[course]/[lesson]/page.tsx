import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getUser, isEnrolled } from "@/lib/auth";
import { Markdown } from "@/components/markdown";
import { StreamPlayer } from "@/components/stream-player";
import { formatDuration } from "@/lib/site";
import { getCompleted, getCourseWithLessons } from "../data";
import { toggleComplete } from "./actions";
import { Downloads } from "@/components/downloads";
import { getCourseDownloads } from "@/lib/course-downloads";
import { parseAttachments } from "@/lib/embeds";
import { createAdminClient } from "@/lib/supabase/admin";

export const metadata: Metadata = { robots: { index: false } };

export default async function LessonPage({ params }: PageProps<"/learn/[course]/[lesson]">) {
  const { course: slug, lesson: lessonId } = await params;
  const res = await getCourseWithLessons(slug);
  if (!res) notFound();
  const { course, lessons } = res;
  const index = lessons.findIndex((l) => l.id === lessonId);
  if (index === -1) notFound();
  const lesson = lessons[index];

  const user = await getUser();
  const enrolled = user ? await isEnrolled(user.id, course.id) : false;

  // Access gate: enrolled students, or anyone for free-preview lessons.
  if (!enrolled && !lesson.is_preview) {
    redirect(user ? `/courses/${slug}` : `/login?next=${encodeURIComponent(`/learn/${slug}/${lessonId}`)}`);
  }

  const [done, courseFiles] = await Promise.all([
    user && enrolled ? getCompleted(user.id, lessons.map((l) => l.id)) : new Set<string>(),
    enrolled ? getCourseDownloads(course.id) : [],
  ]);
  const prev = lessons[index - 1];
  const next = lessons[index + 1];
  const path = `/learn/${slug}/${lessonId}`;
  const isDone = done.has(lesson.id);

  // Private resources: short-lived signed links, generated only after the access gate above.
  const resources = parseAttachments(lesson.attachments);
  const signed = resources.length
    ? await createAdminClient().storage.from("course-files").createSignedUrls(resources.map((r) => r.path), 3600)
    : { data: [] };
  const files = resources.flatMap((r, i) => {
    const url = signed.data?.[i]?.signedUrl;
    return url ? [{ ...r, href: `${url}&download=${encodeURIComponent(r.name)}` }] : [];
  });
  const pct = lessons.length ? Math.round((done.size / lessons.length) * 100) : 0;

  return (
    <div className="shell grid gap-8 py-8 lg:grid-cols-[1fr_320px]">
      <div className="min-w-0">
        <Link href={`/courses/${slug}`} className="text-sm text-blue hover:underline">← {course.title}</Link>
        <h1 className="mt-3 text-3xl md:text-4xl">{lesson.title}</h1>
        <div className="mt-6">
          {lesson.video_uid ? (
            <StreamPlayer videoUid={lesson.video_uid} title={lesson.title} />
          ) : (
            <div className="grid aspect-video place-items-center rounded-xl border border-line bg-panel text-sm text-muted">No video for this lesson.</div>
          )}
        </div>
        <Downloads title="Course files" files={courseFiles} />
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          {enrolled ? (
            <form action={toggleComplete}>
              <input type="hidden" name="lesson_id" value={lesson.id} />
              <input type="hidden" name="path" value={path} />
              <input type="hidden" name="complete" value={isDone ? "0" : "1"} />
              <button className={isDone ? "btn btn-ghost" : "btn"}>{isDone ? "✓ Completed" : "Mark as complete"}</button>
            </form>
          ) : (
            <Link href={`/courses/${slug}`} className="btn">Unlock the full course</Link>
          )}
          <div className="flex gap-2">
            {prev && (enrolled || prev.is_preview) && <Link href={`/learn/${slug}/${prev.id}`} className="btn btn-ghost">← Previous</Link>}
            {next && (enrolled || next.is_preview) && <Link href={`/learn/${slug}/${next.id}`} className="btn btn-ghost">Next →</Link>}
          </div>
        </div>
        {lesson.description && <div className="mt-10"><Markdown>{lesson.description}</Markdown></div>}
        <Downloads title="Lesson resources" files={files} />
      </div>

      <aside className="lg:sticky lg:top-24 lg:self-start">
        <div className="card overflow-hidden">
          <div className="border-b border-line p-4">
            <p className="font-semibold">{course.title}</p>
            {enrolled && (
              <>
                <div className="mt-3 h-1.5 overflow-hidden rounded bg-[#1b2333]" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Course progress">
                  <div className="h-full bg-blue" style={{ width: `${pct}%` }} />
                </div>
                <p className="mt-1.5 text-xs text-muted">{pct}% complete</p>
              </>
            )}
          </div>
          <ol className="max-h-[60vh] overflow-y-auto">
            {lessons.map((l, i) => {
              const open = enrolled || l.is_preview;
              const active = l.id === lesson.id;
              return (
                <li key={l.id}>
                  {open ? (
                    <Link
                      href={`/learn/${slug}/${l.id}`}
                      aria-current={active ? "page" : undefined}
                      className={`flex items-center gap-3 px-4 py-3 text-sm hover:bg-[#151d2b] ${active ? "bg-[#16213a] text-ink" : "text-[#c3ccdf]"}`}
                    >
                      <span className={`grid h-5 w-5 flex-none place-items-center rounded-full border text-[10px] ${done.has(l.id) ? "border-blue bg-blue text-bg" : "border-line"}`}>
                        {done.has(l.id) ? "✓" : i + 1}
                      </span>
                      <span className="flex-1">{l.title}</span>
                      <span className="text-xs text-muted">{formatDuration(l.duration_seconds)}</span>
                    </Link>
                  ) : (
                    <span className="flex items-center gap-3 px-4 py-3 text-sm text-muted">
                      <span className="grid h-5 w-5 flex-none place-items-center text-[10px]">🔒</span>
                      <span className="flex-1">{l.title}</span>
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
        </div>
      </aside>
    </div>
  );
}
