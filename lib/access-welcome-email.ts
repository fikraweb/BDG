const entities: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, character => entities[character]);
}

export function accessWelcomeEmail(firstName: string, lastName: string, code: string, origin: string) {
  const name = [firstName, lastName].join(" ");
  const site = origin + "/";
  const subject = "Bienvenue sur BDG · Votre code d’accès";
  const text = [
    `Bonjour ${name},`, "", "Bienvenue sur BDG ! Votre demande d’accès a été acceptée.", "",
    `Votre code d’accès : ${code}`, `Accéder au site : ${site}`, "",
    "Merci de garder votre code confidentiel.", "", "L’équipe BDG",
  ].join("\n");
  const html = `<!doctype html>
<html lang="fr"><body style="margin:0;background:#f7f1e5;color:#2e241b;font-family:Arial,sans-serif">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center" style="padding:24px 10px">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#fffdf8;border:1px solid #dfc898;border-radius:14px;overflow:hidden">
<tr><td align="center" style="background:#2e241b;padding:22px">
<img src="${escapeHtml(origin + "/images/bdg-email-logo.png")}" alt="BDG" width="106" style="display:block;width:106px;height:auto">
</td></tr>
<tr><td style="padding:28px 24px">
<h1 style="font-size:24px;margin:0 0 16px">Bienvenue sur BDG</h1>
<p style="line-height:1.6">Bonjour ${escapeHtml(name)}, votre demande d’accès a été acceptée.</p>
<p style="margin:24px 0 8px">Votre code d’accès</p>
<p dir="ltr" style="margin:0 0 24px;padding:14px;text-align:center;background:#f5e8ce;border:1px solid #dfc898;border-radius:8px;font:700 20px monospace;word-break:break-word;white-space:pre-wrap">${escapeHtml(code)}</p>
<p><a href="${escapeHtml(site)}" style="display:inline-block;background:#2e241b;color:#fff6df;padding:12px 20px;border-radius:7px;text-decoration:none;font-weight:bold">Accéder au site</a></p>
<p style="font-size:14px;line-height:1.6">Merci de garder votre code confidentiel.</p>
<p style="margin-bottom:0">L’équipe BDG</p>
</td></tr></table>
</td></tr></table></body></html>`;
  return { subject, text, html };
}
