"use client";
import { useEffect, useState } from "react";
import { Download, RefreshCw } from "lucide-react";
import { arabicCountryName, arabicDocumentTitles } from "@/lib/document-arabic";
import type { DocumentKind, DocumentRequest } from "@/lib/document-types";

export default function DocumentRequests({ onSessionExpired, initialKind = null }: { onSessionExpired: () => void; initialKind?: DocumentKind | null }) {
  const [requests, setRequests] = useState<DocumentRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  async function load() {
    setLoading(true); setError("");
    try {
      const response = await fetch("/api/documents", { cache: "no-store" });
      if (response.status === 401 || response.status === 403) { onSessionExpired(); return; }
      if (!response.ok) throw new Error();
      const data = await response.json() as { requests: DocumentRequest[] };
      setRequests(data.requests);
    } catch { setError("تعذّر تحميل الوثائق. حاول مرة أخرى."); }
    finally { setLoading(false); }
  }
  useEffect(() => { void load(); }, []);
  const visible = requests.filter(request => !initialKind || request.kind === initialKind);
  return <section className="document-history">
    <div className="document-heading-row"><h2>سجل الوثائق</h2><button type="button" className="secondary-button" disabled={loading} onClick={() => void load()}><RefreshCw size={16}/>تحديث</button></div>
    {error ? <p className="form-error" role="alert">{error}</p> : loading ? <p role="status">جارٍ التحميل…</p> : !visible.length ? <p>لا توجد وثائق في هذا القسم.</p> :
      <div className="document-request-list">{visible.map(request => <article className="document-request-row" key={request.id}>
        <div><h3>{arabicDocumentTitles[request.kind]}</h3><strong><bdi>{request.id}</bdi></strong><p><bdi>{request.contact.reference}</bdi> · {arabicCountryName(request.contact.maitreOuvrage)}</p></div>
        <div className="document-row-actions">
          <a className="secondary-button" href={"/api/documents?receipt=" + request.id}><Download size={16}/>إشعار بالتوصل</a>
          {request.hasPdf && <a className="primary-button" href={"/api/documents?pdf=" + request.id}><Download size={16}/>تحميل الوثيقة</a>}
        </div>
      </article>)}</div>}
  </section>;
}
