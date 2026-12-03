import Link from "next/link";

export const digitalRefundSurface = "border-[3px] border-[#1a1206] bg-[#ffc53d] text-[#1a1206]";

const warningIcon = (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="mt-0.5 size-6 shrink-0"
    aria-hidden="true"
  >
    <path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h16.9a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" />
    <path d="M12 9v4" />
    <path d="M12 17h.01" />
  </svg>
);

export function DigitalRefundBanner() {
  return (
    <section
      aria-labelledby="no-refunds-banner"
      className={`${digitalRefundSurface} mt-6 w-full rounded-xl px-5 py-6 sm:px-8 sm:py-8`}
    >
      <h2 id="no-refunds-banner" className="text-balance text-3xl tracking-tight sm:text-5xl">
        NO REFUNDS ON DIGITAL PRODUCTS
      </h2>
      <p className="mt-3 max-w-3xl text-base font-semibold leading-snug sm:text-lg">
        All sales of courses, the handbook and lab access are final.
      </p>
      <Link href="/refund-policy" className="btn btn-alert mt-5 w-full sm:w-auto">
        Read the full policy
      </Link>
    </section>
  );
}

export function DigitalRefundCallout() {
  return (
    <div role="note" className={`${digitalRefundSurface} mt-4 flex items-start gap-3 rounded-lg p-4 text-base font-bold leading-snug`}>
      {warningIcon}
      <p className="min-w-0">
        All digital product sales are final. No refunds. See our{" "}
        <Link href="/refund-policy" className="underline decoration-2 underline-offset-2">
          Refund Policy
        </Link>
        .
      </p>
    </div>
  );
}
