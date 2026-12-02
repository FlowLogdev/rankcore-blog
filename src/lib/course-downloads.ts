import { parseAttachments } from "@/lib/embeds";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export async function getCourseDownloads(courseId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("course_downloads")
    .select("attachments")
    .eq("course_id", courseId)
    .maybeSingle();
  if (error) throw error;

  const attachments = parseAttachments(data?.attachments);
  if (!attachments.length) return [];

  const { data: signed, error: signingError } = await createAdminClient()
    .storage.from("course-files")
    .createSignedUrls(attachments.map(({ path }) => path), 3600);
  if (signingError) throw signingError;

  return attachments.flatMap((file, index) => {
    const url = signed?.[index]?.signedUrl;
    return url ? [{ ...file, href: `${url}&download=${encodeURIComponent(file.name)}` }] : [];
  });
}
