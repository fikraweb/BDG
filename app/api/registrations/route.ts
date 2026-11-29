import { registerAccount } from "@/lib/accounts";
import { adminFailure, checkAdminOrigin, limitedBody, requireAdmin } from "@/lib/admin-auth";
import { decideRegistration, downloadIdentityDocument, listRegistrationReviews, validateReviewId } from "@/lib/registration-review";
import { ApiError, session } from "@/lib/server";

export const dynamic = "force-dynamic";
const reply = (data: unknown, status = 200) => Response.json(data, { status, headers: { "Cache-Control": "private, no-store" } });

async function readBody(request: Request, limit: number): Promise<Record<string, unknown>> {
  if (!request.headers.get("content-type")?.startsWith("application/json")) throw new ApiError("Requête invalide.");
  const bytes = await limitedBody(request, limit);
  let body;
  try { body = JSON.parse(new TextDecoder().decode(bytes)); }
  catch { throw new ApiError("Requête invalide."); }
  if (!body || typeof body !== "object" || Array.isArray(body)) throw new ApiError("Requête invalide.");
  return body;
}

export async function POST(request: Request) {
  try {
    checkAdminOrigin(request);
    await session(request);
    return reply(await registerAccount(request, await readBody(request, 1_410_000)), 202);
  } catch (error) { return adminFailure(error); }
}

export async function GET(request: Request) {
  try {
    await requireAdmin(request);
    const id = new URL(request.url).searchParams.get("document");
    if (id !== null) return await downloadIdentityDocument(validateReviewId(id));
    return reply({ requests: await listRegistrationReviews() });
  } catch (error) { return adminFailure(error); }
}

export async function PATCH(request: Request) {
  try {
    await requireAdmin(request);
    checkAdminOrigin(request);
    const body = await readBody(request, 5000);
    await decideRegistration(validateReviewId(body.id), body.decision);
    return reply({ requests: await listRegistrationReviews() });
  } catch (error) { return adminFailure(error); }
}
