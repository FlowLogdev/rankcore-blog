import { PostForm } from "@/components/admin/post-form";
import { Flash } from "@/components/admin/flash";

export default async function NewPost({ searchParams }: PageProps<"/admin/posts/new">) {
  return (
    <div>
      <h1 className="mb-6 text-3xl">New post</h1>
      <Flash sp={await searchParams} />
      <PostForm />
    </div>
  );
}
