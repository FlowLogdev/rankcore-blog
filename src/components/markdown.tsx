import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { splitContent } from "@/lib/embeds";
import { StreamPlayer } from "./stream-player";
import { FileVideo, YouTubeEmbed } from "./embeds";

const mdComponents = {
  a: ({ href, children }: { href?: string; children?: React.ReactNode }) => {
    const external = href?.startsWith("http") && !href.includes("rankcore.ai");
    return (
      <a href={href} {...(external ? { target: "_blank", rel: "noopener noreferrer nofollow" } : {})}>
        {children}
      </a>
    );
  },
};

export function MarkdownOnly({ children }: { children: string }) {
  return <ReactMarkdown remarkPlugins={[remarkGfm]} components={mdComponents}>{children}</ReactMarkdown>;
}

/** Server-rendered rich content: Markdown + YouTube / Stream / video-file embeds on their own line. */
export function Markdown({ children }: { children: string }) {
  const segments = splitContent(children);
  return (
    <div className="prose prose-rc max-w-none prose-headings:tracking-tight prose-img:rounded-lg prose-a:underline-offset-2">
      {segments.map((s, i) => {
        if (s.type === "youtube") return <YouTubeEmbed key={i} id={s.id} />;
        if (s.type === "video") return <FileVideo key={i} url={s.url} />;
        if (s.type === "stream") return <div key={i} className="not-prose my-8"><StreamPlayer videoUid={s.uid} title="Video" /></div>;
        return <MarkdownOnly key={i}>{s.text}</MarkdownOnly>;
      })}
    </div>
  );
}
