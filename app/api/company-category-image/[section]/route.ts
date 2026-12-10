import { isCategoryGalleryItem, listAccessGalleryItems, readAccessCategoryImage } from "@/lib/access-category-store";
import { adminFailure } from "@/lib/admin-auth";
import { contentServices } from "@/lib/buyer-services";
import { ApiError, session } from "@/lib/server";

export const dynamic = "force-dynamic";
type Context = { params: Promise<{ section: string }> };
const headers = { "Cache-Control": "private, no-store" };

export async function GET(request: Request, { params }: Context) {
  try {
    await session(request, true);
    const { section } = await params;
    if (!Object.hasOwn(contentServices, section)) throw new ApiError("القسم غير موجود.", 404);
    const item = new URL(request.url).searchParams.get("image");
    if (item === null) return Response.json({ items: await listAccessGalleryItems(section, "company") }, { headers });
    if (!isCategoryGalleryItem(item)) throw new ApiError("الصورة غير موجودة.", 404);
    const image = await readAccessCategoryImage(section, item, "company");
    if (!image) throw new ApiError("الصورة غير موجودة.", 404);
    const bytes = Uint8Array.from(atob(image.slice("data:image/jpeg;base64,".length)), character => character.charCodeAt(0));
    return new Response(bytes, { headers: { ...headers, "Content-Type": "image/jpeg", "X-Content-Type-Options": "nosniff" } });
  } catch (error) { return adminFailure(error); }
}

