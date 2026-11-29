"use client";

import { ChevronRight, FileText, House, LogOut } from "lucide-react";
import { buyerDestination, navigation } from "@/lib/buyer-navigation";
import { prepareCatalogueReturn } from "@/lib/client-visit";
import { BRAND_NAME } from "@/lib/company";

const menuEntries = [["hub", "Accueil des services"], ...navigation, ["requests", "Mes demandes"]];
const serviceIcons: Record<string, string> = {
 remise: "remise-mark",
 imported: "imported",
 moroccan: "moroccan-chair",
 china: "moroccan-chair",
 facture: "facture-mark",
 livraison: "livraison-mark",
 echantillons: "echantillons-mark",
 caution: "caution",
 references: "references",
 reglementation: "reglementation",
 echanges: "echanges",
 autres: "autres",
};
export function ServiceIcon({id,size=40}:{id:string;size?:number}) {
 const icon = serviceIcons[id] ?? serviceIcons.facture;
 const country = id === "moroccan" ? "MA" : id === "china" ? "CN" : undefined;
 const image = <img className="service-asset-icon" src={`/images/service-${icon}.webp`} width={size} height={size} alt="" aria-hidden="true" style={{width:size,height:size}}/>;
 if (!country) return image;
 return <span className="service-country-icon" aria-hidden="true">
  {image}
  <svg className="service-country-flag" viewBox="0 0 24 24" focusable="false"><use href={`/images/access-flags.svg#${country}`} x="-5" y="0" width="34" height="24"/></svg>
 </span>;
}

export default function BuyerMenu({ current, onNavigate, onLogout, busy }: {
  current: string;
  onNavigate?: (id: string) => void;
  onLogout?: () => Promise<void>;
  busy?: boolean;
}) {
  return <aside className="buyer-sidebar">
    <div className="buyer-sidebar-brand">
      <img className="brand-logo" src="/images/bdg-logo.webp" width={32} height={32} alt=""/>
      <span>{BRAND_NAME}</span>
    </div>
    <nav className="buyer-sidebar-nav" aria-label="Services BDG">
      {menuEntries.map(([id, label]) => {
        const href = buyerDestination(id);
        const row = <>
          <span className="buyer-sidebar-icon" aria-hidden="true">
            {id === "hub" ? <House size={20}/> : id === "requests" ? <FileText size={20}/> : <ServiceIcon id={id} size={32}/>}
          </span>
          <span>{label}</span><ChevronRight size={16} aria-hidden="true"/>
        </>;
        const currentPage = current === id ? "page" : undefined;
        return onNavigate
            ? <button key={id} type="button" className="buyer-sidebar-row" aria-current={currentPage} onClick={() => onNavigate(id)}>{row}</button>
            : <a key={id} href={href} className="buyer-sidebar-row" aria-current={currentPage} onClick={event => {
              if (event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) prepareCatalogueReturn(href);
            }}>{row}</a>;
      })}
    </nav>
    {onLogout && <div className="buyer-sidebar-footer">
      <button type="button" className="buyer-sidebar-row" onClick={() => void onLogout()} disabled={busy}><LogOut size={18} aria-hidden="true"/><span>Se déconnecter</span></button>
    </div>}
  </aside>;
}
