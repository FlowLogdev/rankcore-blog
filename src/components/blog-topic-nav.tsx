import Link from "next/link";
import { BLOG_TOPICS, blogTopicPath, type BlogTopic } from "@/lib/blog-topics";
import { messages } from "@/lib/localization/messages";
import type { Locale } from "@/lib/localization/locale";

export function BlogTopicNav({ locale, activeTopic }: { locale: Locale; activeTopic?: BlogTopic }) {
  return (
    <nav aria-label={messages[locale].blogTopics} className="mt-6 flex flex-wrap gap-2">
      {BLOG_TOPICS.map((topic) => (
        <Link
          key={topic.slug}
          href={blogTopicPath(topic)}
          aria-current={activeTopic === topic ? "page" : undefined}
          className="rounded-full border border-line px-3 py-1.5 text-sm text-muted hover:text-ink aria-[current=page]:border-blue aria-[current=page]:text-ink"
        >
          {topic.label}
        </Link>
      ))}
    </nav>
  );
}
