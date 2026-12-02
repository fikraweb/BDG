import { arabicAmountInWords, arabicCountryName, arabicDocumentTitles } from "@/lib/document-arabic";
import { drawPdfText, pdfTextWidth } from "@/lib/pdf-text";
import type { PdfCompany } from "@/lib/pdf-company";
import { PDFDocument, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import { regularFont, boldFont } from "@/lib/pdf-fonts";
import { drawPdfCountry, drawPdfDecoration, drawPdfSignature, drawPdfPanel, drawPdfTitle, pdfGold, pdfGreen, embedCountryFlag, embedPdfMarks, pdfSignatureHeight } from "@/lib/pdf-decoration";
import { money } from "@/lib/catalog";
import { procurementLabel } from "@/lib/procurement";
import { isStatementDocument, documentLabel, documentTotals, amountInWords, type DocumentRequest, type IssuedDocument } from "@/lib/document-types";
import { documentFooterLayout, drawDocumentFooters } from "@/lib/document-footer";

const bytes = (value: string) => Uint8Array.from(atob(value), c => c.charCodeAt(0));
const W = 595.28, H = 841.89, L = 36, R = W - 36, WIDTH = R - L;
const navy = rgb(.07, .22, .17), accent = rgb(.14, .42, .47), muted = rgb(.35, .43, .49), line = rgb(.79, .84, .88), pale = rgb(.94, .97, .94), white = rgb(1, 1, 1);
export async function createBusinessPdf(request: DocumentRequest, company: PdfCompany, issued?: IssuedDocument) {
  const pdf = await PDFDocument.create(); pdf.registerFontkit(fontkit);
  // Full fonts keep independent Worker requests safe; disabling ligatures also
  // keeps document references and legal details searchable in the PDF text.
  const regular = await pdf.embedFont(bytes(regularFont), { subset: false, features: { liga: false } });
  const bold = await pdf.embedFont(bytes(boldFont), { subset: false, features: { liga: false } });
  const marks = await embedPdfMarks(pdf);
  const draft = issued?.draft, contact = draft?.contact || request.contact;
  const rtl = draft?.language === "ar";
  const t = (fr: string, ar: string) => rtl ? ar : fr;
  const formatMoney = (amount: number) => rtl ? new Intl.NumberFormat("ar-MA", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(amount) + " د.م." : money(amount);
  const flag = await embedCountryFlag(pdf, contact.maitreOuvrage);
  const market = !!issued && request.kind === "facture" && contact.procurementType === "marches";
  const title = market ? t("BORDEREAU DES PRIX – DÉTAIL ESTIMATIF", "جدول الأثمان والتفصيل التقديري") : issued ? t(documentLabel(request.kind).toUpperCase(), arabicDocumentTitles[request.kind]) : t("ACCUSÉ DE RÉCEPTION", "إشعار بالتوصل");
  const reference = draft?.number || request.id;
  const date = draft ? draft.date.split("-").reverse().join("/") : new Intl.DateTimeFormat("fr-MA", { dateStyle: "short", timeZone: "Africa/Casablanca" }).format(request.createdAt);
  pdf.setLanguage(rtl ? "ar" : "fr");
  pdf.setTitle(title + " · " + reference); pdf.setAuthor(company.name);
  pdf.setCreationDate(new Date(issued?.createdAt || request.createdAt)); pdf.setModificationDate(new Date(issued?.createdAt || request.createdAt));
  const bottom = documentFooterLayout(regular, W).bottom;
  let page!: PDFPage, y = 0, contentTop = 0;
  function draw(text: string, x: number, top: number, size = 10, font = regular, color = navy) {
    const clean = text.replace(/[\r\t\u0000-\u0008]/g, " ");
    drawPdfText(page, clean, { x: rtl ? W - x - pdfTextWidth(clean, font, size, rtl) : x, y: top - size, size, font, color }, rtl);
  }
  function wrap(text: string, width: number, font: PDFFont = regular, size = 10) {
    const output: string[] = [];
    for (const para of text.split(/\r?\n/)) {
      let row = "";
      for (const word of para.split(/\s+/).filter(Boolean)) {
        const next = row ? row + " " + word : word;
        if (pdfTextWidth(next, font, size, rtl) <= width) { row = next; continue; }
        if (row) { output.push(row); row = ""; }
        for (const char of Array.from(word)) { if (row && pdfTextWidth(row + char, font, size, rtl) > width) { output.push(row); row = ""; } row += char; }
      }
      output.push(row || " ");
    }
    return output;
  }
  function right(text: string, edge: number, top: number, size = 10, font = regular, color = navy) {
    draw(text, edge - pdfTextWidth(text, font, size, rtl), top, size, font, color);
  }
  function newPage() {
    page = pdf.addPage([W, H]);
    const firstPage = pdf.getPageCount() === 1;
    drawPdfDecoration(page, firstPage ? marks : undefined);
    if (!firstPage) {
      y = H - 44;
      contentTop = y;
      return;
    }
    let top = H - 125;
    const titleSize = market ? 15 : 22;
    const titles = wrap(title, WIDTH, bold, titleSize);
    drawPdfTitle(page, titles, top, titleSize, bold, rtl);
    top -= titles.length * (titleSize + 5) + 14;
    if (market) {
      const authority = wrap(draft!.authority || "", 270, regular, 9.5);
      authority.forEach((value, index) => draw(value, L, top - index * 13.5, 9.5));
      right(t("APPEL D’OFFRES N° ", "طلب العروض رقم: ") + (draft!.tenderReference || ""), R, top - 25, 9.5, bold);
      right(t("MARCHÉ N° ", "الصفقة رقم: ") + (draft!.marketReference || ""), R, top - 44, 9.5, bold);
      top -= Math.max(70, authority.length * 13.5 + 18);
      const objects = wrap(t("OBJET DE LA PRESTATION : ", "موضوع الخدمة: ") + contact.objet, WIDTH - 20, bold, 11);
      objects.forEach((value, index) => draw(value, (W - bold.widthOfTextAtSize(value, 11)) / 2, top - index * 16, 11, bold));
      top -= objects.length * 16 + 18;
    } else if (issued && request.kind === "facture" && draft!.rib) {
      const bankLines = wrap(t("RIB : ", "بيانات الحساب البنكي: ") + draft!.rib + (draft!.bank ? " · " + draft!.bank : ""), WIDTH, regular, 9);
      bankLines.forEach((value, index) => draw(value, L, top - index * 13, 9, regular, muted));
      top -= bankLines.length * 13 + 14;
    }
    drawPdfPanel(page, L, top - 30, WIDTH, 30);
    page.drawSvgPath(rtl ? "M 0 0 H -153 L -143 24 H 0 Z" : "M 0 0 H 153 L 143 24 H 0 Z", { x: rtl ? R - 3 : L + 3, y: top - 3, color: pdfGreen });
    draw(market ? t("RÉFÉRENCE DU BORDEREAU", "مرجع جدول الأثمان") : issued ? (request.kind === "facture" ? t("REF FACTURE N°", "رقم الفاتورة") : t("RÉFÉRENCE DU DOCUMENT", "مرجع الوثيقة")) : t("RÉFÉRENCE DE LA DEMANDE", "مرجع الطلب"), L + 10, top - 9, 8, bold, white);
    const referenceSize = Math.min(13, (WIDTH - 176) / bold.widthOfTextAtSize(reference, 1));
    right(reference, R - 10, top - (30 - referenceSize) / 2, referenceSize, bold, accent);
    top -= 30;
    y = top - 16; contentTop = y;
  }
  function ensure(height: number) { if (y - height < bottom) newPage(); }
  function paragraph(text: string, size = 9.5, font = regular, color = navy, x = L, width = WIDTH) {
    for (const value of wrap(text, width, font, size)) { ensure(size * 1.4); draw(value, x, y, size, font, color); y -= size * 1.4; }
    y -= 6;
  }
  function section(text: string) { ensure(52); draw(text.toUpperCase(), L, y, 9, bold, accent); y -= 22; }
  newPage();
  const quote = contact.devisReference ? t("Référence du devis : ", "مرجع عرض السعر: ") + contact.devisReference : "";
  ensure(26 + (quote ? wrap(quote, WIDTH, bold, 9).length * 13 : 0));
  if (rtl) {
    if (flag) {
      const fit = flag.scaleToFit(22, 15);
      page.drawImage(flag, { x: R - fit.width, y: y - 14, ...fit });
    }
    draw("البلد: " + arabicCountryName(contact.maitreOuvrage), L + (flag ? 29 : 0), y - 1.5, 9.5, bold);
  } else drawPdfCountry(page, contact.maitreOuvrage, flag, bold, L, y - 11, WIDTH);
  y -= 22;
  if (quote) paragraph(quote, 9, bold);
  if (!market) {
  if (!issued) {
  const emailLines = wrap("Email : " + contact.email, WIDTH - 176, regular, 9.5), phoneLines = wrap("Téléphone : " + contact.phone, 158, regular, 9.5);
  const contactHeight = Math.max(emailLines.length, phoneLines.length) * 13.3 + 7;
  ensure(contactHeight);
  emailLines.forEach((text, row) => draw(text, L, y - row * 13.3, 9.5, regular, muted));
  phoneLines.forEach((text, row) => draw(text, R - 158, y - row * 13.3, 9.5, regular, muted)); y -= contactHeight;
  }
  if (!issued && request.origin !== "admin") ["Nom et prénom : " + contact.name, "Ville : " + (contact.city || "Non renseignée")].forEach(text => paragraph(text, 9.5, regular, muted));
  if (contact.reference && (!issued || request.kind !== "facture")) paragraph(t(issued ? "Ref F:" : procurementLabel(contact.procurementType) + " · Référence :", "المرجع:") + " " + contact.reference, 9.5, bold);
  const objectLines = wrap(contact.objet, WIDTH - 22, regular, 10);
  const objectHeight = 35 + objectLines.length * 14;
  if (objectHeight < contentTop - bottom) ensure(objectHeight + 15);
  if (objectHeight < contentTop - bottom) {
    drawPdfPanel(page, L, y - objectHeight, WIDTH, objectHeight);
    const heading = t("OBJET DE LA PRESTATION", "موضوع الخدمة");
    const panelCenter = (L + R) / 2;
    page.drawSvgPath("M 0 9 L 6 0 H 154 L 160 9 L 154 18 H 6 Z", { x: panelCenter - 80, y: y + 4, color: pdfGreen, borderColor: pdfGold, borderWidth: .8 });
    draw(heading, panelCenter - pdfTextWidth(heading, bold, 8, rtl) / 2, y - 1, 8, bold, white);
    objectLines.forEach((text, index) => draw(text, L + 11, y - 25 - index * 14, 10)); y -= objectHeight + 20;
  } else { section(t("Objet de la prestation", "موضوع الخدمة")); paragraph(contact.objet); }
  }
  if (!issued) {
    section("Traitement de votre demande");
    paragraph("Votre demande de " + documentLabel(request.kind).toLowerCase() + " a bien été enregistrée. Le service administratif préparera le document et vous l’enverra par email.");
  } else if (isStatementDocument(request.kind)) {
    for (const line of (draft?.statement ?? "").split(/\r?\n/)) {
      if (line.trim()) paragraph(line, 9.5);
      else y -= 8;
    }
  } else {
    const invoice = request.kind === "facture", xs = invoice ? [L, L + 28, L + 273, L + 317, L + 355, L + 439, R] : [L, L + 32, L + 369, L + 435, R];
    const labels = invoice ? [t("N°", "رقم"), t("Désignation des prestations", "بيان الخدمات"), t("Unité", "الوحدة"), t("Qté", "الكمية"), t("PU HT\n(MAD)", "سعر الوحدة\nدون ضريبة"), t("Total HT\n(MAD)", "المجموع\nدون ضريبة")] : [t("N°", "رقم"), t("Désignation des prestations", "بيان الخدمات"), t("Unité", "الوحدة"), t("Quantité", "الكمية")];
    function header() {
      ensure(36); page.drawRectangle({ x: L, y: y - 34, width: WIDTH, height: 34, color: pdfGreen, borderColor: pdfGold, borderWidth: 1 });
      labels.forEach((label, index) => label.split("\n").forEach((text, row) => draw(text, xs[index] + 6, y - (label.includes("\n") ? 5 : 11) - row * 11, 8, bold, white))); y -= 34;
    }
    function number(value: string, column: number, top: number, font = regular) {
      const width = xs[column + 1] - xs[column] - 12;
      const size = Math.min(9.5, width / Math.max(1, font.widthOfTextAtSize(value, 1)));
      right(value, xs[column + 1] - 6, top, size, font);
    }
    header();
    for (const [index, item] of draft!.items.entries()) {
      const rows = wrap(item.designation, xs[2] - xs[1] - 14, regular, 9.5); let cursor = 0;
      while (cursor < rows.length) {
        const prefix = cursor ? 15 : 0;
        if (y - (42 + prefix) < bottom) { newPage(); header(); }
        const count = Math.max(1, Math.min(rows.length - cursor, Math.floor((y - bottom - 18 - prefix) / 13.3)));
        const height = Math.max(42, 18 + prefix + count * 13.3);
        page.drawRectangle({ x: L, y: y - height, width: WIDTH, height, color: index % 2 ? pale : white });
        page.drawLine({ start: { x: L, y: y - height }, end: { x: R, y: y - height }, thickness: .55, color: line });
        if (cursor) draw(t("Article ", "البند ") + (index + 1) + t(" (suite)", " - تتمة"), xs[1] + 7, y - 8, 8.5, bold, muted);
        rows.slice(cursor, cursor + count).forEach((value, row) => draw(value, xs[1] + 7, y - 8 - prefix - row * 13.3, 9.5));
        if (!cursor) {
          draw(String(index + 1).padStart(2, "0"), L + 6, y - 10, 9, bold, muted);
          for (const [row, text] of wrap(item.unit, xs[3] - xs[2] - 10, regular, 9).entries()) draw(text, xs[2] + 5, y - 10 - row * 12, 9);
          number(String(item.quantity), 3, y - 10);
          if (invoice) { number(money(item.unitPrice).replace(/\s*MAD$/, ""), 4, y - 10); number(money(Math.round(Math.round(item.unitPrice * 100) * item.quantity) / 100).replace(/\s*MAD$/, ""), 5, y - 10, bold); }
        }
        cursor += count; y -= height;
      }
    }
    y -= 18;
    if (invoice) {
      const totals = documentTotals(draft!); ensure(140);
      for (const [label, amount] of [[t("Total HT", "المجموع دون الضريبة"), totals.subtotal], [t("TVA ", "الضريبة ") + draft!.taxRate + (rtl ? "%" : " %"), totals.tax], [t("Total TTC", "المجموع شامل الضريبة"), totals.total]] as const) {
        const final = label === t("Total TTC", "المجموع شامل الضريبة");
        page.drawRectangle({ x: rtl ? L : L + 267, y: y - 30, width: WIDTH - 267, height: 30, color: final ? pdfGreen : pale, borderWidth: final ? .8 : .35, borderColor: final ? pdfGold : line });
        draw(label, L + 278, y - 8, 10, bold, final ? white : navy);
        right(formatMoney(amount).replace(/[\u00a0\u202f]/g, " "), R - 10, y - 7, 10.5, bold, final ? white : navy); y -= 30;
      }
      y -= 14; paragraph(t(market ? "Arrêté le présent bordereau à la somme TTC de : " : "Arrêtée la présente facture à la somme TTC de : ", "حُدّد المبلغ الإجمالي شامل الضريبة في: ") + (rtl ? arabicAmountInWords(totals.total) : amountInWords(totals.total)) + ".", 9.5, bold);

    }
  }
  ensure(pdfSignatureHeight + 8);
  drawPdfSignature(page, bottom + pdfSignatureHeight, R, { signer: draft?.signer ?? company.pdfSigner, date, rtl, marks }, regular, bold);
  if (!rtl) drawDocumentFooters(pdf, regular);
  else {
    const pages = pdf.getPages();
    for (const [index, sheet] of pages.entries()) {
      const footer = documentFooterLayout(regular, W);
      const lines = footer.lines.map(line => line
        .replace(/^Société (.+?), société à responsabilité limitée AU$/, "شركة $1 ذات مسؤولية محدودة بشريك وحيد")
        .replace(/^sise à /, "العنوان: ")
        .replace(" · RC ", " · السجل التجاري ")
        .replace(" · CNSS ", " · الضمان الاجتماعي ")
        .replace(/^ICE /, "المعرّف الموحد للمقاولة ")
        .replace("Identification fiscale ", "التعريف الضريبي ")
        .replace(/^TEL /, "الهاتف: ")
        .replace(" · WEB ", " · الموقع: ")
        .replace(" · EMAIL ", " · البريد الإلكتروني: "));
      sheet.drawLine({ start: { x: L, y: footer.top + 12 }, end: { x: R, y: footer.top + 12 }, thickness: .65, color: line });
      lines.forEach((text, row) => {
        const size = Math.min(footer.size, WIDTH / pdfTextWidth(text, regular, 1, true));
        drawPdfText(sheet, text, { x: (W - pdfTextWidth(text, regular, size, true)) / 2, y: footer.top - row * footer.leading - size, font: regular, size, color: muted }, true);
      });
      drawPdfText(sheet, "صفحة " + (index + 1) + "/" + pages.length, { x: L, y: 31, font: regular, size: 7, color: muted }, true);
    }
  }
  return pdf.save();
}
