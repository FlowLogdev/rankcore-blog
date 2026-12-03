import Link from "next/link";
import { recordGuestSession } from "@/lib/guest-books";
import { fulfillCheckout } from "@/lib/enroll";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Thank you", robots: { index: false } };

export default async function SuccessPage({ searchParams }: PageProps<"/checkout/success">) {
  const { session_id, guest } = await searchParams;
  if (guest === "1") {
    let paid = false;
    if (typeof session_id === "string" && /^cs_(live_|test_)?[A-Za-z0-9]{12,180}$/.test(session_id)) {
      try { paid = await recordGuestSession(session_id); } catch { /* The webhook retries independently. */ }
    }
    return <div className="shell max-w-xl py-20">
      <h1 className="text-4xl">{paid ? "Check your email for your book" : "Payment confirmation pending"}</h1>
      <p className="my-5 text-muted">{paid ? "We’re sending a private sign-in link to the email you used at checkout. Open it to access your downloads." : "Once your payment clears, we’ll email your sign-in link. You can return to My books at any time."}</p>
      <Link href="/books/access" className="btn">My book downloads</Link>
    </div>;
  }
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
        {courseSlug && <Link href={`/learn/${courseSlug}`} className="btn">Start learning →</Link>}
        <Link href="/account" className="btn btn-ghost">My learning</Link>
      </div>
    </div>
  );
}
