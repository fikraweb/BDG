"use client";

import { useState } from "react";
import { Download } from "lucide-react";

export default function CategoryImagePdf({ src, filename }: { src: string; filename: string }) {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function download() {
    if (busy) return;
    setBusy(true);
    setFailed(false);
    try {
      const [response, { PDFDocument }] = await Promise.all([fetch(src), import("pdf-lib")]);
      if (!response.ok) throw new Error("Image unavailable");

      const image = await createImageBitmap(await response.blob());
      const canvas = document.createElement("canvas");
      canvas.width = image.width;
      canvas.height = image.height;
      try {
        const context = canvas.getContext("2d", { alpha: false });
        if (!context) throw new Error("Canvas unavailable");
        context.fillStyle = "#ffffff";
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.drawImage(image, 0, 0);
      } finally {
        image.close();
      }

      const pdf = await PDFDocument.create();
      const picture = await pdf.embedJpg(canvas.toDataURL("image/jpeg", .94));
      const page = pdf.addPage(picture.width > picture.height ? [841.89, 595.28] : [595.28, 841.89]);
      const { width, height } = page.getSize();
      const size = picture.scaleToFit(width - 48, height - 48);
      page.drawImage(picture, { x: (width - size.width) / 2, y: (height - size.height) / 2, ...size });

      const url = URL.createObjectURL(new Blob([new Uint8Array(await pdf.save())], { type: "application/pdf" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = filename + ".pdf";
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 30000);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  return <>
    <button type="button" className="bdg-category-pdf" disabled={busy} onClick={() => void download()}>
      <Download size={15} aria-hidden="true"/>{busy ? "جارٍ التحضير…" : "تحميل PDF"}
    </button>
    {failed && <small role="alert">تعذّر تحميل PDF.</small>}
  </>;
}
