import { drawPdfText, pdfTextWidth } from "@/lib/pdf-text";
import { BlendMode, rgb, type PDFDocument, type PDFFont, type PDFImage, type PDFPage } from "pdf-lib";
import { BDG_COUNTRY_CODE, countryCode, countryName } from "@/lib/countries";
import { embedBdgLogo } from "@/lib/company-mark";
import { quranMedallion } from "@/lib/pdf-mark-art";
import { pdfHeaderMark } from "@/lib/pdf-header-mark";
import { pdfMainSeal } from "@/lib/pdf-main-seal";
import { pdfSignedStamp } from "@/lib/pdf-signed-stamp";
import { pdfFlags } from "@/lib/pdf-flags";

export const pdfGold = rgb(.76, .55, .16);
export const pdfGreen = rgb(.11, .29, .23);
const gold = pdfGold, green = pdfGreen;
const blue = rgb(.20, .65, .79);

// The site’s gold crown on its blue flag, sized for PDF country labels.
const bdgFlag = "data:image/png;base64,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";

export async function embedCountryFlag(pdf: PDFDocument, country: unknown) {
  const code = countryCode(country);
  if (code === BDG_COUNTRY_CODE) return pdf.embedPng(bdgFlag);
  return code ? pdf.embedPng(pdfFlags[code]) : undefined;
}

export async function embedPdfMarks(pdf: PDFDocument) {
  const [brand, quran, redSeal, bdgSeal, headerMark] = await Promise.all([embedBdgLogo(pdf), pdf.embedJpg(quranMedallion), pdf.embedJpg(pdfSignedStamp), pdf.embedJpg(pdfMainSeal), pdf.embedJpg(pdfHeaderMark)]);
  return { brand, quran, redSeal, bdgSeal, headerMark };
}

export type PdfMarks = Awaited<ReturnType<typeof embedPdfMarks>>;

export function drawPdfDecoration(page: PDFPage, marks?: PdfMarks) {
  const { width, height } = page.getSize();
  for (const [inset, color, thickness] of [[9, gold, .8], [18, green, 12], [13, gold, .8], [23, gold, .8], [27, green, .6]] as const) {
    page.drawRectangle({ x: inset, y: inset, width: width - 2 * inset, height: height - 2 * inset, borderWidth: thickness, borderColor: color });
  }
  const weave = "M -10 0 L -7 -3 L 7 -3 L 10 0 L 7 3 L -7 3 Z M 10 0 L 13 -3 L 16 0 L 13 3 Z";
  for (let x = 41; x < width - 38; x += 26) {
    for (const y of [18, height - 18]) {
      page.drawSvgPath(weave, { x, y, borderWidth: .65, borderColor: gold });
    }
  }
  const verticalWeave = "M 0 -10 L -3 -7 L -3 7 L 0 10 L 3 7 L 3 -7 Z M 0 10 L -3 13 L 0 16 L 3 13 Z";
  for (let y = 41; y < height - 38; y += 26) {
    for (const x of [18, width - 18]) {
      page.drawSvgPath(verticalWeave, { x, y, borderWidth: .65, borderColor: gold });
    }
  }
  for (const x of [18, width - 18]) {
    for (const y of [18, height - 18]) {
      page.drawSvgPath("M -5 -5 L 5 -5 L 5 5 L -5 5 Z M -7 0 L 0 -7 L 7 0 L 0 7 Z", { x, y, borderWidth: .65, borderColor: gold });
      page.drawCircle({ x, y, size: 2, color: gold });
    }
  }
  const corner = "M 0 29 C 3 11 11 3 29 0 M 0 21 C 15 23 19 13 11 11 C 6 10 6 16 9 17 M 21 0 C 23 15 13 19 11 11 M 4 5 C 9 4 11 8 11 11 C 6 11 4 9 4 5 Z";
  for (const [x, sx] of [[31, 1], [width - 31, -1]]) {
    for (const [y, sy] of [[height - 31, 1], [41, -1]]) {
      const reflected = corner.replace(/(\d+) (\d+)/g, (_, vx, vy) => `${Number(vx) * sx} ${Number(vy) * sy}`);
      page.drawSvgPath(reflected, { x, y, borderWidth: 1.1, borderColor: green });
      page.drawCircle({ x: x + 5 * sx, y: y - 5 * sy, size: 1.7, color: gold });
    }
  }

  if (!marks) return;
  const midX = width / 2;
  const rowY = height - 72;
  // The supplied left emblem has white margins. Match the visible height of the BDG emblem.
  for (const [mark, offset, maxWidth, maxHeight] of [
    [marks.headerMark, -119, 132, 103],
    [marks.quran, 0, 116, 85],
    [marks.brand, 122, 112, 85],
  ] as const) {
    const fit = mark.scaleToFit(maxWidth, maxHeight);
    page.drawImage(mark, {
      x: midX + offset - fit.width / 2,
      y: rowY - fit.height / 2,
      ...fit,
      ...(mark === marks.headerMark ? { blendMode: BlendMode.Multiply } : {}),
    });
  }
}

