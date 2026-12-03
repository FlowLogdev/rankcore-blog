import Link from "next/link";
import { getProfile, requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { CourseCard, Empty } from "@/components/cards";
import { isBook } from "@/lib/books";
import { getCourseDownloads } from "@/lib/course-downloads";
import { Downloads } from "@/components/downloads";
import { HandbookDownloads } from "@/components/handbook-downloads";
import { fulfillBook, purchases } from "@/lib/linux-lab/access";
import type { Course } from "@/lib/types";

export const metadata = { title: "My learning", robots: { index: false } };

export default async function AccountPage({ searchParams }: PageProps<"/account">) {
  const sp = await searchParams;
  const sessionId = typeof sp.handbook_session_id === "string" &&
    /^cs_(test_|live_)?[A-Za-z0-9]{12,180}$/.test(sp.handbook_session_id)
    ? sp.handbook_session_id
    : null;
  const user = await requireUser(sessionId ? `/account?handbook_session_id=${sessionId}` : "/account");

  let handbookPending = false;
  if (sessionId) {
    try {
      handbookPending = !(await fulfillBook(sessionId, user.id));
    } catch {
      handbookPending = true;
    }
  }
  const [profile, books] = await Promise.all([getProfile(), purchases(user.id)]);
  const supabase = await createClient();

  const claim = await supabase.rpc("claim_guest_books");
  if (claim.error) throw new Error("Your book library could not be loaded. Please try again.");
  const handbookCopies = claim.data ? await purchases(user.id) : books;
  const { data: enrollments } = await supabase
    .from("enrollments")
    .select("course_id, created_at, courses(id, slug, title, subtitle, cover_image_url, price_cents, currency, lessons(id))")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  const purchasedBooks = await Promise.all((enrollments ?? []).flatMap(row => {
    const c = row.courses as unknown as Course;
    return c && isBook(c.slug) ? [getCourseDownloads(c.id).then(files => ({course:c,files}))] : [];
  }));
  const lessonIds = (enrollments ?? []).flatMap((e) => ((e.courses as unknown as { lessons: { id: string }[] })?.lessons ?? []).map((l) => l.id));
  const { data: progress } = lessonIds.length
    ? await supabase.from("lesson_progress").select("lesson_id").eq("user_id", user.id).in("lesson_id", lessonIds)
    : { data: [] };
  const done = new Set((progress ?? []).map((p) => p.lesson_id));

  return (
    <div className="shell py-14">
      {sp.updated && <p className="mb-6 rounded-md border border-line bg-panel px-4 py-3 text-sm">Password updated.</p>}
      <p className="eyebrow mb-3">My learning</p>
      <h1 className="text-4xl">Welcome{profile?.full_name ? `, ${profile.full_name.split(" ")[0]}` : ""}</h1>
      <p className="mt-2 text-sm text-muted">Signed in as {user.email} · <Link href="/account/password" className="text-blue hover:underline">Change password</Link></p>

      {handbookPending && (
        <p role="status" className="mt-6 rounded-md border border-line bg-panel p-4 text-sm">
          Your handbook download appears here once Stripe confirms your payment.{" "}
          <a href={`/account?handbook_session_id=${sessionId}`} className="text-blue hover:underline">Check payment again</a>
        </p>
      )}
      <section className="mt-10">
        <h2 className="text-2xl">My books</h2>
        <HandbookDownloads books={handbookCopies} />
        {purchasedBooks.filter(b => b.course.slug !== "linux-commands" || !handbookCopies.length).map(b =>
          <Downloads key={b.course.id} title={b.course.title} files={b.files} />)}
        <p className="mt-4 text-sm"><Link className="text-blue underline" href="/books/access">Access a purchase with your checkout email</Link></p>
      </section>

      <div className="mt-10">
        {enrollments?.length ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {enrollments.map((e) => {
              const c = e.courses as unknown as Course & { lessons: { id: string }[] };
              if (!c) return null;
              const total = c.lessons.length;
              const completed = c.lessons.filter((l) => done.has(l.id)).length;
              const pct = total ? Math.round((completed / total) * 100) : 0;
              return (
                <div key={c.id} className="grid gap-3">
                  <CourseCard course={c} lessons={total} />
                  <div className="flex items-center gap-3 px-1 text-sm">
                    <div className="h-1.5 flex-1 overflow-hidden rounded bg-[#1b2333]"><div className="h-full bg-blue" style={{ width: `${pct}%` }} /></div>
                    <span className="text-muted">{pct}%</span>
                    <Link href={`/learn/${c.slug}`} className="text-blue hover:underline">{completed ? "Continue" : "Start"} →</Link>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <Empty>
            You haven&apos;t enrolled in a course yet. <Link href="/courses" className="text-blue hover:underline">Browse courses →</Link>
          </Empty>
        )}
      </div>
    </div>
  );
}
