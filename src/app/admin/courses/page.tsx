import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { StatusPill } from "@/components/admin/flash";
import { formatPrice } from "@/lib/site";

export default async function AdminCourses() {
  const supabase = await createClient();
  const { data: courses } = await supabase
    .from("courses")
    .select("id, title, status, price_cents, currency, lessons(count), enrollments(count)")
    .order("created_at", { ascending: false });
  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-3xl">Courses</h1>
        <Link href="/admin/courses/new" className="btn">New course</Link>
      </div>
      <Link href="/admin/linux-lab" className="btn btn-ghost mb-5">Upload Linux handbook PDF</Link>
      <div className="card divide-y divide-line">
        {courses?.map((c) => (
          <Link key={c.id} href={`/admin/courses/${c.id}`} className="flex flex-wrap items-center gap-3 px-5 py-4 hover:bg-[#151d2b]">
            <span className="flex-1 font-medium">{c.title}</span>
            <StatusPill status={c.status} />
            <span className="text-sm text-muted">{(c.lessons as unknown as { count: number }[])[0]?.count ?? 0} lessons</span>
            <span className="text-sm text-muted">{(c.enrollments as unknown as { count: number }[])[0]?.count ?? 0} students</span>
            <span className="text-sm">{formatPrice(c.price_cents, c.currency)}</span>
          </Link>
        ))}
        {!courses?.length && <p className="px-5 py-8 text-center text-muted">No courses yet. Create your first one!</p>}
      </div>
    </div>
  );
}
