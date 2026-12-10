const entities: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, character => entities[character]);
}

export function brandedEmail(title: string, text: string, options: { code?: string; link?: string; linkLabel?: string } = {}) {
  const paragraphs = text.split(/\r?\n\s*\r?\n/).map(paragraph =>
    `<p style="margin:0 0 16px;line-height:1.65;overflow-wrap:anywhere">${escapeHtml(paragraph).replace(/\r?\n/g, "<br>")}</p>`).join("");
  const code = options.code === undefined ? "" : `<p style="margin:0 0 8px">Votre code d’accès</p>
<p dir="ltr" style="margin:0 0 22px;padding:14px;text-align:center;background:#f5e8ce;border:1px solid #dfc898;border-radius:8px;font:700 20px monospace;overflow-wrap:anywhere;white-space:pre-wrap">${escapeHtml(options.code)}</p>`;
  const link = options.link ? `<p style="margin:0 0 18px"><a href="${escapeHtml(options.link)}" style="display:inline-block;background:#2e241b;color:#fff6df;padding:12px 20px;border-radius:7px;text-decoration:none;font-weight:bold">${escapeHtml(options.linkLabel ?? "Accéder au site")}</a></p>` : "";

  return `<!doctype html>
<html lang="fr"><body style="margin:0;background:#f7f1e5;color:#2e241b;font-family:Arial,sans-serif">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center" style="padding:24px 10px">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#fffdf8;border:1px solid #dfc898;border-radius:14px;overflow:hidden">
<tr><td align="center" style="background:#2e241b;border-bottom:3px solid #bf9145;padding:22px">
<img src="https://by-bdg.com/images/bdg-email-logo.png" alt="BDG" width="106" style="display:block;width:106px;height:auto">
</td></tr>
<tr><td style="padding:28px 24px">
<h1 style="font-size:24px;line-height:1.25;margin:0 0 18px">${escapeHtml(title)}</h1>
${paragraphs}${code}${link}
</td></tr>
<tr><td align="center" style="padding:16px 24px;background:#f5e8ce;border-top:1px solid #dfc898;font-size:13px"><a href="https://by-bdg.com/" style="color:#563816;text-decoration:underline">by-bdg.com</a></td></tr>
</table></td></tr></table></body></html>`;
}