function drawBlueCrown(page: PDFPage, x: number, y: number) {
  // Vector interpretation of the blue and gold crown supplied for the PDFs.
  page.drawRectangle({ x, y, width: 66, height: 36, color: blue, borderWidth: 1.2, borderColor: gold });
  page.drawSvgPath("M 13 11 Q 19 16 23 15 L 24 11 L 27 14 Q 30 13 33 5 Q 36 13 39 14 L 42 11 L 43 15 Q 47 16 53 11 L 46 25 Q 33 20 20 25 Z M 17 30 Q 33 20 49 30 Q 33 26 17 30 Z", { x, y: y + 35, color: gold });
  for (const [dx, dy] of [[13, 11], [24, 11], [33, 5], [42, 11], [53, 11]]) {
    page.drawCircle({ x: x + dx, y: y + 35 - dy, size: 2, color: gold });
  }
  for (const dx of [22, 29, 37, 44]) {
    page.drawSvgPath("M 0 0 L 1 2 L 3 2 L 1.5 3.5 L 2 5.5 L 0 4.5 L -2 5.5 L -1.5 3.5 L -3 2 L -1 2 Z", { x: x + dx, y: y + 20, color: green });
  }
}

export function drawPdfTitle(page: PDFPage, lines: string[], top: number, size: number, font: PDFFont, rtl = false) {
  const center = page.getWidth() / 2;
  for (const [index, text] of lines.entries()) {
    drawPdfText(page, text, { x: center - pdfTextWidth(text, font, size, rtl) / 2, y: top - size - index * (size + 5), font, size, color: green }, rtl);
  }
  for (const y of [top + 5, top - lines.length * (size + 5) + 1]) {
    page.drawLine({ start: { x: center - 66, y }, end: { x: center + 66, y }, thickness: .6, color: gold });
    page.drawSvgPath("M 0 -2.5 L 2.5 0 L 0 2.5 L -2.5 0 Z", { x: center, y, color: gold });
  }
}

export function drawPdfPanel(page: PDFPage, x: number, y: number, width: number, height: number) {
  page.drawRectangle({ x, y, width, height, color: rgb(.95, .97, .94), borderWidth: .85, borderColor: green });
  page.drawRectangle({ x: x + 2.5, y: y + 2.5, width: width - 5, height: height - 5, borderWidth: .45, borderColor: gold });
}

export function drawPdfCountry(page: PDFPage, country: unknown, flag: PDFImage | undefined, font: PDFFont, x: number, y: number, width: number) {
  const value = countryName(country) || "Non renseigné";
  const flagWidth = flag ? 29 : 0;
  if (flag) page.drawImage(flag, { x, y: y - 3, ...flag.scaleToFit(22, 15) });
  const text = "Pays : " + value;
  const size = Math.min(9.5, (width - flagWidth) / font.widthOfTextAtSize(text, 1));
  page.drawText(text, { x: x + flagWidth, y, size, font, color: green });
}

export const pdfSignatureHeight = 125;

export function drawPdfSignature(page: PDFPage, top: number, right: number, details: { signer?: string; date: string; rtl?: boolean; marks: Pick<PdfMarks, "redSeal" | "bdgSeal"> }, regular: PDFFont, bold: PDFFont) {
  const { signer, date, marks, rtl = false } = details;
  const width = 218;
  const x = right - width;
  const text = (rtl ? "التوقيع:" : "Signature :") + (signer ? " " + signer : "");
  const size = Math.min(9.5, width / pdfTextWidth(text, bold, 1, rtl));
  drawPdfText(page, text, { x: rtl ? right - pdfTextWidth(text, bold, size, rtl) : x, y: top - 12, size, font: bold, color: green }, rtl);

  const stampY = top - 70;
  const pageCenter = page.getWidth() / 2;
  const leftSeal = pageCenter - 100;
  const mainSeal = marks.bdgSeal.scaleToFit(124, 84);
  page.drawImage(marks.bdgSeal, {
    x: leftSeal - mainSeal.width / 2,
    y: stampY - mainSeal.height / 2,
    ...mainSeal,
    blendMode: BlendMode.Multiply,
  });
  drawBlueCrown(page, pageCenter - 33, stampY - 18);
  drawSignedStamp(page, marks.redSeal, pageCenter + 156, stampY);
  const dateText = (rtl ? "التاريخ: " : "Date : ") + date;
  drawPdfText(page, dateText, { x: leftSeal - pdfTextWidth(dateText, regular, 9, rtl) / 2, y: top - 112, size: 9, font: regular, color: green }, rtl);
}

function drawSignedStamp(page: PDFPage, photo: PDFImage, right: number, centerY: number) {
  const fit = photo.scaleToFit(117, 107);
  page.drawImage(photo, {
    x: right - fit.width,
    y: centerY - fit.height / 2,
    ...fit,
    blendMode: BlendMode.Multiply,
  });
}
