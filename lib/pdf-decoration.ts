import { appendBezierCurve, clip, closePath, endPath, moveTo, popGraphicsState, pushGraphicsState, rgb, type PDFDocument, type PDFFont, type PDFImage, type PDFPage } from "pdf-lib";
import { countryCode, countryName } from "@/lib/countries";
import { embedBdgLogo } from "@/lib/company-mark";
import { quranMedallion, redSealPhoto, roundBdgSeal } from "@/lib/pdf-mark-art";
import { pdfFlags } from "@/lib/pdf-flags";

const gold = rgb(.76, .55, .16);
const green = rgb(.11, .29, .23);
const blue = rgb(.20, .65, .79);

export async function embedCountryFlag(pdf: PDFDocument, country: unknown) {
  const code = countryCode(country);
  return code ? pdf.embedPng(pdfFlags[code]) : undefined;
}

export async function embedPdfMarks(pdf: PDFDocument) {
  const [brand, quran, redSeal, bdgSeal] = await Promise.all([embedBdgLogo(pdf), pdf.embedPng(quranMedallion), pdf.embedJpg(redSealPhoto), pdf.embedPng(roundBdgSeal)]);
  return { brand, quran, redSeal, bdgSeal };
}

export type PdfMarks = Awaited<ReturnType<typeof embedPdfMarks>>;

export function drawPdfDecoration(page: PDFPage, marks: PdfMarks) {
  const { width, height } = page.getSize();
  for (const [inset, color, thickness] of [[9, green, 1.8], [14, gold, 1], [27, gold, .55]] as const) {
    page.drawRectangle({ x: inset, y: inset, width: width - 2 * inset, height: height - 2 * inset, borderWidth: thickness, borderColor: color });
  }
  for (const x of [20.5, width - 20.5]) {
    for (let y = 29; y < height - 27; y += 22) {
      page.drawSvgPath("M 0 -8 Q 2 -3 5 0 Q 2 3 0 8 Q -2 3 -5 0 Q -2 -3 0 -8 Z", { x, y, borderWidth: .7, borderColor: gold });
      page.drawCircle({ x, y, size: 1.2, color: green });
    }
  }
  for (const x of [21, width - 21]) {
    for (const y of [21, height - 21]) {
      page.drawCircle({ x, y, size: 6, color: green, borderWidth: .8, borderColor: gold });
      page.drawCircle({ x, y, size: 2.4, color: gold });
    }
  }

  const midX = width / 2;
  const rowY = height - 53;
  page.drawRectangle({ x: midX - 111, y: rowY - 28, width: 222, height: 56, color: rgb(.98, .975, .96), borderWidth: .5, borderColor: gold });
  for (const [mark, offset] of [[marks.quran, 0], [marks.brand, 74]] as const) {
    const fit = mark.scaleToFit(65, 48);
    page.drawImage(mark, { x: midX + offset - fit.width / 2, y: rowY - fit.height / 2, ...fit });
  }
  const x = midX - 107, y = rowY - 18;
  // Vector interpretation of the blue and gold crown supplied for the PDFs.
  page.drawRectangle({ x, y, width: 66, height: 36, color: blue });
  page.drawSvgPath("M 13 11 Q 19 16 23 15 L 24 11 L 27 14 Q 30 13 33 5 Q 36 13 39 14 L 42 11 L 43 15 Q 47 16 53 11 L 46 25 Q 33 20 20 25 Z M 17 30 Q 33 20 49 30 Q 33 26 17 30 Z", { x, y: y + 35, color: gold });
  for (const [dx, dy] of [[13, 11], [24, 11], [33, 5], [42, 11], [53, 11]]) {
    page.drawCircle({ x: x + dx, y: y + 35 - dy, size: 2, color: gold });
  }
  for (const dx of [22, 29, 37, 44]) {
    page.drawSvgPath("M 0 0 L 1 2 L 3 2 L 1.5 3.5 L 2 5.5 L 0 4.5 L -2 5.5 L -1.5 3.5 L -3 2 L -1 2 Z", { x: x + dx, y: y + 20, color: green });
  }
}

export function drawPdfCountry(page: PDFPage, country: unknown, flag: PDFImage | undefined, font: PDFFont, x: number, y: number, width: number) {
  const value = countryName(country) || "Non renseigné";
  const flagWidth = flag ? 29 : 0;
  if (flag) page.drawImage(flag, { x, y: y - 3, ...flag.scaleToFit(22, 15) });
  const text = "Pays : " + value;
  const size = Math.min(9.5, (width - flagWidth) / font.widthOfTextAtSize(text, 1));
  page.drawText(text, { x: x + flagWidth, y, size, font, color: green });
}

export const pdfSignatureHeight = 95;

export function drawPdfSignature(page: PDFPage, top: number, right: number, details: { signer?: string; date: string; marks: Pick<PdfMarks, "redSeal" | "bdgSeal"> }, regular: PDFFont, bold: PDFFont) {
  const { signer, date, marks } = details;
  const width = 218;
  const center = right - width / 2;
  const x = right - width;
  const text = "Signature :" + (signer ? " " + signer : "");
  const size = Math.min(9.5, width / bold.widthOfTextAtSize(text, 1));
  page.drawText(text, { x, y: top - 12, size, font: bold, color: green });

  const stampY = top - 49;
  drawSealPhoto(page, marks.redSeal, center - 92, stampY, 29);
  const seal = marks.bdgSeal.scaleToFit(66, 66);
  page.drawImage(marks.bdgSeal, { x: center - seal.width / 2, y: stampY - seal.height / 2, ...seal });
  const dateText = "Date : " + date;
  page.drawText(dateText, { x: center - regular.widthOfTextAtSize(dateText, 9) / 2, y: top - 87, size: 9, font: regular, color: green });
}

function drawSealPhoto(page: PDFPage, photo: PDFImage, x: number, y: number, radius: number) {
  // The photo is unmodified. A circular PDF viewport frames the imprint.
  const k = radius * .5522847498;
  page.pushOperators(
    pushGraphicsState(), moveTo(x + radius, y),
    appendBezierCurve(x + radius, y + k, x + k, y + radius, x, y + radius),
    appendBezierCurve(x - k, y + radius, x - radius, y + k, x - radius, y),
    appendBezierCurve(x - radius, y - k, x - k, y - radius, x, y - radius),
    appendBezierCurve(x + k, y - radius, x + radius, y - k, x + radius, y),
    closePath(), clip(), endPath(),
  );
  const scale = radius / 227;
  page.drawImage(photo, { x: x - 248 * scale, y: y - (photo.height - 541) * scale, width: photo.width * scale, height: photo.height * scale });
  page.pushOperators(popGraphicsState());
}
