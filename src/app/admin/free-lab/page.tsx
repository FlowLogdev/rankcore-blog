import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/site";

const pageSize = 50;

export default async function FreeLabStudents({ searchParams }: PageProps<"/admin/free-lab">) {
  const { page } = await searchParams;
  const number = typeof page === "string" && /^[1-9]\d{0,5}$/.test(page) ? Number(page) : 1;
  const start = (number - 1) * pageSize;
  const supabase = await createClient();
  const [students, marketing] = await Promise.all([
    supabase.from("free_lab_registrations").select("email, registered_at, marketing_opted_in_at", { count: "exact" })
      .order("registered_at", { ascending: false }).order("email").range(start, start + pageSize - 1),
    supabase.from("free_lab_registrations").select("email", { count: "exact", head: true })
      .not("marketing_opted_in_at", "is", null),
  ]);

  return (
    <div className="grid gap-5">
      <h1 className="text-3xl">Free Coding Lab students</h1>
      <p className="text-muted">{students.count ?? "—"} registered · {marketing.count ?? "—"} opted in to marketing</p>
      <p className="text-sm text-muted">Email addresses were entered by visitors and have not been verified.</p>
      <div><Link href="/admin/free-lab/export" className="btn">Download marketing opt-ins (CSV)</Link></div>
      {students.error ? <p>Could not load registrations.</p> : (
        <div className="card overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-line">
              <tr><th className="p-3">Email</th><th className="p-3">Registered</th><th className="p-3">Marketing</th></tr>
            </thead>
            <tbody>
              {!students.data?.length && <tr><td className="p-3" colSpan={3}>No registrations on this page.</td></tr>}
              {students.data?.map((row) => (
                <tr className="border-b border-line" key={row.email}>
                  <td className="p-3 break-all">{row.email}</td>
                  <td className="p-3">{formatDate(row.registered_at)}</td>
                  <td className="p-3">{row.marketing_opted_in_at ? "Opted in" : "No consent"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="flex gap-4">
        {number > 1 && <Link href={`/admin/free-lab?page=${number - 1}`} className="text-blue">Previous page</Link>}
        {(students.count ?? 0) > start + pageSize &&
          <Link href={`/admin/free-lab?page=${number + 1}`} className="text-blue">Next page</Link>}
      </div>
    </div>
  );
}
