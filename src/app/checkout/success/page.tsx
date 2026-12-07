import { pythonCourse, pythonPortalHref } from "@/lib/python-course/product";
import Link from "next/link";
import { fulfillCheckout } from "@/lib/enroll";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Thank you", robots: { index: false } };

export default async function SuccessPage({ searchParams }: PageProps<"/checkout/success">) {
  const { session_id } = await searchParams;
  let courseSlug: string | null = null;
  let pending = false;

  if (typeof session_id === "string" && session_id.startsWith("cs_")) {
    try {
      // The webhook is the source of truth; this just makes access instant when possible.
      const result = await fulfillCheckout(session_id);
      if (result.ok) {
        const supabase = await createClient();
        const { data } = await supabase.from("courses").select("slug").eq("id", result.courseId).maybeSingle();
        courseSlug = data?.slug ?? null;
      } else {
        pending = true;
      }
    } catch (e) {
      console.error(e);
      pending = true;
    }
  }

  return (
    <div className="shell max-w-xl py-24 text-center">
      <p className="eyebrow mb-3">Payment received</p>
      <h1 className="text-4xl">Thank you! 🎉</h1>
      <p className="mt-4 text-muted">
        {pending
          ? "Your payment is being confirmed. Your course will appear in My learning within a few minutes."
          : "Your course is unlocked and saved to your account."}
      </p>
      <div className="mt-8 flex justify-center gap-3">
        {courseSlug && <Link href={courseSlug === pythonCourse.slug ? pythonPortalHref() : `/learn/${courseSlug}`} className="btn">Start learning →</Link>}
        <Link href="/account" className="btn btn-ghost">My learning</Link>
      </div>
    </div>
  );
}
