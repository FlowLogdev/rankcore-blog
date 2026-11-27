"use client";

import { useState } from "react";
import type { Attachment } from "@/lib/embeds";
import { RichEditor } from "./rich-editor";
import { AttachmentsField } from "./attachments-field";

/** Content editor + downloads list, linked so toolbar file uploads also appear as downloads. */
export function PostBody({ content, attachments }: { content?: string; attachments?: Attachment[] }) {
  const [files, setFiles] = useState<Attachment[]>(attachments ?? []);
  return (
    <>
      <RichEditor name="content" label="Content (no length limit)" defaultValue={content} onAttachment={(a) => setFiles((f) => [...f, a])} />
      <AttachmentsField
        name="attachments"
        bucket="files"
        label="Downloads (free for every visitor)"
        hint="PDFs, worksheets, ZIPs, MP4 videos… shown in a Downloads box under the post."
        items={files}
        onChange={setFiles}
      />
    </>
  );
}
