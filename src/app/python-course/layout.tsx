import Link from "next/link";
import { headers } from "next/headers";
import { SITE_URL } from "@/lib/site";
import { pythonCourse } from "@/lib/python-course/product";

export default async function PythonCourseLayout({ children }: { children: React.ReactNode }) {
  const host = (await headers()).get("host");
  const academy = host === "python.rankcore.ai" ? SITE_URL : "";
  return (
    <div className="bg-[#091323]">
      <nav aria-label="Python course" className="border-b border-cyan-900/60">
        <div className="shell flex flex-wrap items-center justify-between gap-3 py-4 text-sm">
          <Link href={pythonCourse.path} className="font-bold text-cyan-200">RankCore Python</Link>
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            <Link href={`${pythonCourse.path}#syllabus`} className="hover:text-cyan-200">Syllabus</Link>
            <Link href={`${pythonCourse.path}/sample`} className="hover:text-cyan-200">Sample lab</Link>
            <Link href={`${pythonCourse.path}/downloads`} className="hover:text-cyan-200">Downloads</Link>
            <Link href={`${academy}/courses`} className="hover:text-cyan-200">Academy</Link>
          </div>
        </div>
      </nav>
      {children}
    </div>
  );
}
