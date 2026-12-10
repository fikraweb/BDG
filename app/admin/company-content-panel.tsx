"use client";

import { contentServices } from "@/lib/buyer-services";
import { useState, type FormEvent } from "react";
import { BriefcaseBusiness, Pencil, Plus, RefreshCw } from "lucide-react";
import type { CompanyContentEntry, CompanyContentSection } from "@/lib/site-types";

export default function CompanyContentPanel({ section, entries, locked, onRefresh, onSave }: {
  section: CompanyContentSection;
  entries: CompanyContentEntry[];
  locked: boolean;
  onRefresh: () => void;
  onSave: (entry: CompanyContentEntry) => Promise<boolean>;
}) {
  const [draft, setDraft] = useState<CompanyContentEntry | null>(null);
  const title = contentServices[section];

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
        <button type="button" className="primary-button" disabled={locked || !!draft} onClick={() => setDraft({ id: crypto.randomUUID(), title: "", description: "", visible: true })}>
          <Plus size={16} aria-hidden="true"/>إضافة منشور
        </button>
      </div>
    </div>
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
