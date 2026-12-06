import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { grantAccess, revokeAccess } from "@/app/admin/actions";
import { Flash } from "@/components/admin/flash";
import { Submit } from "@/components/admin/submit";
import { formatDate, formatPrice } from "@/lib/site";

const PAGE_SIZE = 50;

export default async function Students({ searchParams }: PageProps<"/admin/students">) {
  const sp = await searchParams;
  const supabase = await createClient();
  const page = typeof sp.page === "string" && /^[1-9]\d{0,5}$/.test(sp.page) ? Number(sp.page) : 1;
  const start = (page - 1) * PAGE_SIZE;
  const [{ data: courses }, enrolledStudents, { data: enrollments, count, error }] = await Promise.all([
    supabase.from("courses").select("id, title").order("title"),
    supabase.from("profiles").select("id, enrollments!inner(id)", { count: "exact", head: true }),
    supabase
      .from("enrollments")
      .select("id, source, amount_cents, currency, created_at, profiles(email, full_name), courses(title)", { count: "exact" })
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .range(start, start + PAGE_SIZE - 1),
  ]);
  if (page > 1 && (error?.code === "PGRST103" || (count !== null && start >= count))) {
    redirect("/admin/students");
  }

  return (
    <div className="grid gap-10">
      <div>
        <h1 className="mb-6 text-3xl">Students &amp; sales</h1>
        <Flash sp={sp} />
        <dl className="mb-6 grid grid-cols-2 gap-3">
          <div className="card p-4">
            <dt className="text-sm text-muted">Enrolled students</dt>
            <dd className="mt-1 text-2xl font-bold">{enrolledStudents.count ?? "—"}</dd>
          </div>
          <div className="card p-4">
            <dt className="text-sm text-muted">Course enrollments</dt>
            <dd className="mt-1 text-2xl font-bold">{count ?? "—"}</dd>
          </div>
        </dl>
        {typeof sp.granted === "string" && <p className="mb-6 rounded-md border border-[#2e4a7a] bg-[#101a2e] px-4 py-3 text-sm">Access granted to {sp.granted}.</p>}
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-line text-muted">
            <tr><th className="px-4 py-3 font-medium">Student</th><th className="px-4 py-3 font-medium">Course</th><th className="px-4 py-3 font-medium">Paid</th><th className="px-4 py-3 font-medium">Date</th><th className="px-4 py-3" /></tr>
          </thead>
          <tbody className="divide-y divide-line">
            {enrollments?.map((e) => {
              const p = e.profiles as unknown as { email: string; full_name: string | null };
              return (
                <tr key={e.id}>
                  <td className="px-4 py-3">
                    {p?.full_name && <div>{p.full_name}</div>}
                    <div className="break-all text-muted">{p?.email}</div>
                  </td>
                  <td className="px-4 py-3">{(e.courses as unknown as { title: string })?.title}</td>
                  <td className="px-4 py-3">{e.source === "stripe" ? formatPrice(e.amount_cents, e.currency) : e.source}</td>
                  <td className="px-4 py-3 text-muted">{formatDate(e.created_at)}</td>
                  <td className="px-4 py-3 text-right">
                    <form action={revokeAccess}>
                      <input type="hidden" name="id" value={e.id} />
                      <button className="text-xs text-[#ffb4c0] hover:underline">Revoke</button>
                    </form>
                  </td>
                </tr>
              );
            })}
            {!enrollments?.length && <tr><td colSpan={5} className="px-4 py-8 text-center text-muted">{error ? "Could not load enrollments." : "No enrollments yet."}</td></tr>}
          </tbody>
        </table>
      </div>
      {count !== null && count > PAGE_SIZE && (
        <nav aria-label="Enrollment pages" className="flex flex-wrap items-center gap-4 text-sm">
          <span className="text-muted">{start + 1}–{Math.min(start + PAGE_SIZE, count)} of {count}</span>
          {page > 1 && <Link href={page === 2 ? "/admin/students" : `?page=${page - 1}`} className="text-blue hover:underline">Previous</Link>}
          {start + PAGE_SIZE < count && <Link href={`?page=${page + 1}`} className="text-blue hover:underline">Next</Link>}
        </nav>
      )}
      <div>
        <h2 className="mb-3 text-lg">Grant course access</h2>
        <form action={grantAccess} className="card grid gap-4 p-5 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <label className="field">Student email<input className="input" name="email" type="email" required /></label>
          <label className="field">Course
            <select className="input" name="course_id" required>
              {courses?.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
            </select>
          </label>
          <Submit>Grant access</Submit>
        </form>
        <p className="mt-2 text-xs text-muted">Give a course for free (gifts, refunds handled elsewhere, partners). The student needs an account first.</p>
      </div>
    </div>
  );
}
