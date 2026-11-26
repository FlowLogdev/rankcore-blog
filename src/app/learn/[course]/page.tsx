import { notFound, redirect } from "next/navigation";
import { isEnrolled, requireUser } from "@/lib/auth";
import { getCompleted, getCourseWithLessons } from "./data";

export default async function CourseStart({ params }: PageProps<"/learn/[course]">) {
  const { course: slug } = await params;
  const user = await requireUser(`/learn/${slug}`);
  const res = await getCourseWithLessons(slug);
  if (!res) notFound();
  if (!(await isEnrolled(user.id, res.course.id))) redirect(`/courses/${slug}`);
  if (!res.lessons.length) redirect(`/courses/${slug}`);
  const done = await getCompleted(user.id, res.lessons.map((l) => l.id));
  const next = res.lessons.find((l) => !done.has(l.id)) ?? res.lessons[0];
  redirect(`/learn/${slug}/${next.id}`);
}
