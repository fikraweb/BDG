import { readSettings } from "@/lib/site-store";

export const dynamic = "force-dynamic";

export async function GET() {
  const { accessPromotion } = await readSettings();
  if (!accessPromotion.enabled || !accessPromotion.image) {
    return new Response(null, { status: 404, headers: { "Cache-Control": "no-store" } });
  }
  const binary = atob(accessPromotion.image.slice("data:image/jpeg;base64,".length));
  const bytes = Uint8Array.from(binary, byte => byte.charCodeAt(0));
  return new Response(bytes, { headers: {
    "Content-Type": "image/jpeg",
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "public, max-age=60",
  } });
}
