import { findAccessCategory } from "@/lib/access-furniture";
import { isCategoryGalleryItem, listAccessGalleryItems, readAccessCategoryImage } from "@/lib/access-category-store";

export const dynamic = "force-dynamic";

export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const category = findAccessCategory((await params).slug);
  if (!category) return new Response(null, { status: 404 });
  const query = new URL(request.url).searchParams;
  if (query.get("gallery") === "1") {
    return Response.json({ items: await listAccessGalleryItems(category.slug) }, { headers: { "Cache-Control": "no-store" } });
  }
  const item = query.get("image") ?? "";
  if (item && !isCategoryGalleryItem(item)) return new Response(null, { status: 404 });
  const image = await readAccessCategoryImage(category.slug, item);
  if (!image && item) return new Response(null, { status: 404, headers: { "Cache-Control": "no-store" } });
  if (!image) {
    return new Response(null, { status: 307, headers: {
      Location: new URL(category.image, request.url).href,
      "Cache-Control": "no-store",
    } });
  }
  const bytes = Uint8Array.from(atob(image.slice("data:image/jpeg;base64,".length)), byte => byte.charCodeAt(0));
  return new Response(bytes, { headers: {
    "Content-Type": "image/jpeg",
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "no-store",
  } });
}
