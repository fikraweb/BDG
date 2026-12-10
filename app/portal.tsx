"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { socialPlatforms } from "@/lib/social-links";
import { DEFAULT_FOOTER_BANNER_TEXT, flagName, type FlagCode } from "@/lib/access-banners";
import CountrySelect from "@/app/country-select";
import AccessRequestDialog from "@/app/access-request-dialog";
import AccessNotice from "@/app/access-notice";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import AccessFurnitureMenu from "@/app/access-furniture-menu";
import BuyerService from "@/app/buyer-service";
import { extraServices, isExtraService } from "@/lib/buyer-services";
import { flushSync } from "react-dom";
import { useRouter } from "next/navigation";
import { LockKeyhole, Eye, EyeOff, ShieldCheck, LogOut, Calculator, Clock, CheckCircle2, ChevronRight, UserRound, Mail, Phone, Loader2, Download, BadgePercent, X } from "lucide-react";
import { initializeClientVisit, endClientVisit, finishClientPage, isInternalVisitExit, prepareAdminVisit, forgetClientContinuation } from "@/lib/client-visit";
import type { DocumentKind } from "@/lib/document-types";
import { arabicDocumentTitles } from "@/lib/document-arabic";
import DocumentRequests from "@/app/document-requests";
import AccountPanel from "@/app/account-panel";
import BuyerMenu, { ServiceIcon } from "@/app/buyer-menu";
import { buyerDestination, buyerPageId, buyerServiceGroups, paths } from "@/lib/buyer-navigation";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { Toaster } from "@/components/ui/sonner";
import { toast } from "sonner";
import { type PriceQuote, type Buyer } from "@/lib/catalog";
import type { SiteSettings, SiteStore } from "@/lib/site-types";
import { BRAND_NAME } from "@/lib/company";

