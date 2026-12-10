import { brandedEmail } from "@/lib/branded-email";
import { ApiError, config } from "@/lib/server";

export const SITE_EMAIL_FROM = "bdg@by-bdg.com";
export const ADMIN_EMAIL_FROM = "president.bdg@by-bdg.com";
export const INTERNATIONAL_EMAIL_FROM = "general.principal.international@by-bdg.com";

type SiteMessage = {
  from: typeof SITE_EMAIL_FROM | typeof ADMIN_EMAIL_FROM | typeof INTERNATIONAL_EMAIL_FROM;
  to: string;
  subject: string;
  text: string;
  key: string;
  link?: { url: string; label: string };
  code?: string;
};

export async function sendSiteEmail({ key, to, link, code, ...message }: SiteMessage) {
  const apiKey = config("RESEND_API_KEY");
  if (!apiKey) throw new ApiError("Le service d’envoi BDG doit être configuré dans Resend.", 503);
  const text = [message.text, ...(code ? ["Votre code d’accès : " + code] : []), ...(link ? [link.label + " : " + link.url] : [])].join("\n\n");
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: "Bearer " + apiKey, "Content-Type": "application/json", "Idempotency-Key": key },
    body: JSON.stringify({
      ...message,
      to: [to],
      text,
      html: brandedEmail(message.subject, message.text, { code, link: link?.url, linkLabel: link?.label }),
    }),
    signal: AbortSignal.timeout(10000),
  }).catch(() => null);
  const result = response?.ok ? await response.json().catch(() => null) as { id?: string } | null : null;
  if (!result?.id) throw new ApiError("Resend n’a pas confirmé l’envoi. Vérifiez la configuration et réessayez.", 502);
}

export async function confirmSiteSubmission(to: string, kind: "access" | "registration", id: string) {
  const registration = kind === "registration";
  try {
    await sendSiteEmail({
      from: SITE_EMAIL_FROM,
      to,
      subject: registration ? "BDG · Inscription reçue" : "BDG · Demande de code reçue",
      text: registration
        ? "Bonjour,\n\nVotre inscription sur BDG a bien été reçue. Elle sera examinée par notre équipe.\n\nL’équipe BDG"
        : "Bonjour,\n\nVotre demande de code d’accès à BDG a bien été reçue. Notre équipe vous répondra après examen.\n\nL’équipe BDG",
      key: "bdg/receipt/" + kind + "/" + id,
    });
    return true;
  } catch {
    console.warn("BDG submission email not confirmed", { kind, id });
    return false;
  }
}
