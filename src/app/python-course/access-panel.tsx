import Link from "next/link";
import { headers } from "next/headers";
import { SITE_URL } from "@/lib/site";
import { pythonCourseSalesPath } from "@/lib/python-course/product";

export async function AccessPanel({ signedIn, next }: { signedIn: boolean; next: string }) {
  const salesOrigin = (await headers()).get("host") === "python.rankcore.ai" ? SITE_URL : "";
  return (
    <div className="shell py-12">
      <h1 className="text-4xl">{signedIn ? "Course access required" : "Sign in to continue"}</h1>
      <p className="mt-4 max-w-xl text-slate-300">
        {signedIn
          ? "Use the Academy account that purchased this course. If you just paid, give payment confirmation a moment and reload the page."
          : "Sign in with the Academy account you used to buy Python from First Line to Portfolio."}
      </p>
      <p className="mt-4 text-sm text-slate-300">Need help? Contact <a className="text-cyan-200 underline" href="mailto:support@rankcore.ai">RankCore support</a>.</p>
      <div className="mt-6 flex flex-wrap gap-3">
        {!signedIn && <Link href={`/login?next=${encodeURIComponent(next)}`} className="btn">Sign in</Link>}
        <Link href={salesOrigin + pythonCourseSalesPath} className="btn btn-ghost">Course details</Link>
        <Link href="/python-course/sample" className="btn btn-ghost">Try the free sample</Link>
      </div>
    </div>
  );
}
