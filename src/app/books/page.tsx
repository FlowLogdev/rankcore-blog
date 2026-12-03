import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { BOOK_SLUGS } from "@/lib/books";
import { formatPrice } from "@/lib/site";
import { enrollAction } from "@/app/courses/[slug]/actions";
import { DigitalRefundCallout } from "@/components/digital-refund-notice";

export const metadata = { title: "Books by Fabio Almeida" };

export default async function BooksPage() {
  const db = await createClient();
  const { data: books, error } = await db.from("courses")
    .select("id,title,slug,subtitle,cover_image_url,price_cents,currency")
    .in("slug", BOOK_SLUGS).eq("status","published").order("title");
  if (error) throw error;
  return <div className="shell py-12">
    <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
      <h1 className="text-4xl">Books by Fabio Almeida</h1>
      <Link className="text-blue underline" href="/books/access">My book downloads</Link>
    </div>
    <p className="mb-8 text-muted">Buy with your email. After payment, check your inbox for a secure link to your books.</p>
    <div className="grid gap-6 lg:grid-cols-2">{books?.map(b =>
      <article key={b.id} className="card flex flex-col gap-5 p-6 sm:flex-row">
        {b.cover_image_url && <Link href={'/courses/'+b.slug} className="shrink-0" aria-label={'Read about '+b.title}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img alt="" src={b.cover_image_url} className="w-32 rounded border border-line" /></Link>}
        <div><h2 className="text-2xl"><Link href={'/courses/'+b.slug}>{b.title}</Link></h2>
          <p className="my-3 text-muted">{b.subtitle}</p>
          <form action={enrollAction}><input type="hidden" name="course_id" value={b.id}/>
            <button className="btn">Buy book · {formatPrice(b.price_cents,b.currency)}</button></form>
          <Link className="mt-3 inline-block text-sm text-blue underline" href={'/courses/'+b.slug}>Book details</Link>
        </div>
      </article>)}</div>
    <DigitalRefundCallout />
  </div>;
}
