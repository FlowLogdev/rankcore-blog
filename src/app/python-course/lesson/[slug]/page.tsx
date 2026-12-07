import Link from "next/link";
import { notFound } from "next/navigation";
import { getCompleted } from "@/app/learn/[course]/data";
import { PythonWorkbench } from "@/app/python-simulator/workbench";
import { Markdown } from "@/components/markdown";
import { StreamPlayer } from "@/components/stream-player";
import { getPythonCourseAccess, getPythonLessonRows } from "@/lib/python-course/access";
import { getPythonMaterials } from "@/lib/python-course/materials";
import { pythonSyllabus } from "@/lib/python-course/product";
import { AccessPanel } from "../../access-panel";
import { setPythonCourseProgress } from "./actions";

export const metadata = { title: "Python course lesson", robots: { index: false } };

export default async function PythonCourseLesson({ params }: PageProps<"/python-course/lesson/[slug]">) {
  const { slug } = await params;
  const index = pythonSyllabus.findIndex((entry) => entry.slug === slug);
  if (index < 0) notFound();
  const item = pythonSyllabus[index];
  const { profile, course, allowed, enrolled } = await getPythonCourseAccess();
  if (!allowed) return <AccessPanel signedIn={Boolean(profile)} next={`/python-course/lesson/${slug}`} />;

  const [materials, rows] = await Promise.all([
    getPythonMaterials(),
    course ? getPythonLessonRows(course.id) : null,
  ]);
  if (!materials) return <div className="shell py-12"><h1 className="text-3xl">{item.title}</h1><p className="mt-4">Course materials are being prepared. Please check back later.</p></div>;
  const lesson = materials.lessons[slug];
  const project = materials.projects[slug];
  if (!lesson && !project) notFound();
  const row = rows?.get(item.number);
  const complete = Boolean(row && profile && enrolled && (await getCompleted(profile.id, [row.id])).has(row.id));
  const previous = pythonSyllabus[index - 1];
  const next = pythonSyllabus[index + 1];

  return (
    <article className="shell py-10">
      <Link href="/python-course#syllabus" className="text-sm text-cyan-200 hover:underline">Back to syllabus</Link>
      <p className="mt-5 text-sm font-mono text-amber-200">{item.group} · {project ? `Project ${index - 23}` : `Lesson ${item.number}`}</p>
      <h1 className="mt-3 text-4xl">{item.title}</h1>
      {row?.video_uid && <div className="mt-6 max-w-3xl"><StreamPlayer videoUid={row.video_uid} title={item.title} /></div>}
      <div className="mt-6 max-w-3xl"><Markdown>{lesson?.body ?? project!.body}</Markdown></div>
      {lesson && item.browser && (
        <PythonWorkbench key={slug} standaloneKey={slug} initialDay={0} paidUntil={null}
          lessons={[{ title: "Run the example", task: "Predict the output, then run the example. Use the same editor for the practice lab below.", starter: lesson.example, expected: lesson.expected }]} />
      )}
      {lesson && !item.browser && (
        <div className="card mt-7 max-w-3xl p-5">
          <h2 className="text-xl">Run the lab locally</h2>
          <p className="mt-2 text-slate-300">Extract the course ZIP, follow its README, and run the matching script or open its notebook.</p>
          <pre className="mt-4 overflow-x-auto rounded bg-bg p-3 text-sm"><code>{`python lessons/lesson_${String(item.number).padStart(2, "0")}.py`}</code></pre>
          <pre className="mt-4 overflow-x-auto rounded bg-bg p-3 text-sm"><code>{lesson.example}</code></pre>
          <h3 className="mt-4 text-base">Expected output</h3>
          <pre className="mt-2 overflow-x-auto rounded bg-bg p-3 text-sm"><code>{lesson.expected}</code></pre>
        </div>
      )}
      {lesson && <div className="mt-7 max-w-3xl"><Markdown>{lesson.exercise}</Markdown></div>}
      {(project || !item.browser) && <Link className="btn mt-6" href="/python-course/downloads">Download course files</Link>}
      <div className="mt-9 flex flex-wrap gap-3 border-t border-line pt-5">
        {previous && <Link className="btn btn-ghost" href={`/python-course/lesson/${previous.slug}`}>Previous lesson</Link>}
        {row && enrolled && (
          <form action={setPythonCourseProgress.bind(null, slug, !complete)}>
            <button className="btn btn-ghost">{complete ? "Mark incomplete" : "Mark complete"}</button>
          </form>
        )}
        {next && <Link className="btn" href={`/python-course/lesson/${next.slug}`}>Next lesson</Link>}
      </div>
    </article>
  );
}
