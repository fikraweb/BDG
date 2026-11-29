"use client";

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
  const references = section === "references";
  const title = references ? "Références de la société" : "Autres services";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (draft && await onSave(draft)) setDraft(null);
  }

  return <section className="admin-panel">
    <div className="company-content-heading">
      <div className="admin-panel-heading">
        <h2>{title}</h2>
        <p>{references ? "Présentez vos projets et réalisations." : "Présentez les autres prestations de votre société."} Seules les entrées visibles apparaissent aux clients.</p>
      </div>
      <div className="company-content-actions">
        <button type="button" className="secondary-button" disabled={locked} onClick={onRefresh}><RefreshCw size={16} aria-hidden="true"/>Actualiser</button>
        <button type="button" className="primary-button" disabled={locked || !!draft} onClick={() => setDraft({ id: crypto.randomUUID(), title: "", description: "", visible: true })}>
          <Plus size={16} aria-hidden="true"/>{references ? "Ajouter une référence" : "Ajouter un service"}
        </button>
      </div>
    </div>
    {draft && <form className="company-content-editor" onSubmit={submit}>
      <fieldset className="admin-fields" disabled={locked}>
        <label className="field admin-full">{references ? "Nom du projet ou de la référence" : "Nom du service"}
          <input value={draft.title} required maxLength={120} onChange={event => setDraft({ ...draft, title: event.target.value })}/>
        </label>
        <label className="field admin-full">Description
          <textarea value={draft.description} required maxLength={1500} rows={4} onChange={event => setDraft({ ...draft, description: event.target.value })}/>
        </label>
        <label className="company-content-visibility admin-full"><input type="checkbox" checked={draft.visible} onChange={event => setDraft({ ...draft, visible: event.target.checked })}/>Visible pour les clients</label>
        <div className="company-content-actions admin-full">
          <button type="submit" className="primary-button">Enregistrer</button>
          <button type="button" className="secondary-button" onClick={() => setDraft(null)}>Annuler</button>
        </div>
      </fieldset>
    </form>}
    {entries.length ? <ul className="company-content-list">
      {entries.map(entry => <li key={entry.id}>
        <div><h3>{entry.title}</h3><p>{entry.description}</p><small>{entry.visible ? "Visible" : "Masqué"}</small></div>
        <button type="button" className="secondary-button" disabled={locked || !!draft} onClick={() => setDraft(entry)}><Pencil size={15} aria-hidden="true"/>Modifier</button>
      </li>)}
    </ul> : !draft && <div className="company-content-empty">
      <BriefcaseBusiness size={27} aria-hidden="true"/>
      <p>{references ? "Aucune référence ajoutée." : "Aucun service ajouté."}</p>
    </div>}
  </section>;
}
