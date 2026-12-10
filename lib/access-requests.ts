import { brandedEmail } from "@/lib/branded-email";
import { accessWelcomeEmail } from "@/lib/access-welcome-email";
import { SITE_EMAIL_FROM, confirmSiteSubmission } from "@/lib/site-email";
import { countryOptionName, isCountryCode } from "@/lib/countries";
import { verifyGatePassword } from "@/lib/security";
import { ApiError, config, db, emailField, hash, phoneField, textField } from "@/lib/server";

const prefix = "access-request:";
type Decision = "accepted" | "refused";
type State = {
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  country: string;
  source: string;
  createdAt: number;
  decision?: Decision;
  status: "pending" | "sending" | "failed" | "sent";
};
type Row = { id: string; value: string; revision: number; updated_at: number };

export async function createAccessRequest(body: Record<string, unknown>, request: Request) {
  if (!isCountryCode(body.country)) throw new ApiError("Choisissez un pays dans la liste.");
  const state: State = {
    firstName: textField(body.firstName, "Le prénom", 80),
    lastName: textField(body.lastName, "Le nom", 80),
    phone: phoneField(body.phone),
    email: emailField(body.email),
    country: countryOptionName(body.country),
    source: await hash(request.headers.get("cf-connecting-ip") || "local"),
    createdAt: Date.now(),
    status: "pending",
  };
  // A single statement deduplicates an email within a day and caps burst submissions.
  const id = prefix + crypto.randomUUID();
  const inserted = await db().prepare(`INSERT INTO site_settings (id,value,revision,updated_at)
    SELECT ?,?,1,? WHERE NOT EXISTS (
      SELECT 1 FROM site_settings WHERE id GLOB 'access-request:*'
      AND json_extract(value,'$.email')=? AND json_extract(value,'$.createdAt')>=?
    ) AND (
      SELECT COUNT(*) FROM site_settings WHERE id GLOB 'access-request:*'
      AND json_extract(value,'$.source')=? AND json_extract(value,'$.createdAt')>=?
    ) < 8`)
    .bind(id, JSON.stringify(state), state.createdAt, state.email,
      state.createdAt - 86400000, state.source, state.createdAt - 3600000).run();
  if (!inserted.meta.changes) {
    const existing = await db().prepare(`SELECT 1 FROM site_settings WHERE id GLOB 'access-request:*'
      AND json_extract(value,'$.email')=? AND json_extract(value,'$.createdAt')>=?`)
      .bind(state.email, state.createdAt - 86400000).first();
    if (!existing) throw new ApiError("Trop de demandes. Réessayez dans une heure.", 429);
    return;
  }
  await confirmSiteSubmission(state.email, "access", id);
}

export async function listAccessRequests() {
  const rows = await db().prepare(`SELECT id,value,revision,updated_at FROM site_settings
    WHERE id GLOB 'access-request:*' ORDER BY json_extract(value,'$.createdAt') DESC LIMIT 100`).all<Row>();
  return rows.results.map(row => {
    const state = JSON.parse(row.value) as State;
    return { id: row.id, firstName: state.firstName, lastName: state.lastName, phone: state.phone,
      email: state.email, country: state.country, createdAt: state.createdAt, decision: state.decision,
      status: state.status === "sending" && Date.now() - row.updated_at >= 60000 ? "failed" as const : state.status };
  });
}

export type AccessRequest = Awaited<ReturnType<typeof listAccessRequests>>[number];

export async function answerAccessRequest(body: Record<string, unknown>) {
  const { id, decision } = body;
  if (typeof id !== "string" || !/^access-request:[0-9a-f-]{36}$/.test(id) ||
      (decision !== "accepted" && decision !== "refused")) throw new ApiError("Décision invalide.");
  const row = await db().prepare("SELECT id,value,revision,updated_at FROM site_settings WHERE id=?").bind(id).first<Row>();
  if (!row) throw new ApiError("Demande introuvable.", 404);
  const state = JSON.parse(row.value) as State;
  if (state.decision && state.decision !== decision) throw new ApiError("Une autre décision a déjà été enregistrée.", 409);
  if (state.status === "sent") return;
  if (state.status === "sending" && Date.now() - row.updated_at < 60000) throw new ApiError("Un envoi est déjà en cours.", 409);
  const apiKey = config("RESEND_API_KEY"), from = SITE_EMAIL_FROM;
  if (!apiKey || !from) throw new ApiError("Configurez Resend pour envoyer la réponse.", 503);
  let message = {
    subject: "BDG · Réponse à votre demande d’accès",
    text: [`Bonjour ${state.firstName} ${state.lastName},`, "", "Nous sommes désolés, votre demande d’accès à BDG n’a pas été acceptée.", "", "L’équipe BDG"].join("\n"),
    html: undefined as string | undefined,
  };
  if (decision === "accepted") {
    const code = config("ACCESS_EMAIL_CODE");
    if (!code || code.length > 128 || !await verifyGatePassword(code)) {
      throw new ApiError("Configurez ACCESS_EMAIL_CODE avec le code d’accès actif dans le Worker Cloudflare.", 503);
    }
    const site = new URL(config("SITE_ORIGIN") || "https://by-bdg.com");
    if (site.protocol !== "https:" || site.username || site.password) throw new ApiError("L’adresse du site est invalide.", 503);
    message = accessWelcomeEmail(state.firstName, state.lastName, code, site.origin);
  }
  const claimed = { ...state, decision, status: "sending" };
  const updated = await db().prepare("UPDATE site_settings SET value=?, revision=revision+1, updated_at=? WHERE id=? AND revision=?")
    .bind(JSON.stringify(claimed), Date.now(), id, row.revision).run();
  if (!updated.meta.changes) throw new ApiError("La demande a changé. Actualisez la liste.", 409);
  let sent = false;
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json", "Idempotency-Key": `bdg/access/${id.slice(prefix.length)}/${decision}` },
      body: JSON.stringify({ from, to: [state.email], ...message, html: message.html ?? brandedEmail(message.subject, message.text) }),
      signal: AbortSignal.timeout(15000),
    });
    if (response.ok) sent = !!(await response.json() as { id?: string }).id;
  } catch { /* Resend did not confirm the send. */ }
  await db().prepare("UPDATE site_settings SET value=?, revision=revision+1, updated_at=? WHERE id=? AND revision=?")
    .bind(JSON.stringify({ ...claimed, status: sent ? "sent" : "failed" }), Date.now(), id, row.revision + 1).run();
  if (!sent) throw new ApiError("L’envoi n’a pas été confirmé. Réessayez avec la même décision.", 502);
}
