"use client";

import { useEffect, useRef, useState } from "react";
import { ImagePlus } from "lucide-react";
import { prepareImage } from "@/app/admin/access-promotion-panel";
import { accessCategoryImageUrl, accessFurnitureCategories } from "@/lib/access-furniture";

type ImagePanelProps = { token: string; onSessionExpired: () => void };

function CategoryGallery({ category: { slug, title }, token, onSessionExpired }: ImagePanelProps & {
  category: typeof accessFurnitureCategories[number];
}) {
  const uploadInput = useRef<HTMLInputElement>(null);
  const [items, setItems] = useState<string[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    void fetch(accessCategoryImageUrl(slug) + "?gallery=1", { signal: controller.signal })
      .then(async response => {
        if (!response.ok) throw new Error();
        const data = await response.json() as { items: string[] };
        if (!controller.signal.aborted) setItems(data.items);
      })
      .catch(() => { if (!controller.signal.aborted) setError("تعذّر تحميل صور القسم."); });
    return () => controller.abort();
  }, [slug]);

  async function save(item: string, file?: File, adding = false) {
    if (busy) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const image = file ? await prepareImage(file) : "";
      const response = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
        body: JSON.stringify({ action: "access-category-image-save", slug, item, image }),
      });
      if (response.status === 401 || response.status === 403) { onSessionExpired(); return; }
      if (!response.ok) throw new Error("تعذّر حفظ الصورة.");
      if (adding) setItems(previous => [...(previous ?? []), item]);
      else if (!file && item) setItems(previous => previous?.filter(id => id !== item) ?? []);
      setVersion(value => value + 1);
      setNotice(file ? "تم حفظ الصورة." : item ? "تم حذف الصورة." : "تمت استعادة الصورة الأصلية.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "تعذّر حفظ الصورة.");
    } finally {
      setBusy(false);
    }
  }

  return <section className="admin-panel">
    <div className="company-content-heading">
      <div className="admin-panel-heading"><h2>{title}</h2></div>
      <input ref={uploadInput} type="file" accept="image/jpeg,image/png,image/webp" hidden disabled={busy || items === null} onChange={event => {
        const file = event.currentTarget.files?.[0];
        event.currentTarget.value = "";
        if (file) void save(crypto.randomUUID(), file, true);
      }}/>
      <button type="button" className="secondary-button" disabled={busy || items === null} onClick={() => uploadInput.current?.click()}>
        <ImagePlus size={16} aria-hidden="true"/>{busy ? "جارٍ الحفظ…" : "إضافة صورة"}
      </button>
    </div>
    {notice && <p role="status">{notice}</p>}
    {error && <p role="alert">{error}</p>}
    {items !== null && <div className="bdg-admin-category-images">
      {["", ...items].map((item, index) => {
        const url = accessCategoryImageUrl(slug, item);
        return <section key={item}>
          <h3>الصورة {index + 1}</h3>
          <img src={url + (item ? "&" : "?") + "v=" + version} alt="" width={180} height={120}/>
          <label className="field">تغيير الصورة
            <input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={event => {
              const file = event.currentTarget.files?.[0];
              event.currentTarget.value = "";
              if (file) void save(item, file);
            }}/>
          </label>
          <button type="button" className="secondary-button" disabled={busy} onClick={() => void save(item)}>{item ? "حذف الصورة" : "استعادة الصورة الأصلية"}</button>
        </section>;
      })}
    </div>}
  </section>;
}


export default function AccessCategoryImagesPanel(props: ImagePanelProps) {
  return <>{accessFurnitureCategories.map(category => <CategoryGallery key={category.slug} category={category} {...props}/>)}</>;
}
