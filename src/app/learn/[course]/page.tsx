import { pythonCourse, pythonPortalHref } from "@/lib/python-course/product";
import { notFound, redirect } from "next/navigation";
import { isEnrolled, requireUser } from "@/lib/auth";
import { Downloads } from "@/components/downloads";
import { getCourseDownloads } from "@/lib/course-downloads";
import { getCompleted, getCourseWithLessons } from "./data";

export default async function CourseStart({ params }: PageProps<"/learn/[course]">) {
  const { course: slug } = await params;
  if (slug === pythonCourse.slug) redirect(pythonPortalHref());
  const user = await requireUser(`/learn/${slug}`);
  const res = await getCourseWithLessons(slug);
  if (!res) notFound();
  if (!(await isEnrolled(user.id, res.course.id))) redirect(`/courses/${slug}`);
  if (!res.lessons.length) {
    const files = await getCourseDownloads(res.course.id);
    if (!files.length) redirect(`/courses/${slug}`);
    return (
      <div className="shell py-8">
        <h1 className="text-3xl md:text-4xl">{res.course.title}</h1>
        <Downloads title="Course files" files={files} />
      </div>
    );
  }
  const done = await getCompleted(user.id, res.lessons.map((l) => l.id));
  const next = res.lessons.find((l) => !done.has(l.id)) ?? res.lessons[0];
  redirect(`/learn/${slug}/${next.id}`);
}
