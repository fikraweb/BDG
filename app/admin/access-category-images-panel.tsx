"use client";

import { useState } from "react";
import { prepareImage } from "@/app/admin/access-promotion-panel";
import { accessCategoryImageUrl, accessFurnitureCategories } from "@/lib/access-furniture";

export default function AccessCategoryImagesPanel({ token, onSessionExpired }: { token: string; onSessionExpired: () => void }) {
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [previewVersion, setPreviewVersion] = useState<Record<string, number>>({});

  async function save(slug: string, file?: File) {
    if (busy) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const image = file ? await prepareImage(file) : "";
      const response = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
        body: JSON.stringify({ action: "access-category-image-save", slug, image }),
      });
      if (response.status === 401 || response.status === 403) { onSessionExpired(); return; }
      if (!response.ok) throw new Error("تعذّر حفظ الصورة.");
      setPreviewVersion(previous => ({ ...previous, [slug]: Date.now() }));
      setNotice(file ? "تم حفظ صورة القسم." : "تمت استعادة الصورة الأصلية.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "تعذّر حفظ الصورة.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="admin-panel">
      <div className="admin-panel-heading"><h2>صور أقسام الموقع</h2><p>تُعرض الصورة المحفوظة في الصفحة العمومية للقسم.</p></div>
      {notice && <p role="status">{notice}</p>}
      {error && <p role="alert">{error}</p>}
      <div className="bdg-admin-category-images">
        {accessFurnitureCategories.map(({ slug, title }) => (
          <section key={slug}>
            <h3>{title}</h3>
            <img src={accessCategoryImageUrl(slug) + "?v=" + (previewVersion[slug] ?? 0)} alt="" width={180} height={120}/>
            <label className="field">تغيير الصورة
              <input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={event => {
                const file = event.currentTarget.files?.[0];
                event.currentTarget.value = "";
                if (file) void save(slug, file);
              }}/>
            </label>
            <button type="button" className="secondary-button" disabled={busy} onClick={() => void save(slug)}>استعادة الصورة الأصلية</button>
          </section>
        ))}
      </div>
    </section>
  );
}
