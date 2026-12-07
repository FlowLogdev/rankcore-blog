import Link from "next/link";
import { Downloads } from "@/components/downloads";
import { getCourseDownloads } from "@/lib/course-downloads";
import { getPythonCourseAccess } from "@/lib/python-course/access";
import { AccessPanel } from "../access-panel";

export const metadata = { title: "Python course downloads", robots: { index: false } };

export default async function PythonCourseDownloads() {
  const { course, profile, enrolled } = await getPythonCourseAccess();
  if (!course || !enrolled) return <AccessPanel signedIn={Boolean(profile)} next="/python-course/downloads" />;
  const files = await getCourseDownloads(course.id);
  return (
    <div className="shell py-10">
      <Link href="/python-course" className="text-cyan-200 hover:underline">Back to syllabus</Link>
      <h1 className="mt-4 text-4xl">Download course files</h1>
      {files.length
        ? <Downloads title="Course book and labs" files={files} />
        : <p className="mt-4 text-slate-300">Course files are being prepared.</p>}
    </div>
  );
}
