import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const headers = { "Cache-Control": "no-store" };
  if (request.headers.get("origin") !== "https://blog.rankcore.ai") {
    return new Response(null, { status: 403, headers });
  }
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || user.is_anonymous) return new Response(null, { status: 204, headers });
  const { error } = await createAdminClient().rpc("rankcore_status_presence", { p_user: user.id });
  return new Response(null, { status: error ? 503 : 204, headers });
}
