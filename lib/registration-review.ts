import { isCountryCode } from "@/lib/countries";
import { ApiError, db } from "@/lib/server";

export const identityMaxBytes = 1_048_576;

export function registrationCountry(value: unknown) {
  if (!isCountryCode(value)) throw new ApiError("Choisissez un pays dans la liste.");
  return value;
}

export function identityDocument(value: unknown) {
  if (typeof value !== "string" || value.length > 1_399_000) throw new ApiError("Ajoutez un justificatif d’identité de 1 Mo maximum.");
  const match = /^data:(application\/pdf|image\/jpeg|image\/png);base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
  if (!match) throw new ApiError("Formats acceptés : PDF, JPG et PNG.");
  let binary: string;
  try { binary = atob(match[2]); }
  catch { throw new ApiError("Le fichier est illisible."); }
  const type = match[1];
  const signature = type === "application/pdf" ? "%PDF-" : type === "image/jpeg" ? "\xff\xd8\xff" : "\x89PNG\r\n\x1a\n";
  if (!binary.startsWith(signature) || binary.length > identityMaxBytes) throw new ApiError("Le justificatif est invalide ou dépasse 1 Mo.");
  return { type, data: match[2] };
}

export type RegistrationReview = {
  id: string;
  name: string;
  email: string;
  phone: string;
  country: string;
  status: "pending" | "accepted" | "refused";
  createdAt: number;
  hasDocument: boolean;
};

export async function listRegistrationReviews() {
  const rows = await db().prepare(`SELECT b.id, b.name, b.email, b.phone,
    json_extract(s.value,'$.country') AS country, json_extract(s.value,'$.status') AS status,
    json_extract(s.value,'$.createdAt') AS createdAt,
    EXISTS(SELECT 1 FROM site_settings doc WHERE doc.id='identity-document:' || b.id) AS hasDocument
    FROM site_settings s JOIN buyers b ON s.id='registration-review:' || b.id
    WHERE s.id GLOB 'registration-review:*'
    ORDER BY CASE WHEN json_extract(s.value,'$.status')='pending' THEN 0 ELSE 1 END,
      json_extract(s.value,'$.createdAt') DESC LIMIT 100`).all<Omit<RegistrationReview, "hasDocument"> & { hasDocument: number }>();
  return rows.results.map(row => ({ ...row, hasDocument: !!row.hasDocument }));
}

export function validateReviewId(value: unknown) {
  if (typeof value !== "string" || !/^[a-f0-9-]{36}$/i.test(value)) throw new ApiError("Inscription invalide.");
  return value;
}

export async function downloadIdentityDocument(id: string) {
  const row = await db().prepare("SELECT value FROM site_settings WHERE id=?").bind("identity-document:" + id).first<{ value: string }>();
  if (!row) throw new ApiError("Justificatif introuvable.", 404);
  const { type, data } = JSON.parse(row.value) as ReturnType<typeof identityDocument>;
  const file = Uint8Array.from(atob(data), character => character.charCodeAt(0));
  const extension = type === "application/pdf" ? "pdf" : type === "image/png" ? "png" : "jpg";
  return new Response(file, { headers: {
    "Content-Type": type,
    "Content-Disposition": `attachment; filename="justificatif-${id}.${extension}"`,
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
  } });
}

export async function decideRegistration(id: string, decision: unknown) {
  if (decision !== "accepted" && decision !== "refused") throw new ApiError("Décision invalide.");
  const result = await db().prepare(`UPDATE site_settings SET value=json_set(value,'$.status',?),
    revision=revision+1,updated_at=? WHERE id=? AND json_extract(value,'$.status')='pending'
    AND EXISTS(SELECT 1 FROM site_settings WHERE id=?)`)
    .bind(decision, Date.now(), "registration-review:" + id, "identity-document:" + id).run();
  if (!result.meta.changes) throw new ApiError("Cette inscription a déjà été traitée ou son document est indisponible.", 409);
}
