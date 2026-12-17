import type { Metadata } from "next";
import Link from "next/link";
import { digitalRefundSurface } from "@/components/digital-refund-notice";

export const metadata: Metadata = {
  title: "Digital Products Refund Policy",
  description:
    "All sales of RankCore digital products are final and non-refundable once purchased, because access is delivered immediately.",
  alternates: { canonical: "/refund-policy" },
};

export default function RefundPolicyPage() {
  return (
    <article className="shell max-w-3xl py-14">
      <p className="eyebrow mb-3">Policy</p>
      <h1 className="text-balance text-4xl sm:text-5xl md:text-6xl">No Refunds on Digital Products</h1>
      <p className="mt-4 text-sm font-medium text-muted">Last updated: December 17, 2026</p>

      <div className={`${digitalRefundSurface} mt-8 rounded-xl p-5 sm:p-7`} role="note">
        <p className="text-lg font-bold leading-snug sm:text-2xl">
          All sales of digital products are final and non-refundable once purchased, because access is delivered immediately.
        </p>
      </div>

      <div className="prose prose-rc mt-10 max-w-none break-words prose-headings:tracking-tight prose-a:underline-offset-2">
        <h2>This policy covers digital products only</h2>
        <p>
          This policy applies to digital products purchased on blog.rankcore.ai, including downloadable ebooks and files, paid courses, and other paid digital access.
        </p>

        <h2>Sales are final</h2>
        <p>
          Downloads and paid access are available immediately after purchase. Sales are final and non-refundable, subject to the exceptions below.
        </p>

        <h2>Use free previews first</h2>
        <p>
          Please use the free previews before you buy, so you can decide whether a product is right for you.{" "}
          <Link href="/courses">Browse courses</Link>.
        </p>

        <h2>Exceptions</h2>
        <p>The only exceptions are:</p>
        <ul>
          <li>where applicable law requires otherwise, or</li>
          <li>a duplicate or erroneous charge.</li>
        </ul>
        <p>
          For a duplicate or erroneous charge, contact <a href="mailto:support@rankcore.ai">support@rankcore.ai</a> with the account email and your Stripe receipt.
        </p>

        <h2>Access problems</h2>
        <p>
          If you cannot open something you already purchased, contact <a href="mailto:support@rankcore.ai">support@rankcore.ai</a>. Support can help you restore your access.
        </p>

        <h2>Chargebacks</h2>
        <p>A chargeback may result in access being revoked.</p>

        <h2>Contact</h2>
        <p>
          RankCore AI LLC<br />
          <a href="mailto:support@rankcore.ai">support@rankcore.ai</a>
        </p>
      </div>
    </article>
  );
}
