import { CourseForm } from "@/components/admin/course-form";
import { Flash } from "@/components/admin/flash";

export default async function NewCourse({ searchParams }: PageProps<"/admin/courses/new">) {
  return (
    <div>
      <h1 className="mb-2 text-3xl">New course</h1>
      <p className="mb-6 text-sm text-muted">Save the course first, then add lessons and upload videos.</p>
      <Flash sp={await searchParams} />
      <CourseForm />
    </div>
  );
}
