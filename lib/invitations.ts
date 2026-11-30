import { countryCode, countryName } from "@/lib/countries";
import { PDFDocument, rgb } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import { regularFont, boldFont } from "@/lib/pdf-fonts";
import { readSettings } from "@/lib/site-store";
import { drawPdfCountry, drawPdfDecoration, drawPdfSignature, embedCountryFlag } from "@/lib/pdf-decoration";
import { embedBdgLogo } from "@/lib/company-mark";
import { money } from "@/lib/catalog";
import { invitationCatalogue } from "@/lib/invitation-catalogue";
import { bytesToBase64 } from "@/lib/order-pdf";
import { ApiError, config, emailField, textField } from "@/lib/server";

async function catalogueAttachment(selected: string[], country: string, reference: string, signer?: string) {
  const pdf = await PDFDocument.create({ updateMetadata: false });
  pdf.registerFontkit(fontkit);
  const font = await pdf.embedFont(Uint8Array.from(atob(regularFont), c => c.charCodeAt(0)));
  const bold = await pdf.embedFont(Uint8Array.from(atob(boldFont), c => c.charCodeAt(0)));
  const page = pdf.addPage([595, 842]);
  drawPdfDecoration(page);
  const ink = rgb(.09, .24, .18);
  const draw = (text: string, y: number, size: number, strong = false) =>
    page.drawText(text, { x: 42, y, size, font: strong ? bold : font, color: ink });

  const logo = await embedBdgLogo(pdf);
  const mark = logo.scaleToFit(58, 58);
  page.drawImage(logo, { x: 553 - mark.width, y: 805 - mark.height, ...mark });
  draw("BDG | SÉLECTION DE MOBILIER", 738, 16, true);
  draw("Prix indicatifs en dirhams marocains", 711, 11);
  drawPdfCountry(page, country, await embedCountryFlag(pdf, country), bold, 42, 686, 511);
  const quote = "Référence du devis : " + reference;
  draw(quote, 666, Math.min(9.5, 511 / font.widthOfTextAtSize(quote, 1)));
  let y = 637;
  for (const category of invitationCatalogue) {
    const products = category.products.filter(product => selected.includes(product.id));
    if (!products.length) continue;
    draw(category.label, y, 14, true);
    y -= 27;
    for (const product of products) {
      const price = money(product.price).replace(/[\u00a0\u202f]/g, " ");
      draw(`${product.title} — ${price}`, y, 11);
      y -= 23;
    }
    y -= 18;
  }
  const defaultSigner = signer === undefined ? (await readSettings()).company.pdfSigner : undefined;
  const date = new Intl.DateTimeFormat("fr-MA", { dateStyle: "short", timeZone: "Africa/Casablanca" }).format();
  drawPdfSignature(page, 132, 553, { signer: signer ?? defaultSigner, date }, font, bold);
  return { filename: "BDG-selection-mobilier.pdf", content: bytesToBase64(await pdf.save()) };
}

export async function sendInvitation(body: Record<string, unknown>) {
  const email = emailField(body.email);
  const reference = textField(body.reference, "La référence du devis", 100);
  const maitreOuvrage = countryCode(body.maitreOuvrage);
  if (!maitreOuvrage) throw new ApiError("Choisissez un pays proposé dans la liste.");
  const objet = textField(body.objet, "L’objet de la prestation", 1000);
  const { products, key } = body;
  const available = invitationCatalogue.flatMap(category => category.products.map(product => product.id));
  if (!Array.isArray(products) || products.length > available.length ||
      !products.every(id => typeof id === "string" && available.includes(id)) ||
      typeof key !== "string" || !/^[a-f0-9-]{36}$/i.test(key)) throw new ApiError("Invitation invalide.");
  const apiKey = config("RESEND_API_KEY"), from = config("EMAIL_FROM");
  if (!apiKey || !from) throw new ApiError("L’envoi des invitations nécessite la configuration de Resend et de l’expéditeur.", 503);
  const url = new URL(config("SITE_ORIGIN") || "https://bdg.fikraweb00.workers.dev");
  if (url.protocol !== "https:" || url.username || url.password) throw new ApiError("L’adresse publique du site est invalide.", 503);
  const text = [
    "Bonjour,", "",
    "Nous vous invitons à accéder à l’espace BDG.",
    `Lien : ${url.origin}/`,
    "",
    `Référence du devis : ${reference}`,
    `Pays : ${countryName(maitreOuvrage)}`,
    `Objet de la prestation : ${objet}`, "",
    "Cette invitation est confidentielle. Veuillez ne pas les transférer ni les partager.", "",
    "L’équipe BDG",
  ].join("\n");
  const signer = body.signer === undefined || body.signer === "" ? undefined : textField(body.signer, "Le nom du signataire", 100);
  if (signer && /[\u0000-\u001f\u007f]/.test(signer)) throw new ApiError("Le nom du signataire contient un caractère invalide.");
  const attachments = products.length ? [await catalogueAttachment(products, maitreOuvrage, reference, signer)] : undefined;
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json", "Idempotency-Key": `bdg/invitation/${key}` },
    body: JSON.stringify({ from, to: [email], subject: "BDG · Invitation à votre espace", text, attachments }),
    signal: AbortSignal.timeout(15000),
  }).catch(() => null);
  if (!response?.ok) throw new ApiError("L’envoi n’a pas été confirmé. Réessayez avec la même invitation.", 502);
  const result = await response.json().catch(() => null) as { id?: string } | null;
  if (!result?.id) throw new ApiError("L’envoi n’a pas été confirmé. Réessayez avec la même invitation.", 502);
}
