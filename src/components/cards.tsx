import Link from "next/link";
import { enrollAction } from "@/app/courses/[slug]/actions";
import type { Course, Post } from "@/lib/types";
import { PublishedTime } from "@/components/published-time";
import { formatPrice } from "@/lib/site";

function Cover({ src, label }: { src: string | null; label: string }) {
  return src ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" className="aspect-[16/9] w-full rounded-t-xl object-cover" loading="lazy" />
  ) : (
    <div className="grid aspect-[16/9] w-full place-items-center rounded-t-xl bg-gradient-to-br from-[#16213a] to-[#0b1019] text-sm text-muted" aria-hidden="true">
      {label}
    </div>
  );
}

export function PostCard({ post }: { post: Pick<Post, "slug" | "title" | "excerpt" | "cover_image_url" | "published_at" | "video_uid"> }) {
  return (
    <Link href={`/blog/${post.slug}`} className="card group flex flex-col transition hover:border-[#3d4b65]">
      <Cover src={post.cover_image_url} label="RankCore Blog" />
      <div className="flex flex-1 flex-col gap-2 p-5">
        <p className="text-xs text-muted">
          <PublishedTime iso={post.published_at} />
          {post.video_uid ? `${post.published_at ? " · " : ""}Video` : null}
        </p>
        <h3 className="text-xl group-hover:text-blue">{post.title}</h3>
        {post.excerpt && <p className="line-clamp-3 text-sm text-muted">{post.excerpt}</p>}
      </div>
    </Link>
  );
}

export function CourseCard({ course, lessons, ebookPurchaseId }: {
  course: Pick<Course, "slug" | "title" | "subtitle" | "cover_image_url" | "price_cents" | "currency">;
  lessons?: number;
  ebookPurchaseId?: string;
}) {
  if (ebookPurchaseId && course.price_cents > 0) {
    return (
      <article className="card flex flex-col transition hover:border-[#3d4b65]">
        <Link href={`/courses/${course.slug}`} className="group flex flex-1 flex-col">
          <Cover src={course.cover_image_url} label="RankCore Academy" />
          <div className="flex flex-1 flex-col gap-2 px-5 pt-5">
            <h3 className="text-xl group-hover:text-blue">{course.title}</h3>
            {course.subtitle && <p className="line-clamp-2 text-sm text-muted">{course.subtitle}</p>}
          </div>
        </Link>
        <form action={enrollAction} className="px-5 pb-5 pt-4">
          <input type="hidden" name="course_id" value={ebookPurchaseId} />
          <button type="submit" className="btn w-full sm:w-auto">
            Buy ebook · {formatPrice(course.price_cents, course.currency)}
          </button>
        </form>
      </article>
    );
  }

  return (
    <Link href={`/courses/${course.slug}`} className="card group flex flex-col transition hover:border-[#3d4b65]">
      <Cover src={course.cover_image_url} label="RankCore Academy" />
      <div className="flex flex-1 flex-col gap-2 p-5">
        <h3 className="text-xl group-hover:text-blue">{course.title}</h3>
        {course.subtitle && <p className="line-clamp-2 text-sm text-muted">{course.subtitle}</p>}
        <div className="mt-auto flex items-center justify-between pt-3 text-sm">
          <span className="font-semibold text-ink">{formatPrice(course.price_cents, course.currency)}</span>
          {typeof lessons === "number" && lessons > 0 && <span className="text-muted">{lessons} lesson{lessons === 1 ? "" : "s"}</span>}
        </div>
      </div>
    </Link>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <div className="card p-10 text-center text-muted">{children}</div>;
}
