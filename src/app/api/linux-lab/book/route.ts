import { HANDBOOK } from "@/lib/linux-lab/product";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { getUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET(req: Request) {
  const user = await getUser();
  if (!user) return new Response("Sign in to download.", { status: 401 });
  const id = new URL(req.url).searchParams.get("copy");
  if (!id || !/^[a-f0-9-]{36}$/i.test(id))
    return new Response("Copy not found.", { status: 404 });
  const db = createAdminClient();
  const { data, error } = await db
    .from("linux_handbook_copies")
    .select("access_code")
    .eq("id", id)
    .eq("purchased_by", user.id)
    .maybeSingle();
  if (error)
    return new Response("Download temporarily unavailable.", { status: 503 });
  if (!data) return new Response("Copy not found.", { status: 404 });
  const master = await db.storage
    .from("linux-handbook")
    .download(HANDBOOK.masterObject);
  if (master.error)
    return new Response("The publisher is preparing this edition.", {
      status: 503,
    });
  const pdf = await PDFDocument.load(await master.data.arrayBuffer());
  const page = pdf.getPages()[4];
  if (!page)
    return new Response("The master is missing its access page.", {
      status: 503,
    });
  const font = await pdf.embedFont(StandardFonts.CourierBold);
  page.drawText(data.access_code, {
    x: 62,
    y: 399,
    size: 14,
    font,
    color: rgb(0.06, 0.17, 0.22),
  });
  return new Response(Buffer.from(await pdf.save()), {
    headers: {
      "Content-Type": "application/pdf",
      "Cache-Control": "private, no-store",
      "Content-Disposition":
        'attachment; filename="RankCore-Linux-Command-Handbook.pdf"',
    },
  });
}
