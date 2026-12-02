import { getUser } from "@/lib/auth";
import { currentPass, runnerTicket } from "@/lib/linux-simulator/access";

export async function POST(request: Request) {
  if (request.headers.get("origin") !== new URL(request.url).origin)
    return new Response(null, { status: 403 });
  const user = await getUser();
  if (!user) return new Response(null, { status: 401 });
  const pass = await currentPass(user.id);
  if (!pass || pass.seconds_left < 1 || Date.parse(pass.expires_at) <= Date.now())
    return new Response(null, { status: 403 });
  const connection = runnerTicket(user.id);
  return Response.json(connection, {
    status: connection ? 200 : 503,
    headers: { "Cache-Control": "private, no-store" },
  });
}
