import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { streamHealth } from "@/lib/stream";
import { stripeHealth } from "@/lib/stripe";
import { formatDate, formatPrice } from "@/lib/site";

export default async function AdminHome() {
  const supabase = await createClient();
  const [posts, courses, accounts, enrolledStudents, sales] = await Promise.all([
    supabase.from("posts").select("id", { count: "exact", head: true }),
    supabase.from("courses").select("id", { count: "exact", head: true }),
    supabase.from("profiles").select("id", { count: "exact", head: true }),
    supabase.from("profiles").select("id, enrollments!inner(id)", { count: "exact", head: true }),
    supabase.from("enrollments").select("amount_cents, created_at, source, profiles(email), courses(title)").order("created_at", { ascending: false }).limit(200),
  ]);
  const revenue = (sales.data ?? []).filter((s) => s.source === "stripe").reduce((n, s) => n + (s.amount_cents ?? 0), 0);
  const [stream, stripe] = await Promise.all([streamHealth(), stripeHealth()]);
  const checks = [
    { ok: stripe.ok, label: `Stripe key (${stripe.detail})` },
    { ok: Boolean(process.env.STRIPE_WEBHOOK_SECRET), label: "Stripe webhook secret" },
    { ok: stream.ok, label: `Cloudflare Stream (${stream.detail})` },
    { ok: Boolean(process.env.SUPABASE_SECRET_KEY), label: "Supabase secret key" },
  ];

  const stats = [
    { label: "Posts", value: posts.count ?? 0, href: "/admin/posts" },
    { label: "Courses", value: courses.count ?? 0, href: "/admin/courses" },
    { label: "Accounts", value: accounts.count ?? "—", href: "/admin/students" },
    { label: "Enrolled students", value: enrolledStudents.count ?? "—", href: "/admin/students" },
    { label: "Revenue (recent)", value: formatPrice(revenue).replace("Free", "$0.00"), href: "/admin/students" },
  ];

  return (
    <div className="grid gap-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl">Admin</h1>
        <div className="flex gap-2">
          <Link href="/admin/posts/new" className="btn">New post</Link>
          <Link href="/admin/courses/new" className="btn btn-ghost">New course</Link>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        {stats.map((s) => (
          <Link key={s.label} href={s.href} className="card p-5 hover:border-[#3d4b65]">
            <p className="text-sm text-muted">{s.label}</p>
            <p className="mt-1 text-3xl font-bold">{s.value}</p>
          </Link>
        ))}
      </div>
      <div className="card p-5">
        <h2 className="text-lg">Setup checks</h2>
        <ul className="mt-3 grid gap-1.5 text-sm sm:grid-cols-2">
          {checks.map((c) => <li key={c.label}>{c.ok ? "✅" : "⚠️"} {c.label}{c.ok || c.label.includes("(") ? "" : " — not configured"}</li>)}
        </ul>
      </div>
      <div>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg">Recent enrollments</h2>
          <Link href="/admin/students" className="text-sm text-blue hover:underline">View all enrollments</Link>
        </div>
        <div className="card divide-y divide-line">
          {(sales.data ?? []).slice(0, 10).map((s, i) => (
            <div key={i} className="flex flex-wrap justify-between gap-2 px-5 py-3 text-sm">
              <span>{(s.profiles as unknown as { email: string })?.email}</span>
              <span className="text-muted">{(s.courses as unknown as { title: string })?.title}</span>
              <span>{s.source === "stripe" ? formatPrice(s.amount_cents) : s.source}</span>
              <span className="text-muted">{formatDate(s.created_at)}</span>
            </div>
          ))}
          {!sales.data?.length && <p className="px-5 py-6 text-sm text-muted">No enrollments yet.</p>}
        </div>
      </div>
    </div>
  );
}
