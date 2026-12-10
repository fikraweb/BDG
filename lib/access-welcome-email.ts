import { brandedEmail } from "@/lib/branded-email";

export function accessWelcomeEmail(firstName: string, lastName: string, code: string, origin: string) {
  const site = origin + "/";
  const subject = "Bienvenue sur BDG · Votre code d’accès";
  const introduction = `Bonjour ${firstName} ${lastName},\n\nVotre demande d’accès à BDG a été acceptée.`;
  const signature = "Merci de garder votre code confidentiel.\n\nL’équipe BDG";
  const text = [introduction, `Votre code d’accès : ${code}`, `Accéder au site : ${site}`, signature].join("\n\n");
  const html = brandedEmail("Bienvenue sur BDG", introduction + "\n\n" + signature, { code, link: site });
  return { subject, text, html };
}
