export function YouTubeEmbed({ id }: { id: string }) {
  return (
    <div className="not-prose my-8 relative aspect-video overflow-hidden rounded-xl border border-line bg-black">
      <iframe
        src={`https://www.youtube-nocookie.com/embed/${id}?rel=0`}
        title="YouTube video"
        className="absolute inset-0 h-full w-full"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        referrerPolicy="strict-origin-when-cross-origin"
        allowFullScreen
        loading="lazy"
      />
    </div>
  );
}

export function FileVideo({ url }: { url: string }) {
  return (
    <div className="not-prose my-8">
      <video src={url} controls preload="metadata" className="w-full rounded-xl border border-line bg-black" />
      <a href={`${url}${url.includes("?") ? "&" : "?"}download=`} className="mt-2 inline-block text-sm text-blue hover:underline">⬇ Download video</a>
    </div>
  );
}
