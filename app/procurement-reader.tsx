/// <reference types="vite/client" />
"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Download, FileText, ZoomIn, ZoomOut } from "lucide-react";
import type { PDFDocumentProxy, PDFDocumentLoadingTask, RenderTask } from "pdfjs-dist";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";

const pdfUrl = "/documents/marches-publics-maroc.pdf";

export default function ProcurementReader() {
  const [document, setDocument] = useState<PDFDocumentProxy | null>(null);
  const [page, setPage] = useState(1);
  const [pageInput, setPageInput] = useState("1");
  const [zoom, setZoom] = useState(100);
  const [width, setWidth] = useState(0);
  const [error, setError] = useState("");
  const [rendered, setRendered] = useState("");
  const scrollArea = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const pageCount = document?.numPages ?? 0;
  const renderKey = `${page}:${zoom}:${width}`;

  useEffect(() => {
    let disposed = false;
    let task: PDFDocumentLoadingTask | undefined;
    void import("pdfjs-dist").then(async pdf => {
      if (disposed) return;
      pdf.GlobalWorkerOptions.workerSrc = workerUrl;
      task = pdf.getDocument({ url: pdfUrl, useSystemFonts: true, isEvalSupported: false });
      const loaded = await task.promise;
      if (!disposed) setDocument(loaded);
    }).catch(() => {
      if (!disposed) setError("Le document n’a pas pu être chargé.");
    });
    return () => {
      disposed = true;
      void task?.destroy().catch(() => {});
    };
  }, []);

  useEffect(() => {
    const area = scrollArea.current;
    if (!area) return;
    const measure = () => setWidth(Math.max(1, area.clientWidth - 24));
    const observer = new ResizeObserver(measure);
    observer.observe(area);
    measure();
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!document || !width || !canvas.current) return;
    const target = canvas.current;
    let disposed = false;
    let task: RenderTask | undefined;
    void document.getPage(page).then(pdfPage => {
      if (disposed) return;
      const natural = pdfPage.getViewport({ scale: 1 });
      const viewport = pdfPage.getViewport({ scale: Math.min(width, 1060) / natural.width * zoom / 100 });
      const density = Math.min(window.devicePixelRatio || 1, 2);
      target.width = Math.ceil(viewport.width * density);
      target.height = Math.ceil(viewport.height * density);
      target.style.width = `${Math.ceil(viewport.width)}px`;
      target.style.height = `${Math.ceil(viewport.height)}px`;
      task = pdfPage.render({ canvas: target, viewport, transform: [density, 0, 0, density, 0, 0] });
      return task.promise.then(() => {
        if (!disposed) setRendered(renderKey);
      });
    }).catch(() => {
      if (!disposed) setError("Cette page n’a pas pu être affichée. Vous pouvez télécharger le PDF.");
    });
    return () => {
      disposed = true;
      task?.cancel();
    };
  }, [document, page, width, zoom, renderKey]);

  function goTo(next: number) {
    if (!pageCount || !Number.isInteger(next) || next < 1 || next > pageCount) {
      setPageInput(String(page));
      return;
    }
    setPage(next);
    setPageInput(String(next));
    setError("");
    scrollArea.current?.scrollTo(0, 0);
  }

  return <section className="procurement-reader" aria-labelledby="procurement-pdf-title">
    <header className="procurement-reader-heading">
      <div className="procurement-reader-title">
        <FileText size={22} aria-hidden="true"/>
        <div>
          <h2 id="procurement-pdf-title" lang="ar" dir="rtl">الصفقات العمومية</h2>
          <p>Document complet en arabe · Décret n° 2.22.431{pageCount ? ` · ${pageCount} pages` : ""}</p>
        </div>
      </div>
      <a href={pdfUrl} download className="procurement-download"><Download size={16} aria-hidden="true"/>Télécharger le PDF</a>
    </header>
    <div className="procurement-reader-toolbar">
      <form onSubmit={event => { event.preventDefault(); goTo(Number(pageInput)); }}>
        <button type="button" aria-label="Page précédente" disabled={page <= 1} onClick={() => goTo(page - 1)}><ChevronLeft size={20}/></button>
        <label>Page <input type="number" min={1} max={pageCount || 1} value={pageInput} disabled={!pageCount} onChange={event => setPageInput(event.target.value)}/></label>
        {pageCount > 0 && <span>sur {pageCount}</span>}
        <button type="submit" disabled={!pageCount}>Aller</button>
        <button type="button" aria-label="Page suivante" disabled={!pageCount || page >= pageCount} onClick={() => goTo(page + 1)}><ChevronRight size={20}/></button>
      </form>
      <div className="procurement-zoom">
        <button type="button" aria-label="Réduire le zoom" disabled={!pageCount || zoom <= 75} onClick={() => setZoom(zoom - 25)}><ZoomOut size={19}/></button>
        <span aria-live="polite">{zoom} %</span>
        <button type="button" aria-label="Augmenter le zoom" disabled={!pageCount || zoom >= 200} onClick={() => setZoom(zoom + 25)}><ZoomIn size={19}/></button>
      </div>
    </div>
    <div className="procurement-reader-scroll" ref={scrollArea} tabIndex={0} aria-label="Aperçu du document">
      {error && <p className="procurement-reader-status" role="alert">{error}</p>}
      {!error && rendered !== renderKey && <p className="procurement-reader-status" role="status">Chargement de la page…</p>}
      <canvas ref={canvas} className={rendered === renderKey && !error ? undefined : "procurement-page-pending"} role="img" aria-label={`Page ${page} du document`}/>
    </div>
  </section>;
}
