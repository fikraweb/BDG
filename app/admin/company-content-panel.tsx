"use client";

import { contentServices } from "@/lib/buyer-services";
import { useRef, useState, type FormEvent } from "react";
import { BriefcaseBusiness, ImagePlus, Pencil, Plus, RefreshCw } from "lucide-react";
import { prepareImage } from "@/app/admin/access-promotion-panel";
import type { CompanyContentEntry, CompanyContentSection } from "@/lib/site-types";

export default function CompanyContentPanel({ section, entries, locked, token, onSessionExpired, onRefresh, onSave }: {
  section: CompanyContentSection;
  entries: CompanyContentEntry[];
  locked: boolean;
  token: string;
  onSessionExpired: () => void;
  onRefresh: () => void;
  onSave: (entry: CompanyContentEntry) => Promise<boolean>;
}) {
  const [draft, setDraft] = useState<CompanyContentEntry | null>(null);
  const title = contentServices[section];
  const input = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [imageStatus, setImageStatus] = useState<{ error: boolean; message: string } | null>(null);

  async function addImage(file: File) {
    setUploading(true);
    setImageStatus(null);
    try {
      const image = await prepareImage(file);
      const response = await fetch("/api/company-category-image/" + section, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
        body: JSON.stringify({ image }),
      });
      if (response.status === 401 || response.status === 403) onSessionExpired();
      if (!response.ok) throw new Error("تعذّر حفظ الصورة.");
      setImageStatus({ error: false, message: "تمت إضافة الصورة إلى معرض القسم." });
    } catch (reason) {
      setImageStatus({ error: true, message: reason instanceof Error ? reason.message : "تعذّر حفظ الصورة." });
    } finally {
      setUploading(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (draft && await onSave(draft)) setDraft(null);
  }

  return <section className="admin-panel">
    <div className="company-content-heading">
      <div className="admin-panel-heading">
        <h2>{title}</h2>
        <p>انشر المحتوى الذي تريد إظهاره للمستخدمين.</p>
      </div>
      <div className="company-content-actions">
        <button type="button" className="secondary-button" disabled={locked} onClick={onRefresh}><RefreshCw size={16} aria-hidden="true"/>تحديث</button>
        <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" hidden disabled={locked || uploading} onChange={event => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = "";
          if (file) void addImage(file);
        }}/>
        <button type="button" className="secondary-button" disabled={locked || uploading} onClick={() => input.current?.click()}>
          <ImagePlus size={16} aria-hidden="true"/>{uploading ? "جارٍ حفظ الصورة…" : "إضافة صورة"}
        </button>
        <button type="button" className="primary-button" disabled={locked || !!draft} onClick={() => setDraft({ id: crypto.randomUUID(), title: "", description: "", visible: true })}>
          <Plus size={16} aria-hidden="true"/>إضافة منشور
        </button>
      </div>
    </div>
    {imageStatus && <p role={imageStatus.error ? "alert" : "status"}>{imageStatus.message}</p>}
    {draft && <form className="company-content-editor" onSubmit={submit}>
      <fieldset className="admin-fields" disabled={locked}>
        <label className="field admin-full">العنوان
          <input value={draft.title} required maxLength={120} onChange={event => setDraft({ ...draft, title: event.target.value })}/>
        </label>
        <label className="field admin-full">المحتوى
          <textarea value={draft.description} required maxLength={1500} rows={4} onChange={event => setDraft({ ...draft, description: event.target.value })}/>
        </label>
        <label className="company-content-visibility admin-full"><input type="checkbox" checked={draft.visible} onChange={event => setDraft({ ...draft, visible: event.target.checked })}/>إظهار للمستخدمين</label>
        <div className="company-content-actions admin-full">
          <button type="submit" className="primary-button">حفظ</button>
          <button type="button" className="secondary-button" onClick={() => setDraft(null)}>إلغاء</button>
        </div>
      </fieldset>
    </form>}
    {entries.length ? <ul className="company-content-list">
      {entries.map(entry => <li key={entry.id}>
        <div><h3>{entry.title}</h3><p>{entry.description}</p><small>{entry.visible ? "ظاهر" : "مخفي"}</small></div>
        <button type="button" className="secondary-button" disabled={locked || !!draft} onClick={() => setDraft(entry)}><Pencil size={15} aria-hidden="true"/>تعديل</button>
      </li>)}
    </ul> : !draft && <div className="company-content-empty">
      <BriefcaseBusiness size={27} aria-hidden="true"/>
      <p>لا توجد منشورات بعد.</p>
    </div>}
  </section>;
}
