import { getUser } from "@/lib/auth";
import { trialUntil } from "@/lib/linux-simulator/access";

export async function GET() {
  const user = await getUser();
  const expires = user ? await trialUntil(user.id) : null;
  return Response.json({ expires }, {
    status: expires && Date.parse(expires) > Date.now() ? 200 : 403,
    headers: { "Cache-Control": "private, no-store" },
  });
}
