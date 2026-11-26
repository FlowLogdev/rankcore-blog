import Link from "next/link";

export default function NotFound() {
  return (
    <div className="shell py-28 text-center">
      <p className="eyebrow mb-3">404</p>
      <h1 className="text-4xl">Page not found</h1>
      <div className="mt-8 flex justify-center gap-3"><Link href="/blog" className="btn">Blog</Link><Link href="/courses" className="btn btn-ghost">Courses</Link></div>
    </div>
  );
}
