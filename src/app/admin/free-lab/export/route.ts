import { getProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

function csv(value: string) {
  const safe = /^[=+\-@]/.test(value) ? "'" + value : value;
  return '"' + safe.replaceAll('"', '""') + '"';
}

export async function GET() {
  if (!(await getProfile())?.is_admin) return new Response(null, { status: 403 });
  const supabase = await createClient();
  let last = "";
  const lines = ["email,marketing_opted_in_at,source"];
  for (;;) {
    const { data, error } = await supabase.from("free_lab_registrations")
      .select("email, marketing_opted_in_at").not("marketing_opted_in_at", "is", null)
      .gt("email", last).order("email").limit(1000);
    if (error) return new Response("Could not export registrations.", { status: 503 });
    for (const row of data) {
      lines.push([row.email, row.marketing_opted_in_at, "Free Coding Lab"].map(csv).join(","));
      last = row.email;
    }
    if (data.length < 1000) break;
  }
  return new Response(lines.join("\r\n") + "\r\n", {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="rankcore-free-lab-opt-ins.csv"',
      "Cache-Control": "private, no-store",
    },
  });
}
