import { saveAccessCategoryImage } from "@/lib/access-category-store";
import { promotionImageLimit } from "@/lib/access-promotion";
import { sendInvitation } from "@/lib/invitations";
import { adminFailure, checkAdminOrigin, limitedBody, requireAdmin } from "@/lib/admin-auth";
import { readPayoutRequests, sendPayoutCode } from "@/lib/payouts";
import { publicSecurity,saveAdminCredentials,saveGatePassword } from "@/lib/security";
import { ApiError } from "@/lib/server";
import { readSettings, saveSettings, saveAccessBanners, saveFooterBanner, saveCompanyContent, saveSocialLinks, saveAccessPromotion } from "@/lib/site-store";

export const dynamic = "force-dynamic";
const json = (value: unknown,cookie?:string) => Response.json(value, { headers: { "Cache-Control": "no-store",...(cookie?{"Set-Cookie":cookie}:{}) } });
export async function GET(request: Request) {
  try { await requireAdmin(request); return json({settings:await readSettings(), products:[],security:await publicSecurity(),payoutRequests:await readPayoutRequests(new URL(request.url).searchParams.get("remiseReference")||"")}); } catch (error) { return adminFailure(error); }
}
export async function POST(request: Request) {
  try {
    await requireAdmin(request); checkAdminOrigin(request);
    if (!(request.headers.get("content-type") || "").startsWith("application/json")) throw new ApiError("Requête invalide.");
    let body: Record<string, unknown>;
    try { body = JSON.parse(new TextDecoder().decode(await limitedBody(request, promotionImageLimit + 20000))); } catch (error) { if (error instanceof ApiError) throw error; throw new ApiError("Requête invalide."); }
    if (!body || typeof body !== "object" || Array.isArray(body)) throw new ApiError("Requête invalide.");
    if (body.action === "invitation-send") {
      await sendInvitation(body);
      return json({ sent: true });
    }
    if (body.action === "access-category-image-save") {
      await saveAccessCategoryImage(body);
      return json({ saved: true });
    }
    let payoutDelivery,credentialChange;
    if(body.action==="access-password-save")await saveGatePassword(body);
    else if(body.action==="admin-credentials-save")credentialChange=await saveAdminCredentials(body,request);
    else if(body.action==="payout-send")payoutDelivery=await sendPayoutCode(body);
    else if (body.action === "company-content-save") await saveCompanyContent(body);
    else if (body.action === "social-links-save") await saveSocialLinks(body);
    else if (body.action === "settings-save") await saveSettings(body);
    else if (body.action === "access-promotion-save") await saveAccessPromotion(body);
    else if (body.action === "access-banners-save") await saveAccessBanners(body);
    else if (body.action === "footer-banner-save") await saveFooterBanner(body);
    else throw new ApiError("Action inconnue.");
    return json({settings:await readSettings(), products:[],security:await publicSecurity(),payoutRequests:await readPayoutRequests(),...(payoutDelivery?{payoutDelivery}:{}),...(credentialChange?{adminEmail:credentialChange.email,sessionToken:credentialChange.sessionToken}:{})},credentialChange?credentialChange.cookie:undefined);
  } catch (error) { return adminFailure(error); }
}
