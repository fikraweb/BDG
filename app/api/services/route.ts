import { countryCode, countryName } from "@/lib/countries";
import { money } from "@/lib/catalog";
import { adminFailure, checkAdminOrigin, limitedBody, requireAdmin } from "@/lib/admin-auth";
import { isServiceRequestKind, type ServiceRequest } from "@/lib/buyer-services";
import { ApiError, db, hash, session, textField } from "@/lib/server";

function reply(value: unknown, status = 200) {
  return Response.json(value, { status, headers: { "Cache-Control": "no-store" } });
}

export async function GET(request: Request) {
  if (new URL(request.url).searchParams.get("mine") === "1") {
    try {
      const { buyer } = await session(request, true);
      if (!buyer) return reply({ error: "سجّل الدخول لعرض طلباتك." }, 401);
      const rows = await db().prepare(
        `SELECT id, kind, subject, created_at AS createdAt
         FROM buyer_service_requests WHERE buyer_id = ?
         ORDER BY created_at DESC, id DESC LIMIT 100`,
      ).bind(buyer.id).all<Pick<ServiceRequest, "id" | "kind" | "subject" | "createdAt">>();
      return reply({ requests: rows.results });
    } catch (error) {
      if (error instanceof ApiError) return reply({ error: error.message }, error.status);
      return reply({ error: "تعذّر تحميل الطلبات." }, 503);
    }
  }
  try {
    await requireAdmin(request);
    const rows = await db().prepare(
      `SELECT r.id, r.kind, r.subject, r.message, b.name, b.email, r.created_at AS createdAt
       FROM buyer_service_requests r JOIN buyers b ON b.id = r.buyer_id
       ORDER BY r.created_at DESC LIMIT 100`,
    ).all<ServiceRequest>();
    return reply({ requests: rows.results });
  } catch (error) {
    return adminFailure(error);
  }
}

function projectRequest(kind: string, fields: Record<string, unknown>) {
  const country = countryCode(fields.maitreOuvrage);
  if (!country) throw new ApiError("اختر البلد من اللائحة.");
  const title = textField(fields.subject, "عنوان الطلب", 160);
  const message = textField(fields.message, "رسالة الطلب", 3000);
  const sector = textField(fields.sector, "القطاع المعني", 160);
  const body = [`البلد: ${countryName(country)}`, `القطاع: ${sector}`];
  if (kind !== "livraison") {
    const amount = textField(fields.montant, "الميزانية المقترحة", 32)
      .replace(/[٠-٩]/g, digit => String(digit.charCodeAt(0) - 1632))
      .replace(/[۰-۹]/g, digit => String(digit.charCodeAt(0) - 1776))
      .replace(/[ \u00a0\u202f٬]/g, "").replace(/[,٫]/, ".");
    if (!/^\d{1,11}(?:\.\d{1,2})?$/.test(amount) || Number(amount) <= 0 || Number(amount) > 1e10) {
      throw new ApiError("أدخل ميزانية موجبة بمنزلتين عشريتين على الأكثر.");
    }
    body.push(`الميزانية المقترحة: ${money(Number(amount))}`);
  }
  body.push(`رسالة الطلب:\n${message}`);
  return { title, body: body.join("\n") };
}

export async function POST(request: Request) {
  try {
    const { buyer } = await session(request, true);
    checkAdminOrigin(request);
    if (!request.headers.get("content-type")?.startsWith("application/json")) throw new ApiError("الطلب غير صالح.");
    let data: unknown;
    try {
      data = JSON.parse(new TextDecoder().decode(await limitedBody(request, 32000)));
    } catch (error) {
      if (error instanceof ApiError) throw error;
      throw new ApiError("الطلب غير صالح.");
    }
    if (!data || typeof data !== "object" || Array.isArray(data)) throw new ApiError("الطلب غير صالح.");
    const fields = data as Record<string, unknown>;
    const { kind, subject, message, key } = fields;
    if (!isServiceRequestKind(kind) || typeof key !== "string" || !/^[0-9a-f-]{36}$/i.test(key)) {
      throw new ApiError("الطلب غير صالح.");
    }
    const { title, body } = kind === "echanges"
      ? { title: textField(subject, "الموضوع", 160), body: textField(message, "الرسالة", 3000) }
      : projectRequest(kind, fields);
    const reference = "BDG-" + (await hash(buyer!.id + ":" + kind + ":" + key)).slice(0, 16).toUpperCase();
    await db().prepare(
      `INSERT INTO buyer_service_requests (id, buyer_id, kind, subject, message, created_at)
       VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO NOTHING`,
    ).bind(reference, buyer!.id, kind, title, body, Date.now()).run();
    return reply({ reference }, 201);
  } catch (error) {
    if (error instanceof ApiError) return reply({ error: error.message }, error.status);
    console.error("BDG service request failed", error instanceof Error ? error.message : "unknown");
    return reply({ error: "تعذّر تسجيل الطلب. حاول مرة أخرى." }, 503);
  }
}
