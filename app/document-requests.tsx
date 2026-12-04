"use client";

import { useEffect, useState } from "react";
import { Download, RefreshCw, Search } from "lucide-react";
import { arabicCountryName, arabicDocumentTitles } from "@/lib/document-arabic";
import type { DocumentKind, DocumentRequest } from "@/lib/document-types";
import { extraServices, type ServiceRequest } from "@/lib/buyer-services";

type ServiceHistory = Pick<ServiceRequest, "id" | "kind" | "subject" | "createdAt">;
const dateFormat = new Intl.DateTimeFormat("ar-MA", { dateStyle: "medium", timeZone: "Africa/Casablanca" });

export default function DocumentRequests({ onSessionExpired, initialKind = null }: { onSessionExpired: () => void; initialKind?: DocumentKind | null }) {
  const [documents, setDocuments] = useState<DocumentRequest[]>([]);
  const [services, setServices] = useState<ServiceHistory[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function load() {
    setLoading(true);
    setError("");
    try {
      const [documentResponse, serviceResponse] = await Promise.all([
        fetch("/api/documents", { cache: "no-store" }),
        initialKind ? null : fetch("/api/services?mine=1", { cache: "no-store" }),
      ]);
      if ([documentResponse, serviceResponse].some(response => response?.status === 401 || response?.status === 403)) {
        onSessionExpired();
        return;
      }
      if (!documentResponse.ok || (serviceResponse && !serviceResponse.ok)) throw new Error();
      const documentData = await documentResponse.json() as { requests: DocumentRequest[] };
      const serviceData = serviceResponse ? await serviceResponse.json() as { requests: ServiceHistory[] } : null;
      setDocuments(documentData.requests);
      setServices(serviceData?.requests ?? []);
    } catch {
      setError("تعذّر تحميل الطلبات. حاول مرة أخرى.");
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => { void load(); }, []);
  const filter = query.trim().toLocaleLowerCase();
  const rows = [
    ...documents.filter(item => !initialKind || item.kind === initialKind).map(item => ({
      id: item.id,
      createdAt: item.createdAt,
      title: item.contact.objet || arabicDocumentTitles[item.kind],
      category: arabicDocumentTitles[item.kind],
      reference: item.contact.reference,
      detail: arabicCountryName(item.contact.maitreOuvrage),
      search: item.contact.devisReference,
      status: item.hasPdf ? "الوثيقة متاحة" : item.status === "new" ? "تم تسجيل الطلب" : "قيد المعالجة",
      document: item,
    })),
    ...services.map(item => ({
      id: item.id,
      createdAt: item.createdAt,
      title: item.subject,
      category: extraServices[item.kind],
      reference: "",
      detail: "",
      search: "",
      status: "تم تسجيل الطلب",
      document: null,
    })),
  ].sort((a, b) => b.createdAt - a.createdAt);
  const visible = rows.filter(item => [item.title, item.category, item.id, item.reference, item.search]
    .some(value => value?.toLocaleLowerCase().includes(filter)));

  return <section className="document-history bdg-request-history">
    <div className="document-heading-row">
      <h2>{initialKind ? "سجل الوثائق" : "سجل الطلبات والوثائق"}</h2>
      <button type="button" className="secondary-button" disabled={loading} onClick={() => void load()}><RefreshCw size={16}/>تحديث</button>
    </div>
    <label className="bdg-history-search">
      <Search size={18} aria-hidden="true"/>
      <span className="sr-only">البحث بالعنوان أو المرجع</span>
      <input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="البحث بالعنوان أو المرجع" dir="auto"/>
    </label>
    {error ? <p className="form-error" role="alert">{error}</p> : loading ? <p role="status">جارٍ التحميل…</p> : !visible.length ?
      <p role="status">{rows.length ? "لا توجد نتائج مطابقة." : "لا توجد طلبات في هذا القسم."}</p> :
      <div className="document-request-list">
        {visible.map(item => <article className="document-request-row" key={item.id}>
          <div>
            <h3 dir="auto">{item.title}</h3>
            {item.title !== item.category && <p>{item.category}</p>}
            <p><bdi>{item.id}</bdi>{item.reference && item.reference !== item.id && <> · <bdi>{item.reference}</bdi></>}{item.detail && <> · {item.detail}</>}</p>
            <time dateTime={new Date(item.createdAt).toISOString()}>{dateFormat.format(item.createdAt)}</time>
            <span className="bdg-request-status" data-ready={item.document?.hasPdf || undefined}>{item.status}</span>
          </div>
          {item.document && <div className="document-row-actions">
            <a className="secondary-button" href={"/api/documents?receipt=" + item.id}><Download size={16}/>إشعار بالتوصل</a>
            {item.document.hasPdf && <a className="primary-button" href={"/api/documents?pdf=" + item.id}><Download size={16}/>تحميل الوثيقة</a>}
          </div>}
        </article>)}
      </div>}
  </section>;
}
