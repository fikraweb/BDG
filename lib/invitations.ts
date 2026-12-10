import { verifyGatePassword } from "@/lib/security";
import { ApiError, config, emailField } from "@/lib/server";
import { ADMIN_EMAIL_FROM, sendSiteEmail } from "@/lib/site-email";

export async function sendInvitation(body: Record<string, unknown>) {
  const email = emailField(body.email);
  const { key } = body;
  if (typeof key !== "string" || !/^[a-f0-9-]{36}$/i.test(key)) throw new ApiError("Invitation invalide.");

  const code = config("ACCESS_EMAIL_CODE");
  if (!code || code.length > 128 || !await verifyGatePassword(code)) {
    throw new ApiError("Configurez ACCESS_EMAIL_CODE avec le code d’accès actif dans le Worker Cloudflare.", 503);
  }

  await sendSiteEmail({
    from: ADMIN_EMAIL_FROM,
    to: email,
    subject: "Bienvenue sur BDG · Votre invitation",
    text: "Bonjour,\n\nL’administration BDG vous invite à découvrir son espace en ligne. Utilisez le code d’accès ci-dessous sur la page d’accueil.\n\nMerci de garder ce code confidentiel.\n\nL’équipe BDG",
    code,
    link: { url: "https://www.by-bdg.com/", label: "Accéder à BDG" },
    key: `bdg/invitation/${key}`,
  });
}
