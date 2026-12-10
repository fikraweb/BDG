import { adminFailure, checkAdminOrigin, limitedBody, requireAdmin } from "@/lib/admin-auth";
import { ApiError, emailField, textField } from "@/lib/server";
import { ADMIN_EMAIL_FROM, INTERNATIONAL_EMAIL_FROM, sendSiteEmail } from "@/lib/site-email";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    await requireAdmin(request);
    checkAdminOrigin(request);
    if (!request.headers.get("content-type")?.startsWith("application/json")) throw new ApiError("Requête invalide.");
    const bytes = await limitedBody(request, 50000);
    const body: Record<string, unknown> = JSON.parse(new TextDecoder().decode(bytes));
    if (!body || typeof body !== "object" || Array.isArray(body)) throw new ApiError("Requête invalide.");
    const { sender, key } = body;
    if ((sender !== "morocco" && sender !== "international") || typeof key !== "string" || !/^[a-f0-9-]{36}$/.test(key)) {
      throw new ApiError("Envoi invalide.");
    }
    const subject = textField(body.subject, "L’objet", 200);
    if (/[\r\n]/.test(subject)) throw new ApiError("Vérifiez l’objet du message.");
    await sendSiteEmail({
      from: sender === "international" ? INTERNATIONAL_EMAIL_FROM : ADMIN_EMAIL_FROM,
      to: emailField(body.to),
      subject,
      text: textField(body.message, "Le message", 10000),
      key: "bdg/admin-email/" + key,
    });
    return Response.json({ sent: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return adminFailure(error instanceof SyntaxError ? new ApiError("Requête invalide.") : error);
  }
}
