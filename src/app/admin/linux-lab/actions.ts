"use server";
import { HANDBOOK } from "@/lib/linux-lab/product";
import { requireAdmin } from "@/lib/auth";
import { issueCopy } from "@/lib/linux-lab/access";
export async function issueBook(_: string, form: FormData) {
  await requireAdmin();
  const order = String(form.get("order") ?? "").trim();
  if (!order || order.length > 120)
    return "Enter an order or print-copy reference, up to 120 characters.";
  const copy = await issueCopy("manual:" + order, null);
  return copy.access_code;
}

export async function uploadMaster(_: string, form: FormData) {
  await requireAdmin();
  const file = form.get("pdf");
  if (!(file instanceof File) || file.size === 0 || file.size > 3_500_000)
    return "Select the publisher master PDF, up to 3.5 MB.";
  const { PDFDocument } = await import("pdf-lib");
  const { createAdminClient } = await import("@/lib/supabase/admin");
  const bytes = await file.arrayBuffer();
  try {
    const pdf = await PDFDocument.load(bytes);
    if (pdf.getPageCount() < 5)
      return "The master must contain the activation field on page 5.";
  } catch {
    return "The selected file could not be read as a PDF.";
  }
  const { error } = await createAdminClient()
    .storage.from("linux-handbook")
    .upload(HANDBOOK.masterObject, bytes, {
      contentType: "application/pdf",
      upsert: true,
    });
  return error
    ? "The private master could not be uploaded."
    : "Private publisher master saved.";
}
