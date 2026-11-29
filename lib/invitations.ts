import { PDFDocument, rgb, StandardFonts } from "pdf-lib";
import { money } from "@/lib/catalog";
import { invitationCatalogue } from "@/lib/invitation-catalogue";
import { bytesToBase64 } from "@/lib/order-pdf";
import { verifyGatePassword } from "@/lib/security";
import { ApiError, config, emailField, textField } from "@/lib/server";

async function catalogueAttachment(selected: string[]) {
  const pdf = await PDFDocument.create({ updateMetadata: false });
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const page = pdf.addPage([595, 842]);
  const ink = rgb(.09, .24, .18);
  const draw = (text: string, y: number, size: number, strong = false) =>
    page.drawText(text, { x: 42, y, size, font: strong ? bold : font, color: ink });

  draw("BDG | Sélection de mobilier", 786, 24, true);
  draw("Prix indicatifs en dirhams marocains", 756, 11);
  let y = 707;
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
  return { filename: "BDG-selection-mobilier.pdf", content: bytesToBase64(await pdf.save()) };
}

export async function sendInvitation(body: Record<string, unknown>) {
  const email = emailField(body.email);
  const reference = textField(body.reference, "La référence du devis", 100);
  const maitreOuvrage = textField(body.maitreOuvrage, "Le maître d’ouvrage", 200);
  const objet = textField(body.objet, "L’objet de la prestation", 1000);
  const { accessCode, products, key } = body;
  const available = invitationCatalogue.flatMap(category => category.products.map(product => product.id));
  if (!Array.isArray(products) || products.length > available.length ||
      !products.every(id => typeof id === "string" && available.includes(id)) ||
      typeof key !== "string" || !/^[a-f0-9-]{36}$/i.test(key)) throw new ApiError("Invitation invalide.");
  if (typeof accessCode !== "string" || !accessCode || accessCode.length > 128 || !await verifyGatePassword(accessCode)) {
    throw new ApiError("Le code d’accès au site est incorrect.");
  }

  const apiKey = config("RESEND_API_KEY"), from = config("EMAIL_FROM");
  if (!apiKey || !from) throw new ApiError("L’envoi des invitations nécessite la configuration de Resend et de l’expéditeur.", 503);
  const url = new URL(config("SITE_ORIGIN") || "https://bdg.fikraweb00.workers.dev");
  if (url.protocol !== "https:" || url.username || url.password) throw new ApiError("L’adresse publique du site est invalide.", 503);
  const text = [
    "Bonjour,", "",
    "Nous vous invitons à accéder à l’espace BDG.",
    `Lien : ${url.origin}/`,
    `Code d’accès : ${accessCode}`, "",
    `Référence du devis : ${reference}`,
    `Maître d’ouvrage : ${maitreOuvrage}`,
    `Objet de la prestation : ${objet}`, "",
    "Cette invitation et son code sont confidentiels. Veuillez ne pas les transférer ni les partager.", "",
    "L’équipe BDG",
  ].join("\n");
  const attachments = products.length ? [await catalogueAttachment(products)] : undefined;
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
