import { answerAccessRequest, createAccessRequest, listAccessRequests } from "@/lib/access-requests";
import { adminFailure, checkAdminOrigin, limitedBody, requireAdmin } from "@/lib/admin-auth";
import { ApiError } from "@/lib/server";

export const dynamic = "force-dynamic";
const reply = (data: unknown, status = 200) => Response.json(data, { status, headers: { "Cache-Control": "no-store" } });

async function readBody(request: Request): Promise<Record<string, unknown>> {
  if (!request.headers.get("content-type")?.startsWith("application/json")) throw new ApiError("Requête invalide.");
  const bytes = await limitedBody(request, 10000);
  let body;
  try { body = JSON.parse(new TextDecoder().decode(bytes)); }
  catch { throw new ApiError("Requête invalide."); }
  if (!body || typeof body !== "object" || Array.isArray(body)) throw new ApiError("Requête invalide.");
  return body;
}

export async function POST(request: Request) {
  try {
    checkAdminOrigin(request);
    await createAccessRequest(await readBody(request), request);
    return reply({ received: true }, 202);
  } catch (error) { return adminFailure(error); }
}

export async function GET(request: Request) {
  try {
    await requireAdmin(request);
    return reply({ requests: await listAccessRequests() });
  } catch (error) { return adminFailure(error); }
}

export async function PATCH(request: Request) {
  try {
    await requireAdmin(request);
    checkAdminOrigin(request);
    await answerAccessRequest(await readBody(request));
    return reply({ requests: await listAccessRequests() });
  } catch (error) { return adminFailure(error); }
}
