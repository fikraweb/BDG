import type { contentServices } from "@/lib/buyer-services";
import type { PdfCompany } from "@/lib/pdf-company";
import type { AccessPromotion } from "@/lib/access-promotion";
import type { SocialLinks } from "@/lib/social-links";
import type { AccessBanners } from "@/lib/access-banners";
import type { Product } from "@/lib/catalog";

export type Catalogue = "office" | "moroccan";
export type ManagedProduct = Product & { catalogue: Catalogue; active: boolean; demonstration: boolean; position: number; revision: number };
export type CompanyContentSection = keyof typeof contentServices;
export type CompanyContentEntry = { id: string; title: string; description: string; visible: boolean };
export type CompanyContent = Record<CompanyContentSection, CompanyContentEntry[]>;

export type SiteSettings = { company: PdfCompany; content: CompanyContent; socialLinks: SocialLinks; accessBanners: AccessBanners; accessPromotion: AccessPromotion; remiseRate: number; revision: number };
export type SiteStore = { settings: SiteSettings; products: ManagedProduct[] };
