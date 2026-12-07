import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { headers } from "next/headers";
import { getCompleted } from "@/app/learn/[course]/data";
import { getPythonCourseAccess, getPythonLessonRows } from "@/lib/python-course/access";
import { pythonCourse, pythonCourseGroups, pythonCourseSalesPath, pythonSyllabus } from "@/lib/python-course/product";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: pythonCourse.title,
  description: "Build Python skills with 24 hands-on labs and three portfolio projects from RankCore.",
  alternates: { canonical: pythonCourse.origin },
};

export default async function PythonCoursePage() {
  const [access, requestHeaders] = await Promise.all([getPythonCourseAccess(), headers()]);
  const salesHref = (requestHeaders.get("host") === "python.rankcore.ai" ? SITE_URL : "") + pythonCourseSalesPath;
  const rows = access.allowed && access.course ? await getPythonLessonRows(access.course.id) : new Map();
  const completed = access.enrolled && access.profile
    ? await getCompleted(access.profile.id, Array.from(rows.values(), (row) => row.id))
    : new Set<string>();
  const next = pythonSyllabus.find(({ number }) => !completed.has(rows.get(number)?.id ?? "")) ?? pythonSyllabus[0];

  return (
    <div className="shell py-10 sm:py-16">
      <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_19rem]">
        <div>
          <p className="text-sm font-semibold uppercase tracking-widest text-cyan-300">RankCore Academy</p>
          <h1 className="mt-5 max-w-3xl text-5xl leading-tight sm:text-6xl">{pythonCourse.title}</h1>
          <p className="mt-5 max-w-xl text-lg text-slate-300">
            Start with your first program. Build a terminal game, an operations report tool, and an incident tracker you can demo and explain.
          </p>
          <p className="mt-5 font-mono text-sm text-amber-200">24 lessons · 24 labs · 3 portfolio projects</p>
          <div className="mt-7 flex flex-wrap gap-3">
            {access.allowed ? (
              <Link className="btn" href={`${pythonCourse.path}/lesson/${next.slug}`}>Continue lesson</Link>
            ) : (
              <Link className="btn" href={`${pythonCourse.path}/sample`}>Try the sample lab</Link>
            )}
            <Link className="btn btn-ghost" href={salesHref}>{access.available ? "Buy the course" : "Course details"}</Link>
            {!access.profile && <Link className="btn btn-ghost" href="/login?next=/python-course">Sign in</Link>}
          </div>
          {access.enrolled && <p className="mt-4 text-sm text-cyan-200">{completed.size} of {pythonSyllabus.length} course items complete</p>}
        </div>
        <Image src={pythonCourse.cover} alt="Python from First Line to Portfolio book cover"
          width={480} height={650} className="w-52 rounded-lg border border-cyan-900/60 shadow-xl sm:w-64 lg:justify-self-end" priority />
      </div>
      <section id="syllabus" className="mt-16 scroll-mt-24">
        <h2 className="mb-6 text-3xl">Syllabus</h2>
        <div className="grid gap-4 md:grid-cols-2">
          {pythonCourseGroups.map((group) => (
            <section key={group} className="card p-5 sm:p-6">
              <h3 className="text-xl text-cyan-200">{group}</h3>
              <ol className="mt-3 divide-y divide-slate-800">
                {pythonSyllabus.filter((item) => item.group === group).map((item) => (
                  <li key={item.slug} className="flex items-baseline gap-3 py-2.5 text-sm">
                    <span className="w-6 shrink-0 font-mono text-amber-200">{completed.has(rows.get(item.number)?.id ?? "") ? "✓" : item.number}</span>
                    <Link aria-label={access.allowed ? undefined : `${item.title} · enrollment required`}
                      className="hover:underline" href={`${pythonCourse.path}/lesson/${item.slug}`}>{item.title}</Link>
                    <span className="ml-auto shrink-0 text-xs text-slate-400">{item.browser ? "Browser" : "Local"}</span>
                  </li>
                ))}
              </ol>
            </section>
          ))}
        </div>
      </section>
    </div>
  );
}
