import { contentServices } from "@/lib/buyer-services";
import type { PdfCompany } from "@/lib/pdf-company";
import { emptyAccessPromotion, promotionImageLimit, promotionTextLimit } from "@/lib/access-promotion";
import { socialPlatforms, type SocialLinks } from "@/lib/social-links";
import { BANNER_TEXT_LIMIT, DEFAULT_ACCESS_BANNERS, FLAG_CATALOG_VERSION, OIC_FLAG_CODES, isFlagCode } from "@/lib/access-banners";
import { REMISE_RATE } from "@/lib/catalog";
import type { CompanyContentEntry, SiteSettings } from "@/lib/site-types";
import { COMPANY } from "@/lib/company";
import { ApiError, db, emailField, phoneField, textField } from "@/lib/server";
type SettingsRow = { value: string; revision: number };
export async function readSettings(): Promise<SiteSettings> {
  let row = await db().prepare("SELECT value,revision FROM site_settings WHERE id='main'").first<SettingsRow>();
  if (!row) {
    await db().prepare("INSERT OR IGNORE INTO site_settings (id,value,revision,updated_at) VALUES ('main',?,1,?)")
      .bind(JSON.stringify({ company: COMPANY, remiseRate: REMISE_RATE }), Date.now()).run();
    row = await db().prepare("SELECT value,revision FROM site_settings WHERE id='main'").first<SettingsRow>();
  }
  if (!row) throw new Error("Site settings unavailable");
  const stored = JSON.parse(row.value) as Omit<SiteSettings, "revision">;
  const accessPromotion = stored.accessPromotion ?? emptyAccessPromotion;
  const socialLinks = stored.socialLinks ?? {};
  const previousContent: Partial<SiteSettings["content"]> = stored.content ?? {};
  const content = { destitutions: [], nominations: [], decisions: [], references: [], otherServices: [], ...previousContent };
  const accessBanners = stored.accessBanners ?? DEFAULT_ACCESS_BANNERS;
  if (accessBanners.flagCatalogVersion !== FLAG_CATALOG_VERSION) {
    return { ...stored, content, socialLinks, accessPromotion, revision: row.revision, accessBanners: {
      ...accessBanners,
      flags: [...OIC_FLAG_CODES],
      flagCatalogVersion: FLAG_CATALOG_VERSION,
    } };
  }
  return { ...stored, content, socialLinks, accessPromotion, accessBanners, revision: row.revision };
}

export async function readPublicSettings(): Promise<SiteSettings> {
  const settings = await readSettings();
  const accessPromotion = settings.accessPromotion.enabled
    ? { ...settings.accessPromotion, image: `/api/access-promotion?v=${settings.revision}` }
    : emptyAccessPromotion;
  const { pdfSigner: _pdfSigner, ...company } = settings.company;
  const content = Object.fromEntries(Object.entries(settings.content).map(([section, entries]) => [section, entries.filter(entry => entry.visible)])) as SiteSettings["content"];
  return { ...settings, company, accessPromotion, content };
}

function cleanText(value: unknown, label: string, max: number) {
  const text = textField(value, label, max);
  if (/[\u0000-\u001f\u007f]/.test(text)) throw new ApiError(label + " contient un caractère invalide.");
  return text;
}
function revision(value: unknown) {
  if (!Number.isSafeInteger(value) || Number(value) < 1) throw new ApiError("Version invalide. Actualisez la page.");
  return Number(value);
}
export async function saveSettings(body: Record<string, unknown>) {
  const settings = await readSettings();
  if (!body.company || typeof body.company !== "object" || Array.isArray(body.company)) throw new ApiError("Informations de société invalides.");
  const input = body.company as Record<string, unknown>;
  const company: PdfCompany = {
    name: cleanText(input.name, "Le nom de l’entreprise", 100), address: textField(input.address, "L’adresse", 400),
    phone: phoneField(input.phone), email: emailField(input.email),
    rib: cleanText(input.rib, "Le RIB", 60), taxeProfessionnelle: cleanText(input.taxeProfessionnelle, "Le N° TP", 40),
    cnss: cleanText(input.cnss, "Le N° CNSS", 40), ice: cleanText(input.ice, "L’ICE", 40),
    pdfSigner: input.pdfSigner === undefined ? settings.company.pdfSigner : input.pdfSigner === "" ? "" : cleanText(input.pdfSigner, "Le nom du signataire", 100),
  };
  const rate = body.remiseRate;
  if (typeof rate !== "number" || !Number.isFinite(rate) || rate < 0 || rate > 100 || Math.abs(rate * 100 - Math.round(rate * 100)) > 1e-8) throw new ApiError("La remise doit être comprise entre 0 et 100 %, avec deux décimales au maximum.");
  await updateSettings({ ...settings, company, remiseRate: rate }, revision(body.revision));
}

