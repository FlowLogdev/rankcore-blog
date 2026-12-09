import Link from "next/link";
import { requireAdmin } from "@/lib/auth";

export const metadata = { title: "Admin", robots: { index: false } };

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  await requireAdmin();
  const tabs = [
    { href: "/admin", label: "Overview" },
    { href: "/admin/posts", label: "Blog posts" },
    { href: "/admin/courses", label: "Courses" },
    { href: "/admin/linux-lab", label: "Book codes" },
    { href: "/admin/comments", label: "Comments" },
    { href: "/admin/students", label: "Students & sales" },
    { href: "/admin/free-lab", label: "Free Coding Lab" },
  ];
  return (
    <div className="shell py-8">
      <nav aria-label="Admin" className="mb-8 flex gap-1 overflow-x-auto border-b border-line">
        {tabs.map((t) => (
          <Link key={t.href} href={t.href} className="whitespace-nowrap px-3 py-2.5 text-sm text-[#c3ccdf] hover:text-blue">{t.label}</Link>
        ))}
      </nav>
      {children}
    </div>
  );
}
