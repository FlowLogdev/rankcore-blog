import { isRunner } from "@/lib/linux-simulator/access";
import { createAdminClient } from "@/lib/supabase/admin";

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isId = (value: unknown): value is string => typeof value === "string" && uuid.test(value);

export async function POST(request: Request) {
  if (!isRunner(request)) return new Response(null, { status: 403 });
  const payload = await request.json().catch(() => null);
  const db = createAdminClient();
  let result;
  if (payload?.action === "start" && isId(payload.user) && typeof payload.ticket === "string" &&
    /^[\w-]{43}$/.test(payload.ticket)) {
    result = await db.rpc("reserve_linux_simulator_term", {
      p_user: payload.user, p_ticket: payload.ticket,
    });
  } else if (payload?.action === "finish" && isId(payload.lease)) {
    result = await db.rpc("finish_linux_simulator_term", { p_lease: payload.lease });
  } else if (payload?.action === "retain" && isId(payload.disk)) {
    result = await db.rpc("retain_linux_simulator_disk", { p_disk: payload.disk });
  } else {
    return new Response(null, { status: 400 });
  }
  return Response.json(result.error ? null : result.data, {
    status: result.error ? 503 : 200,
    headers: { "Cache-Control": "private, no-store" },
  });
}
