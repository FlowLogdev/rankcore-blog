import { createClient } from "@/lib/supabase/server";
import { grantAccess, revokeAccess } from "@/app/admin/actions";
import { Flash } from "@/components/admin/flash";
import { Submit } from "@/components/admin/submit";
import { formatDate, formatPrice } from "@/lib/site";

export default async function Students({ searchParams }: PageProps<"/admin/students">) {
  const sp = await searchParams;
  const supabase = await createClient();
  const [{ data: courses }, { data: enrollments }] = await Promise.all([
    supabase.from("courses").select("id, title").order("title"),
    supabase
      .from("enrollments")
      .select("id, source, amount_cents, currency, created_at, profiles(email, full_name), courses(title)")
      .order("created_at", { ascending: false })
      .limit(500),
  ]);

  return (
    <div className="grid gap-10">
      <div>
        <h1 className="mb-6 text-3xl">Students &amp; sales</h1>
        <Flash sp={sp} />
        {typeof sp.granted === "string" && <p className="mb-6 rounded-md border border-[#2e4a7a] bg-[#101a2e] px-4 py-3 text-sm">Access granted to {sp.granted}.</p>}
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
                  <td className="px-4 py-3">{p?.full_name ? `${p.full_name} · ` : ""}{p?.email}</td>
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
            {!enrollments?.length && <tr><td colSpan={5} className="px-4 py-8 text-center text-muted">No students yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
