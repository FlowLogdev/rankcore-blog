import { createHash } from "node:crypto";
import { getUser } from "@/lib/auth";
import { activeUntil } from "@/lib/linux-lab/access";
import { trialUntil } from "@/lib/linux-simulator/access";

const cdn = "https://cdn.jsdelivr.net/npm/v86@0.5.494/build/";
const bios = "https://raw.githubusercontent.com/copy/v86/3d290f2/bios/";
const images: Record<string, [string, string, string]> = {
  "engine.js": [
    cdn + "libv86.js",
    "512855811e6888bc85dbd3d7a3b0b54f28232d9eb0ec7252bd9f01cc60691d04",
    "application/javascript",
  ],
  "v86.wasm": [
    cdn + "v86.wasm",
    "89743e8a7cceb91f8a702b0bd84b975711e7feacff7803f577cde3cb4087502a",
    "application/wasm",
  ],
  "v86-fallback.wasm": [
    cdn + "v86-fallback.wasm",
    "bf0ad6785498c743803117ac2d2f780d1d193afe98627e353cc91a9ac736bfd2",
    "application/wasm",
  ],
  bios: [
    bios + "seabios.bin",
    "73e3f359102e3a9982c35fce98eb7cd08f18303ac7f1ba6ebfbe6cdc1c244d98",
    "application/octet-stream",
  ],
  vga: [
    bios + "vgabios.bin",
    "a4bc0d80cc3ca028c73dafa8fee396b8d054ce87ebd8abfbd31b06b437607880",
    "application/octet-stream",
  ],
  kernel: [
    "https://i.copy.sh/buildroot-bzimage.bin",
    "7befbaea31e249d9a518c4b95fa42b2a193d0e3de46250d617cbdeb866ee28b0",
    "application/octet-stream",
  ],
};
const cache = new Map<string, Promise<ArrayBuffer>>();
async function asset(name: string) {
  let data = cache.get(name);
  if (!data) {
    const [url, hash] = images[name];
    data = (async () => {
      const r = await fetch(url, {
        cache: "no-store",
        signal: AbortSignal.timeout(22000),
      });
      if (!r.ok) throw new Error("image unavailable");
      const b = await r.arrayBuffer();
      if (createHash("sha256").update(Buffer.from(b)).digest("hex") !== hash)
        throw new Error("image integrity");
      return b;
    })();
    cache.set(name, data);
  }
  try {
    return await data;
  } catch (e) {
    cache.delete(name);
    throw e;
  }
}

export async function GET(
  _: Request,
  { params }: { params: Promise<{ name: string }> },
) {
  const { name } = await params;
  const key = name === "kernel-0" || name === "kernel-1" ? "kernel" : name;
  if (!Object.hasOwn(images, key) || name === "kernel")
    return new Response(null, { status: 404 });
  const user = await getUser();
  const handbook = user && (await activeUntil(user.id));
  const trial = !handbook && user && (await trialUntil(user.id).catch(() => null));
  if (!handbook && !(trial && Date.parse(trial) > Date.now()))
    return new Response("Active lab access required.", { status: 403 });
  try {
    const data = await asset(key);
    const body =
      name === "kernel-0"
        ? data.slice(0, 3_000_000)
        : name === "kernel-1"
          ? data.slice(3_000_000)
          : data;
    return new Response(body, {
      headers: {
        "Content-Type": images[key][2],
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    return new Response(
      "A verified lab component is temporarily unavailable.",
      { status: 503 },
    );
  }
}
