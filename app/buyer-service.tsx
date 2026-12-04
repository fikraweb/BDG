"use client";

import CountrySelect from "@/app/country-select";
import { useRef, useState, type FormEvent } from "react";
import { type ExtraService, type ServiceRequestKind, isServiceRequestKind } from "@/lib/buyer-services";
import { FileText, Send } from "lucide-react";
import QuranReader from "@/app/quran-reader";
import type { CompanyContent, CompanyContentEntry } from "@/lib/site-types";

function ServiceRequestForm({ kind, maitreOuvrage }: { kind: ServiceRequestKind; maitreOuvrage: string }) {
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
      setError((error as Error).message || "تعذّر تسجيل الطلب.");
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  const project = kind !== "echanges";
  return <form className="form-section buyer-service-form" onSubmit={submit} onChange={() => { key.current = null; setReference(""); }}>
    <fieldset disabled={busy}>
      {project && <>
        <label className="field">البلد<CountrySelect name="maitreOuvrage" defaultValue={maitreOuvrage} language="ar"/></label>
        <label className="field">القطاع المعني<input name="sector" required maxLength={160}/></label>
      </>}
      <label className="field">عنوان الطلب<input name="subject" required maxLength={160}/></label>
      {project && kind !== "livraison" && <label className="field">الميزانية المقترحة بالدرهم المغربي
        <input name="montant" required inputMode="decimal" maxLength={32}/>
      </label>}
      <label className="field">{project ? "رسالة الطلب" : "الرسالة"}
        <textarea name="message" rows={6} required maxLength={3000} placeholder={project ? "اشرح بالتفصيل ما تطلبه." : undefined}/>
      </label>
      <button className="primary-button" type="submit"><Send size={18} aria-hidden="true"/>{busy ? "جارٍ الإرسال…" : "إرسال الطلب"}</button>
    </fieldset>
    {reference && <p role="status">تم تسجيل الطلب · <bdi>{reference}</bdi></p>}
    {error && <p className="form-error" role="alert">{error}</p>}
  </form>;
}

function PublishedContent({ entries }: { entries: CompanyContentEntry[] }) {
  return <div className="buyer-published-content">
    {entries.map(entry => <article className="form-section bdg-publication-card" key={entry.id}>
      <h2>{entry.title}</h2>
      <p>{entry.description}</p>
    </article>)}
  </div>;
}

export default function BuyerService({ service, content, maitreOuvrage }: { service: ExtraService; content: CompanyContent; maitreOuvrage: string }) {
  if (isServiceRequestKind(service)) return <ServiceRequestForm key={service} kind={service} maitreOuvrage={maitreOuvrage}/>;
  if (service === "reglementation") return <QuranReader/>;
  const entries = content[service === "autres" ? "otherServices" : service];
  return entries.length ? <PublishedContent entries={entries}/> : <div className="form-section bdg-service-empty"><FileText size={30} aria-hidden="true"/><p>لا توجد منشورات في هذا القسم حالياً.</p></div>;
}
