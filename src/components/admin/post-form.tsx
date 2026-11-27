import Link from "next/link";
import type { Post } from "@/lib/types";
import { savePost } from "@/app/admin/actions";
import { ImageUpload } from "./image-upload";
import { PostBody } from "./post-body";
import { VideoUpload } from "./video-upload";
import { Submit } from "./submit";

export function PostForm({ post }: { post?: Post }) {
  const published = post?.status === "published";
  return (
    <form action={savePost} className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <input type="hidden" name="id" value={post?.id ?? ""} />
      <div className="grid gap-5">
        <label className="field">Title<input className="input text-lg" name="title" defaultValue={post?.title} required /></label>
        <label className="field">Short description (shown in lists and on Google)<textarea className="input !min-h-20 !font-sans" name="excerpt" defaultValue={post?.excerpt ?? ""} maxLength={300} /></label>
        <PostBody content={post?.content} attachments={post?.attachments} />
      </div>
      <div className="grid content-start gap-5">
        <div className="card grid gap-3 p-4">
          <p className="text-sm">Status: <strong>{published ? "Published" : "Draft"}</strong></p>
          <Submit className="btn btn-ghost">Save {published ? "changes" : "draft"}</Submit>
          {published ? (
            <>
              <button name="intent" value="publish" className="btn">Update &amp; keep live</button>
              <button name="intent" value="unpublish" className="btn btn-ghost text-sm">Unpublish</button>
              <Link href={`/blog/${post.slug}`} className="text-center text-sm text-blue hover:underline" target="_blank">View post ↗</Link>
            </>
          ) : (
            <>
              <button name="intent" value="publish" className="btn">Publish</button>
              {post && <Link href={`/blog/${post.slug}`} className="text-center text-sm text-blue hover:underline" target="_blank">Preview draft ↗</Link>}
            </>
          )}
        </div>
        <label className="field">URL slug<input className="input" name="slug" defaultValue={post?.slug} placeholder="auto from title" pattern="[a-z0-9-]*" /></label>
        <label className="field">Tags (comma separated)<input className="input" name="tags" defaultValue={post?.tags.join(", ")} /></label>
        {published && <input type="hidden" name="published_at" value={post.published_at ?? ""} />}
        <ImageUpload name="cover_image_url" defaultValue={post?.cover_image_url} />
        <VideoUpload name="video_uid" defaultValue={post?.video_uid} label="Featured video at the top (optional)" />
      </div>
    </form>
  );
}