export async function saveAccessBanners(body: Record<string, unknown>) {
  const settings = await readSettings();
  const flags = body.flags;
  if (!Array.isArray(flags) || flags.length < 1 || flags.length > OIC_FLAG_CODES.length || !flags.every(isFlagCode) || new Set(flags).size !== flags.length) throw new ApiError("Sélectionnez au moins un drapeau, sans doublon.");
  const accessBanners = { ...settings.accessBanners, brandText: cleanText(body.brandText, "Le texte du bandeau supérieur", BANNER_TEXT_LIMIT), welcomeText: cleanText(body.welcomeText, "Le texte du bandeau inférieur", BANNER_TEXT_LIMIT), flags, flagCatalogVersion: FLAG_CATALOG_VERSION };
  await updateSettings({ ...settings, accessBanners }, revision(body.revision));
}

export async function saveFooterBanner(body: Record<string, unknown>) {
  const footerText = cleanText(body.footerText, "نص الشريط السفلي", BANNER_TEXT_LIMIT);
  const settings = await readSettings();
  await updateSettings({ ...settings, accessBanners: { ...settings.accessBanners, footerText } }, revision(body.revision));
}

export async function saveCompanyContent(body: Record<string, unknown>) {
  const { section, id, visible } = body;
  if (typeof section !== "string" || !Object.hasOwn(contentServices, section) ||
      typeof id !== "string" || !/^[0-9a-f-]{36}$/i.test(id) || typeof visible !== "boolean") {
    throw new ApiError("Contenu invalide.");
  }
  const entry: CompanyContentEntry = {
    id,
    title: cleanText(body.title, "Le titre", 120),
    description: textField(body.description, "La description", 1500),
    visible,
  };
  const settings = await readSettings();
  const category = section as keyof typeof contentServices;
  const current = settings.content[category];
  const index = current.findIndex(item => item.id === id);
  if (index < 0 && current.length >= 100) throw new ApiError("Cette rubrique contient déjà 100 entrées.");
  const entries = [...current];
  if (index < 0) entries.unshift(entry);
  else entries[index] = entry;
  await updateSettings({ ...settings, content: { ...settings.content, [category]: entries } }, revision(body.revision));
}

export async function saveSocialLinks(body: Record<string, unknown>) {
  const socialLinks: SocialLinks = {};
  for (const { id, label, domain } of socialPlatforms) {
    const value = body[id];
    if (value === "") continue;
    const text = typeof value === "string" ? value.trim() : "";
    const url = text.length <= 400 ? URL.parse(text) : null;
    if (!url || url.protocol !== "https:" || url.username || url.password || url.port ||
        (url.hostname !== domain && url.hostname !== "www." + domain) || url.pathname === "/") {
      throw new ApiError(`Saisissez un lien HTTPS valide vers votre profil ${label}.`);
    }
    socialLinks[id] = url.href;
  }
  const settings = await readSettings();
  await updateSettings({ ...settings, socialLinks }, revision(body.revision));
}

export async function saveAccessPromotion(body: Record<string, unknown>) {
  const { enabled, image } = body;
  if (typeof enabled !== "boolean" || typeof image !== "string" || image.length > promotionImageLimit || typeof body.text !== "string") {
    throw new ApiError("Bandeau publicitaire invalide.");
  }
  const text = body.text.trim();
  if (text.length > promotionTextLimit) throw new ApiError("Le texte du bandeau est trop long.");
  if (enabled && (!image || !text)) throw new ApiError("Ajoutez une image et un texte avant d’afficher le bandeau.");
  if (image) {
    if (!/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(image)) throw new ApiError("L’image du bandeau est invalide.");
    let bytes;
    try { bytes = atob(image.slice("data:image/jpeg;base64,".length)); }
    catch { throw new ApiError("L’image du bandeau est invalide."); }
    if (!bytes.endsWith("\xff\xd9")) throw new ApiError("L’image du bandeau est incomplète.");
  }
  const settings = await readSettings();
  await updateSettings({ ...settings, accessPromotion: { enabled, image, text } }, revision(body.revision));
}

async function updateSettings({ revision: storedRevision, ...settings }: SiteSettings, expectedRevision: number) {
  if (storedRevision !== expectedRevision) throw new ApiError("Les paramètres ont changé dans une autre fenêtre. Actualisez avant d’enregistrer.", 409);
  const result = await db().prepare("UPDATE site_settings SET value=?,revision=revision+1,updated_at=? WHERE id='main' AND revision=?").bind(JSON.stringify(settings), Date.now(), expectedRevision).run();
  if (!result.meta.changes) throw new ApiError("Les paramètres ont changé dans une autre fenêtre. Actualisez avant d’enregistrer.", 409);
}
