"use client";

import CountrySelect from "@/app/country-select";
import { useRef, useState, type FormEvent } from "react";
import { type ExtraService, isServiceRequestKind } from "@/lib/buyer-services";
import { Send } from "lucide-react";
import ProcurementReader from "@/app/procurement-reader";
import type { CompanyContent, CompanyContentEntry } from "@/lib/site-types";
import type { Company } from "@/lib/company";

function ServiceRequestForm({ kind, maitreOuvrage }: { kind: "caution" | "echanges" | "autres"; maitreOuvrage: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [reference, setReference] = useState("");
  const key = useRef<string | null>(null);
  const pending = useRef(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current) return;
    const form = event.currentTarget;
    pending.current = true;
    setBusy(true);
    setError("");
    setReference("");
    key.current ??= crypto.randomUUID();
    try {
      const response = await fetch("/api/services", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...Object.fromEntries(new FormData(form)), kind, key: key.current }),
      });
      const data = await response.json() as { error?: string; reference: string };
      if (!response.ok) throw new Error(data.error);
      setReference(data.reference);
      form.reset();
      key.current = null;
    } catch (error) {
      setError((error as Error).message || "Impossible d’enregistrer la demande.");
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  const caution = kind === "caution";
  return <form className={`form-section buyer-service-form${caution ? " buyer-caution-form" : ""}`} onSubmit={submit} onChange={() => { key.current = null; setReference(""); }}>
    {kind === "echanges" && <p>Indiquez le sujet de l’échange. Votre message est transmis à l’équipe BDG, qui peut vous recontacter.</p>}
    <fieldset disabled={busy}>
      {caution ? <>
        <label className="field">Pays
          <CountrySelect name="maitreOuvrage" defaultValue={maitreOuvrage}/>
        </label>
        <label className="field">Référence du devis
          <input name="devisReference" required maxLength={100} placeholder="Ex. : BDG 5/2026"/>
        </label>
        <label className="field">Objet de la prestation
          <textarea name="objet" rows={3} required maxLength={1000} placeholder="Ex. : Fourniture et installation de mobilier de bureaux"/>
        </label>
        <label className="field">Montant de la caution (MAD)
          <input name="montant" required inputMode="decimal" maxLength={32} placeholder="Ex. : 5000" aria-describedby="caution-amount-note"/>
          <small className="field-note" id="caution-amount-note">Montant en dirhams marocains.</small>
        </label>
      </> : <>
        <label className="field">Objet<input name="subject" required maxLength={160}/></label>
        <label className="field">Message<textarea name="message" rows={5} required maxLength={3000}/></label>
      </>}
      <button className="primary-button" type="submit">{caution && <Send size={18} aria-hidden="true"/>}{busy ? "Enregistrement…" : caution ? "Envoyer ma demande" : "Envoyer la demande"}</button>
    </fieldset>
    {reference && <p role="status">Demande enregistrée · {reference}</p>}
    {error && <p className="form-error" role="alert">{error}</p>}
  </form>;
}

function PublishedContent({ entries }: { entries: CompanyContentEntry[] }) {
  return <div className="buyer-published-content">
    {entries.map(entry => <article className="form-section" key={entry.id}>
      <h2>{entry.title}</h2>
      <p>{entry.description}</p>
    </article>)}
  </div>;
}

export default function BuyerService({ service, company, content, maitreOuvrage }: { service: ExtraService; company: Company; content: CompanyContent; maitreOuvrage: string }) {
  if (service === "autres") return <>
    {!!content.otherServices.length && <PublishedContent entries={content.otherServices}/>}
    <ServiceRequestForm key={service} kind={service} maitreOuvrage={maitreOuvrage}/>
  </>;
  if (isServiceRequestKind(service)) return <ServiceRequestForm key={service} kind={service} maitreOuvrage={maitreOuvrage}/>;
  if (service === "reglementation") return <>
    <ProcurementReader/>
    <section className="form-section buyer-service-form procurement-sources">
      <h2>Sources officielles</h2>
      <ul>
        <li><a href="https://www.marchespublics.gov.ma/" target="_blank" rel="noreferrer">Portail marocain des marchés publics</a></li>
        <li><a href="https://www.sgg.gov.ma/BulletinOfficiel.aspx" target="_blank" rel="noreferrer">Bulletin officiel · Secrétariat général du gouvernement</a></li>
      </ul>
    </section>
  </>;

  const fields = [
    ["Société", company.name],
    ["ICE", company.ice],
    ["Adresse", company.address],
    ["Téléphone", company.phone],
  ].filter(([, value]) => value);
  return <>
   {!!content.references.length && <PublishedContent entries={content.references}/>}
   <section className="form-section buyer-service-form">
    <h2>Informations sur la société</h2>
    <dl>{fields.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
    {!content.references.length && <p>Aucune référence de projet publiée pour le moment.</p>}
   </section>
  </>;
}
