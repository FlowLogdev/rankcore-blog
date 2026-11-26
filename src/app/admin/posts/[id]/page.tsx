import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { PostForm } from "@/components/admin/post-form";
import { Flash } from "@/components/admin/flash";
import { ConfirmSubmit } from "@/components/admin/submit";
import { deletePost } from "@/app/admin/actions";
import type { Post } from "@/lib/types";

export default async function EditPost({ params, searchParams }: PageProps<"/admin/posts/[id]">) {
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await supabase.from("posts").select("*").eq("id", id).maybeSingle();
  if (!data) notFound();
  return (
    <div>
      <h1 className="mb-6 text-3xl">Edit post</h1>
      <Flash sp={await searchParams} />
      <PostForm post={data as Post} />
      <form action={deletePost} className="mt-12 border-t border-line pt-6">
        <input type="hidden" name="id" value={id} />
        <ConfirmSubmit message="Delete this post permanently?">Delete post</ConfirmSubmit>
      </form>
    </div>
  );
}
