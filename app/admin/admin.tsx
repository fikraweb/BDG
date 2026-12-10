"use client";
import { contentServices } from "@/lib/buyer-services";

import type { PdfCompany } from "@/lib/pdf-company";
import { useEffect, useState } from "react";
import { Building2, BadgePercent, Save, Loader2, ShieldCheck, RefreshCw, Coins, FileStack, LayoutDashboard, BriefcaseBusiness, BadgeCheck, Send, LogOut, Globe2, PanelRight, ChevronDown } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Toaster } from "@/components/ui/sonner";
import { toast } from "sonner";
import { BANNER_TEXT_LIMIT, DEFAULT_FOOTER_BANNER_TEXT } from "@/lib/access-banners";
import AccessCategoryImagesPanel from "@/app/admin/access-category-images-panel";
import AccessPromotionPanel from "@/app/admin/access-promotion-panel";
import RegistrationReviewPanel from "@/app/admin/registration-review-panel";
import AccessRequestsPanel from "@/app/admin/access-requests-panel";
import SecurityPanel from "@/app/admin/security-panel";
import type {SecuritySettings} from "@/lib/security-types";
import EmailPanel from "@/app/admin/email-panel";
import InvitationPanel from "@/app/admin/invitation-panel";
import CompanyContentPanel from "@/app/admin/company-content-panel";
import ServiceRequestsPanel from "@/app/admin/service-requests-panel";
import DocumentsPanel from "@/app/admin/documents-panel";
import PayoutPanel from "@/app/admin/payout-panel";
import type {PayoutRequest} from "@/lib/payout-types";
import { money, calculateRemise } from "@/lib/catalog";
import { socialPlatforms } from "@/lib/social-links";
import { prepareBuyerReturn } from "@/lib/client-visit";
import { BRAND_NAME, COMPANY } from "@/lib/company";
import type { SiteStore } from "@/lib/site-types";

const adminSections = [
  { id: "overview", label: "الطلبات الواردة", icon: LayoutDashboard },
  { id: "documents", label: "الوثائق", icon: FileStack },
  { id: "service-requests", label: "إدارة الأقسام", icon: BriefcaseBusiness },
  { id: "payouts", label: "أرشيف التحويلات", icon: Coins },
  { id: "company", label: "المؤسسة", icon: Building2 },
  { id: "access-category-images", label: "صور أقسام الموقع", icon: Globe2 },
  { id: "access-banners", label: "الأشرطة المتحركة", icon: Globe2 },
  { id: "invitation", label: "البريد والدعوات", icon: Send },
  { id: "registrations", label: "طلبات التسجيل", icon: BadgeCheck },
  { id: "access-requests", label: "طلبات الدخول", icon: ShieldCheck },
  { id: "security", label: "الأمان", icon: ShieldCheck },
] as const;

