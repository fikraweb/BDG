import { degrees, rgb, type PDFDocument, type PDFPage } from "pdf-lib";
import { countryCode } from "@/lib/countries";
import { pdfFlags } from "@/lib/pdf-flags";

const gold = rgb(.76, .55, .16);
const green = rgb(.11, .29, .23);
const blue = rgb(.20, .65, .79);

export async function embedCountryFlag(pdf: PDFDocument, country: unknown) {
  const code = countryCode(country);
  return code ? pdf.embedPng(pdfFlags[code]) : undefined;
}

export function drawPdfDecoration(page: PDFPage, flag?: Awaited<ReturnType<typeof embedCountryFlag>>) {
  const { width, height } = page.getSize();
  for (const [inset, color] of [[12, green], [16, gold]] as const) {
    page.drawRectangle({ x: inset, y: inset, width: width - 2 * inset, height: height - 2 * inset, borderWidth: .7, borderColor: color });
  }
  for (const x of [23, width - 23]) {
    for (let y = 31; y <= height - 30; y += 17) {
      page.drawRectangle({ x, y: y - 3.5, width: 5, height: 5, rotate: degrees(45), borderWidth: .5, borderColor: gold });
    }
  }

  const x = 36, y = height - 61;
  // Vector interpretation of the blue and gold crown supplied for the PDFs.
  page.drawRectangle({ x, y, width: 66, height: 36, color: blue });
  page.drawSvgPath("M 13 11 Q 19 16 23 15 L 24 11 L 27 14 Q 30 13 33 5 Q 36 13 39 14 L 42 11 L 43 15 Q 47 16 53 11 L 46 25 Q 33 20 20 25 Z M 17 30 Q 33 20 49 30 Q 33 26 17 30 Z", { x, y: y + 35, color: gold });
  for (const [dx, dy] of [[13, 11], [24, 11], [33, 5], [42, 11], [53, 11]]) {
    page.drawCircle({ x: x + dx, y: y + 35 - dy, size: 2, color: gold });
  }
  for (const dx of [22, 29, 37, 44]) {
    page.drawSvgPath("M 0 0 L 1 2 L 3 2 L 1.5 3.5 L 2 5.5 L 0 4.5 L -2 5.5 L -1.5 3.5 L -3 2 L -1 2 Z", { x: x + dx, y: y + 20, color: green });
  }
  if (flag) page.drawImage(flag, { x, y: y - 29, ...flag.scaleToFit(30, 22) });
}
