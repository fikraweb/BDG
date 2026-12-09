import { findAccessCategory } from "@/lib/access-furniture";
import { promotionImageLimit } from "@/lib/access-promotion";
import { ApiError, db } from "@/lib/server";

export async function readAccessCategoryImage(slug: string) {
  const row = await db().prepare("SELECT value FROM site_settings WHERE id = ?")
    .bind("access-category-image:" + slug).first<{ value: string }>();
  return row?.value;
}

export async function saveAccessCategoryImage(body: Record<string, unknown>) {
  const category = findAccessCategory(body.slug);
  const { image } = body;
  if (!category || typeof image !== "string" || image.length > promotionImageLimit) {
    throw new ApiError("الصورة أو القسم غير صالح.");
  }
  const id = "access-category-image:" + category.slug;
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
