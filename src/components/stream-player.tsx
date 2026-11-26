import { iframeUrl, signedPlaybackToken } from "@/lib/stream";

/** Server component: issues a short-lived signed token and renders the Stream iframe. */
export async function StreamPlayer({ videoUid, title }: { videoUid: string; title: string }) {
  const token = await signedPlaybackToken(videoUid);
  if (!token) {
    return (
      <div className="grid aspect-video place-items-center rounded-xl border border-line bg-panel text-sm text-muted">
        Video is unavailable right now.
      </div>
    );
  }
  return (
    <div className="relative aspect-video overflow-hidden rounded-xl border border-line bg-black">
      <iframe
        src={iframeUrl(token)}
        title={title}
        className="absolute inset-0 h-full w-full"
        allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture; fullscreen"
        allowFullScreen
        loading="lazy"
      />
    </div>
  );
}