type ApiReply = { error?: string; next: string; buyer: Buyer | null; authenticated: boolean; hasAccount: boolean; orderId: string; total?: number; summary?: PriceQuote; pdfUrl?: string; notification?: string; customerNotification?: string; store?: SiteStore; isAdmin?: boolean };
async function api(action:string,data:Record<string,unknown>={}) {await initializeClientVisit();const r=await fetch("/api/tawzala",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action,...data})});const result=await r.json() as ApiReply;if(!r.ok)throw Object.assign(new Error(result.error||"La demande n’a pas pu être enregistrée."),{status:r.status});return result;}
function BuyerBreadcrumb({ title, onHome }: { title: string; onHome: () => void }) {
 return <nav className="bdg-buyer-breadcrumb" aria-label="مسار التنقل">
  <button type="button" onClick={onHome}>الرئيسية</button>
  <ChevronRight size={15} aria-hidden="true"/>
  <span aria-current="page">{title}</span>
 </nav>;
}
function Brand({name=BRAND_NAME}:{name?:string}) {
 return <span className="brand"><img className="brand-logo" src="/images/bdg-logo.webp" width={32} height={32} alt=""/><span className="brand-word">{name}</span></span>;
}
function AccessStrip({label, children, className = ""}:{label:string;children:React.ReactNode;className?:string}) {
 return <div className={`access-strip ${className}`} style={{ overflow: "hidden", maxHeight: 68 }}>
  <span className="sr-only">{label}</span>
  <div className="access-strip-track" aria-hidden="true">
   {[0, 1].map(group=><div className="access-strip-group" key={group}>
    {[0, 1, 2].map(item=><span className="access-strip-item" key={item}>{children}</span>)}
   </div>)}
  </div>
 </div>;
}
function FlagStrip({ flags }: { flags: FlagCode[] }) {
 const flagCount = flags.length + 1;
 const repeats = Math.ceil(40 / flagCount);
 return <div className="access-strip access-flag-strip" style={{ overflow: "hidden", maxHeight: 64 }}>
  <span className="sr-only">Drapeaux : دولة مالك الملك، {flags.map(flagName).join(", ")}</span>
  <div className="access-strip-track" style={{ animationDuration: `${repeats * flagCount * 4}s` }} aria-hidden="true">
   {[0, 1].map(group => <div className="access-flag-group" key={group}>
    {Array.from({ length: repeats }, (_, repeat) => <span className="access-flag-cycle" key={repeat}>
     <span className="access-flag bdg-blue-flag" title="دولة مالك الملك"><img src="/images/tawzala-crown.png" alt="" width={35} height={17}/></span>
     {flags.map(code => <span className="access-flag" key={code}><svg width={48} height={32} focusable="false"><use href={`/images/access-flags.svg#${code}`}/></svg></span>)}
    </span>)}
   </div>)}
  </div>
 </div>;
}
function BdgIdentityStrip() {
 const items = [
  { text: "دولة مالك الملك", image: "/images/tawzala-crown.png", flag: true },
  { text: "المخابرات الإلهية", image: "/images/bdg-logo.webp" },
  { text: "الحرص إلهي", image: "/images/divine-guard-marquee.webp" },
  { text: "إله ملكوث سمواث الحي الذي لا يموت" },
 ];
 return <AccessStrip label={items.map(({ text }) => text).join("، ")} className="bdg-identity-strip">
  {items.map(({ text, image, flag }) => <span className="bdg-identity-item" key={text}>
   {image && <span className={flag ? "bdg-identity-icon bdg-blue-flag" : "bdg-identity-icon"}>
    <img src={image} alt="" width={32} height={28}/>
   </span>}
   <span>{text}</span>
  </span>)}
 </AccessStrip>;
}
function RegistrationBackground() {
 const video = useRef<HTMLVideoElement>(null);

 useEffect(() => {
  const player = video.current;
  if (!player) return;
  const phone = window.matchMedia("(max-width: 640px)");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  function syncPlayback() {
   if (!player) return;
   const asset = phone.matches ? "registration-background-mobile" : "registration-background";
   const source = `/videos/${asset}.mp4`;
   player.poster = `/images/${asset}.webp`;
   if (player.getAttribute("src") !== source) player.src = source;
   if (reducedMotion.matches) player.pause();
   else void player.play().catch(() => {});
  }
  syncPlayback();
  phone.addEventListener("change", syncPlayback);
  reducedMotion.addEventListener("change", syncPlayback);
  return () => {
   phone.removeEventListener("change", syncPlayback);
   reducedMotion.removeEventListener("change", syncPlayback);
  };
 }, []);

 return <video ref={video} className="registration-background" aria-hidden="true" muted playsInline loop preload="none" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", pointerEvents: "none" }}/>;
}
function Field({label,icon,children}:{label:string;icon?:React.ReactNode;children:React.ReactNode}) {return <label className="field"><span>{label}</span><span className="input-wrap">{icon&&<span className="input-icon">{icon}</span>}{children}</span></label>;}
export default function Portal({initialScreen,initialAccountMode="signup",initialSettings,initialDocumentKind=null}:{initialDocumentKind?:DocumentKind|null;initialScreen:string;initialAccountMode?:"signup"|"signin";initialSettings:SiteSettings}) {
 const [accountOpen,setAccountOpen]=useState(false),[documentKind,setDocumentKind]=useState<DocumentKind|null>(initialDocumentKind);
 const [store,setStore]=useState<SiteStore>({settings:initialSettings,products:[]});
 const brandName=BRAND_NAME;
 const router=useRouter(); const [screen,setScreen]=useState(initialScreen),[buyer,setBuyer]=useState<Buyer|null>(null),[authenticated,setAuthenticated]=useState(false),[ready,setReady]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState("");
 const [passwordVisible,setPasswordVisible]=useState(false);
 const [registrationNotice,setRegistrationNotice]=useState("");
 const [hasAccount,setHasAccount]=useState(false),[accountMode,setAccountMode]=useState<"signup"|"signin">(initialAccountMode),[accountPasswordVisible,setAccountPasswordVisible]=useState(false);
 const [registrationConfirmed, setRegistrationConfirmed] = useState(false);
 const signupTab = useRef<HTMLButtonElement>(null);
 const signinTab = useRef<HTMLButtonElement>(null);
 function selectAccountMode(mode: "signup" | "signin") {
  setAccountMode(mode);
  setRegistrationConfirmed(false);
  setError("");
  setRegistrationNotice("");
  setAccountPasswordVisible(false);
  window.history.replaceState(null, "", mode === "signin" ? "/inscription?mode=connexion" : "/inscription");
 }
 function cancelRegistration() {
  selectAccountMode("signin");
  requestAnimationFrame(() => signinTab.current?.focus());
 }
 const authEpoch=useRef(0);
 function go(next: string, entry?: "signup" | "signin") { navigate(next, entry); }
 function selectBuyerPage(next: string) {
  const legacyKind = next === "legacyDelivery" ? "livraison" : next === "legacySamples" ? "echantillons" : next === "facture" ? next : null;
  setDocumentKind(legacyKind);
  setScreen(legacyKind ? "requests" : next);
  setError("");
 }
 function navigate(next:string,entry?:"signup"|"signin"){
  selectBuyerPage(next);
  if(entry)setAccountMode(entry);
  const href=buyerDestination(next)+(next==="register"&&entry==="signin"?"?mode=connexion":"");
  if(ready&&buyer&&hasAccount&&screen!=="access"&&screen!=="register"&&next!=="access"&&next!=="register"){
   if(window.location.pathname+window.location.search!==href)window.history.pushState(null,"",href);
  }else{
   router.push(href);
  }
  window.scrollTo({top:0,behavior:"instant"});
 }
 useEffect(()=>{
  if(!ready||!buyer||!hasAccount)return;
  function restoreBuyerPage(){
   const next=buyerPageId(window.location.pathname,new URLSearchParams(window.location.search));
   if(!next)return;
   selectBuyerPage(next);
  }
  window.addEventListener("popstate",restoreBuyerPage);
  return()=>window.removeEventListener("popstate",restoreBuyerPage);
 },[ready,buyer,hasAccount]);
 useEffect(()=>{setDocumentKind(initialDocumentKind);},[initialDocumentKind]);
 useEffect(()=>{setScreen(initialScreen);setError("");window.scrollTo({top:0,behavior:"instant"});},[initialScreen]);
 useEffect(()=>{if(initialScreen==="register"){setAccountMode(initialAccountMode);setRegistrationConfirmed(false);setAccountPasswordVisible(false);}},[initialScreen,initialAccountMode]);
 useEffect(()=>{let active=true;const epoch=authEpoch.current;initializeClientVisit().then(()=>fetch("/api/tawzala",{cache:"no-store"})).then(async r=>{const d=await r.json() as ApiReply;if(!r.ok)throw new Error(d.error);if(active&&epoch===authEpoch.current){if(d.store)setStore(d.store);setBuyer(d.buyer);setHasAccount(!!d.hasAccount);setAuthenticated(d.authenticated);setReady(true);}}).catch(e=>{if(active&&epoch===authEpoch.current){setReady(true);setError(e.message||"Impossible de charger votre espace.");}});return()=>{active=false;}},[initialScreen]);
 useEffect(()=>{if(!ready||screen==="access")return;if(!authenticated){router.replace("/");setScreen("access");}else if(!buyer&&screen!=="register"){setAccountMode("signin");router.replace("/inscription?mode=connexion");setScreen("register");}else if(buyer&&!hasAccount&&screen!=="register"){router.replace("/inscription");setScreen("register");}else if(buyer&&hasAccount&&screen==="register"){router.replace("/marches-publics");setScreen("hub");}},[ready,authenticated,buyer,hasAccount,screen,router]);
 function clearPrivateSpace(){authEpoch.current++;setReady(true);setBusy(false);setBuyer(null);setAuthenticated(false);setHasAccount(false);setAccountOpen(false);setPasswordVisible(false);setAccountPasswordVisible(false);setStore(value=>({...value,products:[]}));setScreen("access");setError("");}
 useEffect(()=>{
  function leave(){if(isInternalVisitExit())return;flushSync(clearPrivateSpace);finishClientPage();}
  function restore(event:PageTransitionEvent){if(event.persisted){flushSync(()=>{clearPrivateSpace();setReady(false);});router.replace("/");void endClientVisit().then(()=>initializeClientVisit()).then(()=>setReady(true)).catch(error=>{setReady(true);setError((error as Error).message);});}}
  window.addEventListener("pagehide",leave);window.addEventListener("pageshow",restore);
  return()=>{window.removeEventListener("pagehide",leave);window.removeEventListener("pageshow",restore);};
 },[]);
 async function login(e:FormEvent<HTMLFormElement>){e.preventDefault();if(!ready||busy)return;const epoch=++authEpoch.current;setBusy(true);setError("");try{const d=await api("login",{password:new FormData(e.currentTarget).get("password")});if(epoch!==authEpoch.current)return;setAuthenticated(true);if(d.store)setStore(d.store);setBuyer(d.buyer);setHasAccount(!!d.hasAccount);go("register","signin");}catch(e){setError((e as Error).message);}finally{setBusy(false);}}
 async function register(e:FormEvent<HTMLFormElement>){
  e.preventDefault();
  if(!ready||busy)return;
  const form=new FormData(e.currentTarget);
  const proof=form.get("identityDocument");
  if(!(proof instanceof File)||!proof.size||proof.size>1_048_576){setError("أرفق وثيقة إثبات الهوية بحجم لا يتجاوز 1 ميغابايت.");return;}
  const epoch=++authEpoch.current;
  setBusy(true);setError("");setRegistrationNotice("");
  try{
   const identityDocument=await new Promise<string>((resolve,reject)=>{
    const reader=new FileReader();
    reader.onload=()=>typeof reader.result==="string"?resolve(reader.result):reject(new Error("تعذّرت قراءة الوثيقة."));
    reader.onerror=()=>reject(new Error("تعذّرت قراءة الوثيقة."));
    reader.readAsDataURL(proof);
   });
   form.delete("identityDocument");
   const response=await fetch("/api/registrations",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...Object.fromEntries(form),identityDocument})});
   const result=await response.json() as {submitted?:boolean;error?:string};
   if(epoch!==authEpoch.current)return;
   if(!response.ok||!result.submitted)throw new Error(result.error||"تعذّر تسجيل الطلب.");
   selectAccountMode("signin");
   setRegistrationNotice("تم إرسال طلب التسجيل. يمكنك الدخول بعد موافقة الإدارة.");
  }catch(reason){if(epoch===authEpoch.current)setError((reason as Error).message);}
  finally{if(epoch===authEpoch.current)setBusy(false);}
 }
 async function signIn(e:FormEvent<HTMLFormElement>){e.preventDefault();if(!ready||busy)return;const epoch=++authEpoch.current;setBusy(true);setError("");try{const d=await api("account-login",Object.fromEntries(new FormData(e.currentTarget)));if(epoch!==authEpoch.current)return;if(d.store)setStore(d.store);setBuyer(d.buyer);setHasAccount(!!d.hasAccount);go("hub");}catch(e){setError((e as Error).message);}finally{setBusy(false);}}
 async function logout(){authEpoch.current++;setBusy(true);try{await api("logout");forgetClientContinuation();setStore(value=>({...value,products:[]}));setBuyer(null);setHasAccount(false);setAccountOpen(false);setAuthenticated(false);setAccountPasswordVisible(false);go("access");}catch(e){toast.error((e as Error).message);}finally{setBusy(false);}}
 async function leaveAccess(){authEpoch.current++;setBusy(true);try{await api("logout");forgetClientContinuation();setStore(value=>({...value,products:[]}));setBuyer(null);setHasAccount(false);setAccountOpen(false);setAccountMode("signup");setAuthenticated(false);go("access");}catch(e){toast.error((e as Error).message);}finally{setBusy(false);}}
 const { flags, footerText = DEFAULT_FOOTER_BANNER_TEXT } = store.settings.accessBanners;
 const promotion = store.settings.accessPromotion;
 const access=screen==="access"||screen==="register";

 return <div className={screen==="access"?"bdg-arabic-portal bdg-access-page":"bdg-arabic-portal"} lang="ar" dir="rtl"><Toaster position="top-center" theme="light"/>
 {access&&<header className="site-header access-header access-header-emblem">
  <FlagStrip flags={flags}/>
  <BdgIdentityStrip/>
 </header>}
 {access?<main className={`access-layout access-blue access-emblem ${screen==="access"?"access-minimal":`access-registration access-registration-${accountMode}`}`}>
  {screen==="access"&&<div className="bdg-access-furniture"><AccessFurnitureMenu/></div>}
  {screen==="register"&&<RegistrationBackground/>}
  <section className="access-form-panel"><div className={screen==="access"?"access-login-controls":"access-card"}>
   {screen==="register"&&<>
    <h1>{accountMode==="signin"?"تسجيل الدخول":buyer?"تفعيل الحساب":"التسجيل"}</h1>
    <p className="lead">{accountMode==="signin"?"ادخل إلى حسابك بالبريد الإلكتروني وكلمة المرور.":buyer?"تم حفظ بياناتك. اختر كلمة مرور لحسابك.":"أنشئ حساباً للدخول إلى بوابة BDG."}</p>
   </>}
   {screen==="access"?<>
    <form className="access-form" onSubmit={login}>
    <Field label="رمز الدخول" icon={<LockKeyhole size={19}/>}>
     <input name="password" type={passwordVisible?"text":"password"} required maxLength={128} placeholder="كلمة المرور" autoComplete="current-password"/>
     <button type="button" className="show-password" aria-label={passwordVisible?"إخفاء كلمة المرور":"إظهار كلمة المرور"} onClick={()=>setPasswordVisible(!passwordVisible)}>{passwordVisible?<EyeOff size={19}/>:<Eye size={19}/>}</button>
    </Field>
    {error&&<p className="form-error" role="alert">{error}</p>}
    <button className="primary-button" disabled={busy||!ready}>{busy?<Loader2 className="spin" size={19}/>:<LockKeyhole size={17}/>}دخول</button>
   </form>
   <AccessRequestDialog/>
   </>:<div className="account-entry">
 <Tabs value={accountMode} activationMode="manual" onValueChange={value=>selectAccountMode(value as "signup" | "signin")}>
  <TabsList className="account-tabs" aria-label="التسجيل أو الدخول">
   <TabsTrigger ref={signupTab} value="signup" disabled={busy}>{buyer?"تفعيل الحساب":"إنشاء حساب"}</TabsTrigger>
   <TabsTrigger ref={signinTab} value="signin" disabled={busy}>تسجيل الدخول</TabsTrigger>
  </TabsList>
 </Tabs>
 {accountMode==="signup"&&!registrationConfirmed&&ready&&authenticated&&<Dialog open onOpenChange={open=>{if(!open)cancelRegistration();}}>
  <DialogContent dir="rtl" className="bdg-access-notice-dialog" showCloseButton={false}>
   <AccessNotice title="قبل التسجيل"
    description="أكمل بياناتك وأرفق وثيقة إثبات الهوية واختر كلمة مرور لحسابك. بعد إرسال الطلب، يمكنك تسجيل الدخول بعد موافقة الإدارة."
    onContinue={()=>{setRegistrationConfirmed(true);requestAnimationFrame(()=>signupTab.current?.focus());}} onBack={cancelRegistration}/>
  </DialogContent>
 </Dialog>}
 {(accountMode==="signin"||registrationConfirmed)&&<form key={accountMode} className="access-form registration-form" onSubmit={accountMode==="signin"?signIn:register}>
  {accountMode==="signup"&&!buyer&&<div className="account-field-row">
   <Field label="الاسم الكامل" icon={<UserRound size={18}/>}><input name="name" required maxLength={100} autoComplete="name" placeholder="الاسم الكامل"/></Field>
   <Field label="رقم الهاتف" icon={<Phone size={18}/>}><input name="phone" type="tel" required maxLength={30} autoComplete="tel" placeholder="06 00 00 00 00"/></Field>
  </div>}
  {accountMode==="signup"&&buyer&&<div className="account-profile"><UserRound size={18}/><span><strong>{buyer.name}</strong><small>{buyer.phone}</small></span></div>}
  <div className={accountMode==="signup"?"account-field-row":undefined}>
  <Field label="البريد الإلكتروني" icon={<Mail size={18}/>}><input name="email" type="email" required maxLength={254} autoComplete={accountMode==="signin"?"username":"email"} placeholder="vous@organisme.ma" defaultValue={buyer?.email||""} readOnly={accountMode==="signup"&&!!buyer}/></Field>
  {accountMode==="signup"&&<label className="field">البلد<CountrySelect language="ar"/></label>}
  </div>
  {accountMode==="signup"&&<label className="field registration-identity">إثبات الهوية
    <input name="identityDocument" type="file" accept="application/pdf,image/jpeg,image/png" required aria-describedby="registration-identity-note"/>
    <small id="registration-identity-note">بطاقة وطنية أو إثبات آخر بصيغة PDF أو JPG أو PNG حتى 1 ميغابايت. الإدارة فقط يمكنها الاطلاع عليه.</small>
  </label>}
  <div className={accountMode==="signup"?"account-field-row":undefined}>
  <Field label={accountMode==="signin"?"كلمة مرور الحساب":"اختر كلمة مرور"} icon={<LockKeyhole size={18}/>}>
   <input name="password" type={accountPasswordVisible?"text":"password"} required minLength={accountMode==="signup"?8:undefined} maxLength={128} autoComplete={accountMode==="signup"?"new-password":"current-password"} placeholder={accountMode==="signup"?"ثمانية أحرف على الأقل":"كلمة المرور personnel"} aria-describedby={accountMode==="signup"?"account-password-help":undefined}/>
   <button type="button" className="show-password" aria-label={accountPasswordVisible?"إخفاء كلمة المرور":"إظهار كلمة المرور"} onClick={()=>setAccountPasswordVisible(!accountPasswordVisible)}>{accountPasswordVisible?<EyeOff size={19}/>:<Eye size={19}/>}</button>
  </Field>
  {accountMode==="signup"&&<Field label="تأكيد كلمة المرور" icon={<LockKeyhole size={18}/>}><input name="confirmPassword" type={accountPasswordVisible?"text":"password"} required minLength={8} maxLength={128} autoComplete="new-password" placeholder="أعد إدخال كلمة المرور"/></Field>}
  </div>
  {accountMode==="signup"&&<>
   <p id="account-password-help" className="field-note">ثمانية أحرف على الأقل. استخدم كلمة المرور للدخول إلى حسابك.</p>
   <p className="data-note">تُستخدم بيانات الاتصال لمعالجة طلباتك والتواصل معك.</p>
  </>}
  {registrationNotice&&<p className="registration-review-notice" role="status">{registrationNotice}</p>}
  {error&&<p className="form-error" role="alert">{error}</p>}
  <button className="primary-button" disabled={busy||!ready}>{busy?<Loader2 size={18} className="spin"/>:<LockKeyhole size={17}/>} {accountMode==="signin"?"تسجيل الدخول":"إرسال طلب التسجيل"}</button>
  <button type="button" className="text-button" onClick={leaveAccess} disabled={busy}>العودة إلى صفحة الدخول</button>
 </form>}
</div>}</div>
  {screen==="register"&&<div className="access-copyright">© {new Date().getFullYear()} {brandName} <span>بوابة BDG</span></div>}
 </section>
  {screen==="access"&&<footer className="access-emblem-footer">
   <span>© {new Date().getFullYear()} {brandName}</span>
   <a href="/about">عن بوابة By BDG</a>
  </footer>}

  {promotion.enabled&&<aside className="access-promotion-banner" aria-label="إعلان BDG">
   <img src={promotion.image} alt=""/>
   <p className="sr-only" dir="auto">{promotion.text}</p>
   <div className="access-promotion-window" aria-hidden="true">
    <div className="access-promotion-track" style={{animationDuration:`${Math.max(24, promotion.text.length / 6)}s`}}>
     {[0, 1].map(group=><div className="access-promotion-group" key={group}>
      {[0, 1, 2].map(index=><span key={index} dir="auto">{promotion.text}</span>)}
     </div>)}
    </div>
   </div>
  </aside>}

 </main>:<div className="bdg-themed buyer-workspace">{!ready||!buyer?<main className="page-width loading-page"><Skeleton className="h-12 w-72 mb-8"/><Skeleton className="h-72 w-full"/><p>جارٍ تحميل البوابة…</p>{error&&<p role="alert">{error}</p>}</main>:<div className="buyer-page-layout">
 <BuyerMenu current={screen} onNavigate={go} onAccount={hasAccount?()=>setAccountOpen(true):undefined} onLogout={logout} busy={busy}/>
 <div className="buyer-page-content">
 {screen==="hub"&&<main className="page-width hub-page compact-hub">
  <section className="bdg-hub-heading"><img src="/images/bdg-logo.webp" alt="" width={74} height={74}/><h1>بوابة المخابرات الإلهية</h1></section>
  <div className="bdg-hub-flags"><FlagStrip flags={flags}/><BdgIdentityStrip/></div>
  <div className="bdg-service-groups">
   {buyerServiceGroups.map(({ title, entries })=>(
    <section className="bdg-service-group" key={title}>
     <h2>{title}</h2>
     <div className="service-tiles">
      {entries.map(([id,label])=>(
       <button className="service-tile" type="button" key={id} onClick={()=>go(id)}>
        <span className="tile-icon"><ServiceIcon id={id} size={35}/></span>
        <span>{label}</span>
       </button>
      ))}
     </div>
    </section>
   ))}
  </div>
  {Object.keys(store.settings.socialLinks).length>0&&<nav className="hub-social-links" aria-label="حسابات BDG">
   {socialPlatforms.map(({id,label})=>{
    const href=store.settings.socialLinks[id];
    return href&&<a key={id} href={href} target="_blank" rel="noopener noreferrer">{label}<ChevronRight size={16} aria-hidden="true"/></a>;
   })}
  </nav>}
 </main>}
 {isExtraService(screen)&&<main key={screen} className="page-width document-page">
  <BuyerBreadcrumb title={extraServices[screen]} onHome={()=>go("hub")}/>
  <div className="section-heading"><div><h1>{extraServices[screen]}</h1></div><div className="section-icon"><ServiceIcon id={screen} size={48}/></div></div>
  <BuyerService service={screen} content={store.settings.content} maitreOuvrage={buyer.maitreOuvrage ?? ""}/>
 </main>}
 {screen==="requests"&&<main className="page-width document-page"><BuyerBreadcrumb title={documentKind?arabicDocumentTitles[documentKind]:"طلباتي السابقة"} onHome={()=>go("hub")}/><div className="section-heading"><div><span className="eyebrow">الوثائق السابقة</span><h1>{documentKind?arabicDocumentTitles[documentKind]:"طلباتي السابقة"}<span>.</span></h1><p>متابعة الوثائق والطلبات السابقة.</p></div><div className="section-icon"><ServiceIcon id={documentKind||"facture"} size={48}/></div></div><DocumentRequests key={documentKind ?? "all"} initialKind={documentKind} onSessionExpired={()=>{clearPrivateSpace();router.replace("/");}}/></main>}
 <footer className="site-footer page-width"><Brand name={brandName}/><div className="footer-copyright"><span>© {new Date().getFullYear()} {brandName}</span>{screen==="hub"&&<a className="hub-admin-access" href="/admin" onClick={prepareAdminVisit} aria-label="الإدارة" title="الإدارة"><ShieldCheck size={12}/></a>}</div><button className="text-button" onClick={logout} disabled={busy}><LogOut size={15}/>تسجيل الخروج</button></footer></div></div>}</div>}
 {buyer&&hasAccount&&<AccountPanel open={accountOpen} onOpenChange={setAccountOpen} buyer={buyer} onChangePassword={async values=>{const epoch=authEpoch.current;const d=await api("account-password",values);if(epoch!==authEpoch.current)return;if(d.buyer)setBuyer(d.buyer);setHasAccount(!!d.hasAccount);}}/>}
 <AccessStrip label={footerText} className="bdg-president-marquee">
  <span className="bdg-president-strip"><span className="bdg-marquee-emblem"><img src="/images/bdg-logo.webp" alt="" width={48} height={48}/></span><bdi>{footerText}</bdi><span className="bdg-marquee-emblem"><img src="/images/divine-guard-marquee.webp" alt="" width={48} height={48}/></span></span>
 </AccessStrip>
 </div>;
}
