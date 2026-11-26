import { getProfile } from "@/lib/auth";
import { createTusUpload } from "@/lib/stream";

// tus "creation" endpoint for tus-js-client. Admin-only. The browser then uploads
// chunks directly to Cloudflare using the returned Location (no video bytes pass through Vercel).
export async function POST(request: Request) {
  const profile = await getProfile();
  if (!profile?.is_admin) return new Response("Forbidden", { status: 403 });

  const uploadLength = request.headers.get("Upload-Length");
  if (!uploadLength || !/^\d+$/.test(uploadLength)) return new Response("Upload-Length required", { status: 400 });

  try {
    const { location, uid } = await createTusUpload({
      uploadLength,
      uploadMetadata: request.headers.get("Upload-Metadata"),
    });
    if (!location) return new Response("No upload URL from Cloudflare", { status: 502 });
    return new Response(null, {
      status: 201,
      headers: {
        "Access-Control-Expose-Headers": "Location, stream-media-id",
        "Tus-Resumable": "1.0.0",
        Location: location,
        "stream-media-id": uid ?? "",
      },
    });
  } catch (e) {
    console.error(e);
    return new Response("Could not start upload", { status: 502 });
  }
}
