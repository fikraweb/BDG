import type { Color, PDFFont, PDFPage } from "pdf-lib";

const containsArabic = /\p{Script=Arabic}/u;

// Fontkit shapes each Arabic run. Lay runs out in reading order while keeping
// Latin references, email addresses and numeric amounts in their original order.
export function pdfTextRuns(text: string, rtl: boolean) {
  const runs: { text: string; arabic: boolean }[] = [];
  for (const token of text.match(/\S+/gu) ?? []) {
    const arabic = containsArabic.test(token) || (rtl && /^[:؛،.()–%]+\s*$/u.test(token));
    const previous = runs.at(-1);
    if (previous?.arabic === arabic) previous.text += " " + token;
    else runs.push({ text: token, arabic });
  }
  return rtl ? runs.reverse() : runs;
}

export function pdfTextWidth(text: string, font: PDFFont, size: number, rtl = false) {
  if (!rtl) return font.widthOfTextAtSize(text, size);
  const runs = pdfTextRuns(text, rtl);
  return runs.reduce((width, run) => width + font.widthOfTextAtSize(run.text, size), 0) + Math.max(0, runs.length - 1) * font.widthOfTextAtSize(" ", size);
}

export function drawPdfText(page: PDFPage, text: string, options: { x: number; y: number; font: PDFFont; size: number; color: Color }, rtl = false) {
  if (!rtl) { page.drawText(text, options); return; }
  let x = options.x;
  for (const run of pdfTextRuns(text, true)) {
    page.drawText(run.text, { ...options, x });
    x += options.font.widthOfTextAtSize(run.text + " ", options.size);
  }
}