const companyFields: { key: keyof PdfCompany; label: string; max: number; type?: string; optional?: boolean }[] = [
  { key: "pdfSigner", label: "Nom du signataire des PDF", max: 100, optional: true },
  { key: "name", label: "Nom de l’entreprise", max: 100 }, { key: "phone", label: "Téléphone", max: 30, type: "tel" },
  { key: "email", label: "Email de l’entreprise", max: 254, type: "email" }, { key: "rib", label: "RIB", max: 60 },
  { key: "taxeProfessionnelle", label: "N° TP · Taxe professionnelle", max: 40 }, { key: "cnss", label: "N° CNSS", max: 40 }, { key: "ice", label: "ICE", max: 40 },
];
export default function Admin({ token,onSessionChange,onSessionExpired,onSignOut }: { token:string;onSessionChange:(value:{email:string;token:string})=>void;onSessionExpired:()=>void;onSignOut:()=>void }) {
  const [store, setStore] = useState<SiteStore|null>(null), [company, setCompany] = useState<PdfCompany>({ ...COMPANY });
  const [tab, setTab] = useState<string>("overview");
  const [navigationOpen, setNavigationOpen] = useState(false);
  const [loading, setLoading] = useState(true), [busy, setBusy] = useState(false), [error, setError] = useState("");
  const [security,setSecurity]=useState<SecuritySettings|null>(null);
  const [payoutRequests,setPayoutRequests]=useState<PayoutRequest[]>([]);
  function apply(data: SiteStore & {payoutRequests?:PayoutRequest[];security?:SecuritySettings}) {
    setStore(data);
    if (data.security) setSecurity(data.security);
    if (data.payoutRequests) {
      setPayoutRequests(data.payoutRequests);
    }
  }
  async function load(remiseReference="") {
    setLoading(true); setError("");
    try { const r = await fetch("/api/admin"+(remiseReference?"?remiseReference="+encodeURIComponent(remiseReference):""), { cache: "no-store",headers:{Authorization:"Bearer "+token} }); const data = await r.json() as SiteStore & { error?: string }; if (!r.ok) {if(r.status===403)onSessionExpired();throw new Error(data.error);} apply(data); setCompany(data.settings.company); }
    catch (error) { setError((error as Error).message || "Impossible de charger l’administration."); }
    finally { setLoading(false); }
  }
  useEffect(() => {
    const section = window.location.hash.slice(1);
    if (adminSections.some(item => item.id === section)) setTab(section);
    void load();
  }, []);
  async function save(action: string, values: Record<string,unknown>): Promise<boolean> {
    if (busy) return false;
    setBusy(true); setError("");
    try { const r = await fetch("/api/admin", { method: "POST", headers: { "Content-Type": "application/json",Authorization:"Bearer "+token }, body: JSON.stringify({ action, ...values }) }); const data = await r.json() as SiteStore & { error?: string;payoutRequests?:PayoutRequest[];payoutDelivery?:{status:string};sessionToken?:string;adminEmail?:string }; if (!r.ok) {if(r.status===403)onSessionExpired();throw new Error(data.error);} apply(data); if(data.sessionToken&&data.adminEmail)onSessionChange({email:data.adminEmail,token:data.sessionToken}); if(action==="payout-send"){if(data.payoutDelivery?.status!=="sent"){const message="Code enregistré, mais l’envoi de l’email n’a pas été confirmé. Réessayez avec le même code.";setError(message);toast.error(message);return false;}toast.success("Code de transfert envoyé au bénéficiaire.");return true;} toast.success("Modifications enregistrées."); return true; }
    catch (error) { const message = (error as Error).message || "L’enregistrement a échoué. Réessayez."; setError(message); toast.error(message); return false; }
    finally { setBusy(false); }
  }
  const isLocked = busy || loading;
  const activeTitle = adminSections.find(section => section.id === tab)?.label ?? "الطلبات الواردة";
  return <div className="admin-shell bdg-themed admin-dashboard bdg-arabic-admin" lang="ar" dir="rtl"><Toaster position="top-center"/>
    <header className="admin-header">
      <a className="admin-brand" href="/"><img className="brand-logo" src="/images/bdg-logo.webp" width={32} height={32} alt=""/><span>{BRAND_NAME}<small>الإدارة</small></span></a>
      <div className="admin-header-actions">
        <a className="admin-site-link" href="/marches-publics" onClick={event => {
          if (event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) prepareBuyerReturn();
        }}><Globe2 size={19} aria-hidden="true"/>عرض الموقع</a>
        <button type="button" className="admin-header-signout" aria-label="تسجيل الخروج" onClick={onSignOut}><LogOut size={18} aria-hidden="true"/><span>تسجيل الخروج</span></button>
      </div>
    </header>
    <Tabs className="admin-layout" orientation="vertical" dir="rtl" activationMode="manual" value={tab} onValueChange={value => {
      setTab(value);
      setError("");
      window.history.replaceState(null, "", `#${value}`);
    }}>
      <aside className="admin-navigation" data-open={navigationOpen}>
        <button type="button" className="admin-navigation-toggle" aria-expanded={navigationOpen} aria-controls="admin-sections" onClick={() => setNavigationOpen(open => !open)}>
          <PanelRight size={18} aria-hidden="true"/>أقسام الإدارة<ChevronDown size={16} aria-hidden="true"/>
        </button>
        <TabsList id="admin-sections" className="admin-section-list" aria-label="أقسام الإدارة">
          {adminSections.map(({ id, label, icon: Icon }) => <TabsTrigger value={id} key={id}><Icon size={18} aria-hidden="true"/><span>{label}</span></TabsTrigger>)}
        </TabsList>
      </aside>
      <main className="admin-main">
        <div className="admin-title"><h1>{activeTitle}</h1><button className="secondary-button" onClick={()=>void load()} disabled={isLocked}><RefreshCw size={16}/>تحديث</button></div>
    {error && <div className="admin-error" role="alert">{error}</div>}
    {loading && !store ? <div className="admin-loading"><Loader2 className="spin"/>جارٍ تحميل الإعدادات…</div> : !store ? <button className="primary-button" onClick={()=>void load()}>إعادة المحاولة</button> : <>
    <TabsContent className="admin-tab-panel" value="overview"><ServiceRequestsPanel token={token}/></TabsContent>
    <TabsContent className="admin-tab-panel" value="company"><section className="admin-panel"><div className="admin-panel-heading"><h2>Informations de l’entreprise</h2><p>Ces coordonnées apparaissent sur les nouvelles demandes et leurs PDF.</p></div><form onSubmit={e => { e.preventDefault(); void save("settings-save", { company, remiseRate: store.settings.remiseRate, revision: store.settings.revision }); }}>
      <fieldset disabled={isLocked} className="admin-fields"><label className="field admin-full">Adresse<textarea required maxLength={400} rows={2} value={company.address} onChange={e => setCompany({ ...company, address: e.target.value })}/></label>{companyFields.map(field => <label className={`field${field.key === "name" ? " admin-full" : ""}`} key={field.key}>{field.label}<input type={field.type || "text"} maxLength={field.max} required={!field.optional} value={company[field.key] ?? ""} onChange={e => setCompany({ ...company, [field.key]: e.target.value })}/></label>)}</fieldset>
      <div className="admin-save"><button className="primary-button" disabled={isLocked}>{busy ? <Loader2 className="spin" size={18}/> : <Save size={18}/>}Enregistrer les coordonnées</button></div></form></section>
    <section className="admin-panel bdg-social-settings">
      <div className="admin-panel-heading"><h2>Réseaux sociaux</h2><p>Ajoutez les liens officiels de BDG. Seuls les liens renseignés apparaissent à l’accueil des services.</p></div>
      <form key={store.settings.revision} onSubmit={event => {
        event.preventDefault();
        void save("social-links-save", { ...Object.fromEntries(new FormData(event.currentTarget)), revision: store.settings.revision });
      }}>
        <fieldset className="admin-fields" disabled={isLocked}>
          {socialPlatforms.map(({ id, label, domain }) => <label className="field admin-full" key={id}>
            {label}<input name={id} type="url" maxLength={400} defaultValue={store.settings.socialLinks[id] ?? ""} placeholder={`https://www.${domain}/…`}/>
          </label>)}
        </fieldset>
        <button type="submit" className="primary-button" disabled={isLocked}><Save size={17} aria-hidden="true"/>Enregistrer les liens</button>
      </form>
    </section></TabsContent>
    <TabsContent className="admin-tab-panel" value="access-category-images"><AccessCategoryImagesPanel token={token} onSessionExpired={onSessionExpired}/></TabsContent>
    <TabsContent className="admin-tab-panel" value="access-banners">
      <AccessPromotionPanel key={`promo-${store.settings.revision}`} promotion={store.settings.accessPromotion} revision={store.settings.revision} locked={isLocked} onSave={save}/>
      <section className="admin-panel">
        <div className="admin-panel-heading"><h2>الشريط السفلي</h2></div>
        <form key={`footer-${store.settings.revision}`} onSubmit={event => {
          event.preventDefault();
          const footerText = new FormData(event.currentTarget).get("footerText");
          void save("footer-banner-save", { footerText, revision: store.settings.revision });
        }}>
          <fieldset className="admin-fields" disabled={isLocked}>
            <label className="field admin-full">النص بين الشعارين
              <input name="footerText" dir="auto" required maxLength={BANNER_TEXT_LIMIT} defaultValue={store.settings.accessBanners.footerText ?? DEFAULT_FOOTER_BANNER_TEXT}/>
            </label>
            <div className="admin-full"><button type="submit" className="primary-button">حفظ الشريط السفلي</button></div>
          </fieldset>
        </form>
      </section>
    </TabsContent>
    <TabsContent className="admin-tab-panel" value="invitation"><EmailPanel token={token} onSessionExpired={onSessionExpired}/><InvitationPanel token={token} onSessionExpired={onSessionExpired}/></TabsContent>
    <TabsContent className="admin-tab-panel" value="registrations"><RegistrationReviewPanel token={token} onSessionExpired={onSessionExpired}/></TabsContent>
    <TabsContent className="admin-tab-panel" value="access-requests"><AccessRequestsPanel token={token} onSessionExpired={onSessionExpired}/></TabsContent>
    <TabsContent className="admin-tab-panel" value="security">{security&&<SecurityPanel settings={security} locked={isLocked} onSave={save}/>}</TabsContent>
    <TabsContent className="admin-tab-panel" value="service-requests">
      <div className="bdg-admin-content-list">
        {(Object.keys(contentServices) as (keyof typeof contentServices)[]).map(section => <CompanyContentPanel key={section} section={section} token={token} onSessionExpired={onSessionExpired} entries={store.settings.content[section]} locked={isLocked} onRefresh={()=>void load()} onSave={entry=>save("company-content-save", { ...entry, section, revision:store.settings.revision })}/>)}
      </div>
    </TabsContent>
    <TabsContent className="admin-tab-panel" value="documents"><DocumentsPanel token={token} onSessionExpired={onSessionExpired} company={store.settings.company}/></TabsContent>
    <TabsContent className="admin-tab-panel" value="payouts"><PayoutPanel requests={payoutRequests} locked={isLocked} onSend={values=>save("payout-send",values)} onSearch={q=>void load(q)}/></TabsContent>
    </>}
      </main>
    </Tabs>
  </div>;
}
