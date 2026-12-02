import { BlendMode, appendBezierCurve, clip, closePath, endPath, moveTo, popGraphicsState, pushGraphicsState, rectangle, rgb, type PDFDocument, type PDFFont, type PDFImage, type PDFPage } from "pdf-lib";
import { countryCode, countryName } from "@/lib/countries";
import { embedBdgLogo } from "@/lib/company-mark";
import { quranMedallion, mainSealPhoto } from "@/lib/pdf-mark-art";
import { pdfHeaderMark } from "@/lib/pdf-header-mark";
import { pdfSignedStamp } from "@/lib/pdf-signed-stamp";
import { pdfFlags } from "@/lib/pdf-flags";

export const pdfGold = rgb(.76, .55, .16);
export const pdfGreen = rgb(.11, .29, .23);
const gold = pdfGold, green = pdfGreen;
const blue = rgb(.20, .65, .79);

export async function embedCountryFlag(pdf: PDFDocument, country: unknown) {
  const code = countryCode(country);
  return code ? pdf.embedPng(pdfFlags[code]) : undefined;
}

export async function embedPdfMarks(pdf: PDFDocument) {
  const [brand, quran, redSeal, bdgSeal, headerMark] = await Promise.all([embedBdgLogo(pdf), pdf.embedJpg(quranMedallion), pdf.embedJpg(pdfSignedStamp), pdf.embedJpg(mainSealPhoto), pdf.embedJpg(pdfHeaderMark)]);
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
    [marks.headerMark, -106.5, 105, 81],
    [marks.quran, 0, 99, 67],
    [marks.brand, 109, 99, 67],
  ] as const) {
    const fit = mark.scaleToFit(maxWidth, maxHeight);
    page.drawImage(mark, { x: midX + offset - fit.width / 2, y: rowY - fit.height / 2, ...fit });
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

export function drawPdfTitle(page: PDFPage, lines: string[], top: number, size: number, font: PDFFont) {
  const center = page.getWidth() / 2;
  for (const [index, text] of lines.entries()) {
    page.drawText(text, { x: center - font.widthOfTextAtSize(text, size) / 2, y: top - size - index * (size + 5), font, size, color: green });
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

export const pdfSignatureHeight = 95;

export function drawPdfSignature(page: PDFPage, top: number, right: number, details: { signer?: string; date: string; marks: Pick<PdfMarks, "redSeal" | "bdgSeal"> }, regular: PDFFont, bold: PDFFont) {
  const { signer, date, marks } = details;
  const width = 218;
  const x = right - width;
  const text = "Signature :" + (signer ? " " + signer : "");
  const size = Math.min(9.5, width / bold.widthOfTextAtSize(text, 1));
  page.drawText(text, { x, y: top - 12, size, font: bold, color: green });

  const stampY = top - 49;
  const pageCenter = page.getWidth() / 2;
  const leftSeal = page.getWidth() - right + 35;
  drawSealPhoto(page, marks.bdgSeal, leftSeal, stampY, 33, [210, 210, 172]);
  drawBlueCrown(page, pageCenter - 33, stampY - 18);
  drawSignedStamp(page, marks.redSeal, right, stampY);
  const dateText = "Date : " + date;
  page.drawText(dateText, { x: leftSeal - regular.widthOfTextAtSize(dateText, 9) / 2, y: top - 87, size: 9, font: regular, color: green });
}

function drawSealPhoto(page: PDFPage, photo: PDFImage, x: number, y: number, radius: number, crop: readonly [number, number, number]) {
  // Frame the imprint at its display size without redrawing its lettering.
  const k = radius * .5522847498;
  page.pushOperators(
    pushGraphicsState(), moveTo(x + radius, y),
    appendBezierCurve(x + radius, y + k, x + k, y + radius, x, y + radius),
    appendBezierCurve(x - k, y + radius, x - radius, y + k, x - radius, y),
    appendBezierCurve(x - radius, y - k, x - k, y - radius, x, y - radius),
    appendBezierCurve(x + k, y - radius, x + radius, y - k, x + radius, y),
    closePath(), clip(), endPath(),
  );
  const [photoX, photoY, photoRadius] = crop;
  const scale = radius / photoRadius;
  page.drawImage(photo, { x: x - photoX * scale, y: y - (photo.height - photoY) * scale, width: photo.width * scale, height: photo.height * scale, blendMode: BlendMode.Multiply });
  page.pushOperators(popGraphicsState());
}

function drawSignedStamp(page: PDFPage, photo: PDFImage, right: number, centerY: number) {
  // Keep the complete handwritten mark, including strokes outside the seal.
  const photoLeft = 65, photoTop = 472, cropWidth = 390, cropHeight = 375;
  const scale = .19;
  const x = right - cropWidth * scale;
  const y = centerY - cropHeight * scale / 2;
  page.pushOperators(pushGraphicsState(), rectangle(x, y, cropWidth * scale, cropHeight * scale), clip(), endPath());
  page.drawImage(photo, {
    x: x - photoLeft * scale,
    y: y - (photo.height - photoTop - cropHeight) * scale,
    width: photo.width * scale,
    height: photo.height * scale,
    opacity: .7,
  });
  page.pushOperators(popGraphicsState());
}
