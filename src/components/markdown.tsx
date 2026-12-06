import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { Root } from "mdast";
import { messages } from "@/lib/localization/messages";
import { getTranslator } from "@/lib/localization/content";
import { walkMarkdownText } from "@/lib/localization/text.mjs";
import type { Locale } from "@/lib/localization/locale";
import { splitContent } from "@/lib/embeds";
import { StreamPlayer } from "./stream-player";
import { FileVideo, YouTubeEmbed } from "./embeds";

const mdComponents = {
  code: ({ children, className }: { children?: React.ReactNode; className?: string }) => (
    <code className={className} translate="no">{children}</code>
  ),
  a: ({ href, children }: { href?: string; children?: React.ReactNode }) => {
    const external = href?.startsWith("http") && !href.includes("rankcore.ai");
    return (
      <a href={href} {...(external ? { target: "_blank", rel: "noopener noreferrer nofollow" } : {})}>
        {children}
      </a>
    );
  },
};

async function MarkdownOnly({ children, locale = "en" }: { children: string; locale?: Locale }) {
  const translateText = await getTranslator(locale);
  const localize = () => (tree: Root) => {
    walkMarkdownText(tree, translateText);
  };
  return <ReactMarkdown remarkPlugins={locale === "en" ? [remarkGfm] : [remarkGfm, localize]} components={mdComponents}>{children}</ReactMarkdown>;
}

/** Server-rendered rich content: Markdown + YouTube / Stream / video-file embeds on their own line. */
export function Markdown({ children, locale = "en" }: { children: string; locale?: Locale }) {
  const segments = splitContent(children);
  return (
    <div className="prose prose-rc max-w-none prose-headings:tracking-tight prose-img:rounded-lg prose-a:underline-offset-2">
      {segments.map((s, i) => {
        if (s.type === "youtube") return <YouTubeEmbed key={i} id={s.id} />;
        if (s.type === "video") return <FileVideo key={i} url={s.url} />;
        if (s.type === "stream") return <div key={i} className="not-prose my-8"><StreamPlayer videoUid={s.uid} title={messages[locale].video} /></div>;
        return <MarkdownOnly key={i} locale={locale}>{s.text}</MarkdownOnly>;
      })}
    </div>
  );
}
