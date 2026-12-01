import { getUser } from "@/lib/auth";
import { activeUntil } from "@/lib/linux-lab/access";
export async function GET() {
  const user = await getUser();
  const expires = user && (await activeUntil(user.id));
  return Response.json(
    { expires },
    {
      status: expires ? 200 : 403,
      headers: { "Cache-Control": "private, no-store" },
    },
  );
}
