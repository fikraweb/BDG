"use client";

import { useEffect, useRef } from "react";
import { ChevronRight, FileText, House, LogOut, UserRound } from "lucide-react";
import { buyerDestination, navigation } from "@/lib/buyer-navigation";
import { prepareCatalogueReturn } from "@/lib/client-visit";
import { BRAND_NAME } from "@/lib/company";

const menuEntries = [["hub", "Accueil des services"], ...navigation, ["requests", "Mes demandes"]];
const compactLabels: Record<string, string> = {
  hub: "Accueil", remise: "Remise", imported: "Importation", moroccan: "Maroc",
  china: "Chine", facture: "Facture", livraison: "Livraison", echantillons: "Échantillons",
  caution: "Caution", references: "Références", reglementation: "Règlement",
  echanges: "Échanges", autres: "Autres", requests: "Demandes",
};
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

export default function BuyerMenu({ current, onNavigate, onAccount, onLogout, busy }: {
  current: string;
  onNavigate?: (id: string) => void;
  onAccount?: () => void;
  onLogout?: () => Promise<void>;
  busy?: boolean;
}) {
  const navigationRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const menu = navigationRef.current;
    const active = menu?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!menu || !active) return;
    const reveal = () => {
      const visible = menu.getBoundingClientRect();
      const row = active.getBoundingClientRect();
      const left = visible.left + menu.clientLeft;
      const top = visible.top + menu.clientTop;
      const right = left + menu.clientWidth;
      const bottom = top + menu.clientHeight;
      if (row.left < left) menu.scrollLeft += row.left - left;
      else if (row.right > right) menu.scrollLeft += row.right - right;
      if (row.top < top) menu.scrollTop += row.top - top;
      else if (row.bottom > bottom) menu.scrollTop += row.bottom - bottom;
    };
    const observer = new ResizeObserver(reveal);
    observer.observe(menu);
    reveal();
    return () => observer.disconnect();
  }, [current]);

  return <aside className="buyer-sidebar">
    <a className="buyer-sidebar-brand" href={buyerDestination("hub")} aria-label={BRAND_NAME + " — Accueil des services"} onClick={event => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (onNavigate) {
        event.preventDefault();
        onNavigate("hub");
      } else {
        prepareCatalogueReturn();
      }
    }}>
      <img className="brand-logo" src="/images/bdg-logo.webp" width={88} height={88} alt=""/>
    </a>
    <nav ref={navigationRef} className="buyer-sidebar-nav" aria-label="Services BDG">
      {onAccount && <button type="button" className="buyer-sidebar-row" aria-label="Mon compte" onClick={onAccount}>
        <span className="buyer-sidebar-icon"><UserRound size={18} aria-hidden="true"/></span><span className="buyer-sidebar-label">Mon compte</span><span className="buyer-sidebar-compact-label" aria-hidden="true">Compte</span>
      </button>}
      {menuEntries.map(([id, label]) => {
        const href = buyerDestination(id);
        const row = <>
          <span className="buyer-sidebar-icon" aria-hidden="true">
            {id === "hub" ? <House size={20}/> : id === "requests" ? <FileText size={20}/> : <ServiceIcon id={id} size={32}/>}
          </span>
          <span className="buyer-sidebar-label">{label}</span><span className="buyer-sidebar-compact-label" aria-hidden="true">{compactLabels[id] ?? label}</span><ChevronRight size={16} aria-hidden="true"/>
        </>;
        const currentPage = current === id ? "page" : undefined;
        return onNavigate
            ? <button key={id} type="button" className="buyer-sidebar-row" aria-label={label} aria-current={currentPage} onClick={() => onNavigate(id)}>{row}</button>
            : <a key={id} href={href} className="buyer-sidebar-row" aria-label={label} aria-current={currentPage} onClick={event => {
              if (event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) prepareCatalogueReturn(href);
            }}>{row}</a>;
      })}
    </nav>
    {onLogout && <div className="buyer-sidebar-footer">
      <button type="button" className="buyer-sidebar-row" aria-label="Se déconnecter" onClick={() => void onLogout()} disabled={busy}><span className="buyer-sidebar-icon"><LogOut size={18} aria-hidden="true"/></span><span className="buyer-sidebar-label">Se déconnecter</span><span className="buyer-sidebar-compact-label" aria-hidden="true">Quitter</span></button>
    </div>}
  </aside>;
}
