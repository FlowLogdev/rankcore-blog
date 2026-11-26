import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { CourseCard, Empty } from "@/components/cards";
import type { Course } from "@/lib/types";

export const metadata: Metadata = {
  title: "Courses",
  description: "Self-paced video courses on AI, SEO and growth from RankCore.AI.",
  alternates: { canonical: "/courses" },
};

export default async function CoursesPage() {
  const supabase = await createClient();
  const { data: courses } = await supabase
    .from("courses")
    .select("slug, title, subtitle, cover_image_url, price_cents, currency, lessons(count)")
    .eq("status", "published")
    .order("created_at", { ascending: false });

  return (
    <div className="shell py-14">
      <p className="eyebrow mb-3">Academy</p>
      <h1 className="text-4xl md:text-6xl">Courses</h1>
      <p className="mt-4 max-w-xl text-muted">Buy once, keep lifetime access. Watch on any device, at your own pace.</p>
      <div className="mt-10">
        {courses?.length ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {courses.map((c) => (
              <CourseCard key={c.slug} course={c as unknown as Course} lessons={(c.lessons as unknown as { count: number }[])?.[0]?.count} />
            ))}
          </div>
        ) : (
          <Empty>Courses are coming soon.</Empty>
        )}
      </div>
    </div>
  );
}
