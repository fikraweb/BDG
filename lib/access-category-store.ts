import { contentServices } from "@/lib/buyer-services";
import { findAccessCategory } from "@/lib/access-furniture";
import { promotionImageLimit } from "@/lib/access-promotion";
import { ApiError, db } from "@/lib/server";

type GalleryScope = "access" | "company";

function imageKey(slug: string, item: string, scope: GalleryScope) {
  return scope + "-category-image:" + slug + (item ? ":" + item : "");
}

export function isCategoryGalleryItem(value: unknown): value is string {
  return typeof value === "string" && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(value);
}

export async function listAccessGalleryItems(slug: string, scope: GalleryScope = "access") {
  const prefix = imageKey(slug, "", scope) + ":";
  const result = await db().prepare("SELECT id FROM site_settings WHERE id LIKE ? ORDER BY updated_at, id")
    .bind(prefix + "%").all<{ id: string }>();
  return result.results.map(({id}) => id.slice(prefix.length)).filter(isCategoryGalleryItem);
}

export async function readAccessCategoryImage(slug: string, item = "", scope: GalleryScope = "access") {
  const row = await db().prepare("SELECT value FROM site_settings WHERE id = ?")
    .bind(imageKey(slug, item, scope)).first<{ value: string }>();
  return row?.value;
}

export async function saveAccessCategoryImage(body: Record<string, unknown>, scope: GalleryScope = "access") {
  const slug = scope === "access" ? findAccessCategory(body.slug)?.slug :
    typeof body.slug === "string" && Object.hasOwn(contentServices, body.slug) ? body.slug : undefined;
  const { image } = body;
  if (!slug || typeof image !== "string" || image.length > promotionImageLimit) {
    throw new ApiError("الصورة أو القسم غير صالح.");
  }
  const item = body.item ?? "";
  if (item !== "" && !isCategoryGalleryItem(item)) throw new ApiError("معرّف الصورة غير صالح.");
  const id = imageKey(slug, item, scope);
  if (!image) {
    await db().prepare("DELETE FROM site_settings WHERE id = ?").bind(id).run();
    return;
  }
  const pattern = /^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/;
  try {
    if (!pattern.test(image) || !atob(image.slice("data:image/jpeg;base64,".length)).endsWith("\xff\xd9")) throw new Error();
  } catch {
    throw new ApiError("الصورة غير صالحة.");
  }
  await db().prepare(
    `INSERT INTO site_settings (id,value,revision,updated_at) VALUES (?,?,1,?)
     ON CONFLICT(id) DO UPDATE SET value=excluded.value,revision=site_settings.revision+1,updated_at=excluded.updated_at`,
  ).bind(id, image, Date.now()).run();
}
