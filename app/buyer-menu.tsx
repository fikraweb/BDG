"use client";

import { ChevronRight, FileText, House, LogOut, Menu, X } from "lucide-react";
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { buyerDestination, navigation } from "@/lib/buyer-navigation";
import { prepareCatalogueReturn } from "@/lib/client-visit";
import { BRAND_NAME } from "@/lib/company";

const menuEntries = [["hub", "Accueil des services"], ...navigation, ["requests", "Mes demandes"]];
const serviceIcons: Record<string, string> = {
 remise: "remise-mark",
 imported: "imported",
 moroccan: "moroccan-chair",
 china: "moroccan",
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
 return <img className="service-asset-icon" src={`/images/service-${icon}.webp`} width={size} height={size} alt="" aria-hidden="true" style={{width:size,height:size}}/>;
}

export default function BuyerMenu({ current, onNavigate, onLogout, busy }: {
  current: string;
  onNavigate?: (id: string) => void;
  onLogout?: () => Promise<void>;
  busy?: boolean;
}) {
  return <Sheet>
    <SheetTrigger asChild>
      <button className="buyer-menu-trigger" type="button"><Menu size={21} aria-hidden="true"/><span>Menu</span></button>
    </SheetTrigger>
    <SheetContent className="buyer-mobile-menu" showCloseButton={false} aria-describedby={undefined}>
      <SheetClose className="buyer-mobile-menu-close" aria-label="Fermer le menu"><X size={18} aria-hidden="true"/></SheetClose>
      <SheetTitle className="buyer-mobile-menu-brand">
        <span className="brand"><img className="brand-logo" src="/images/bdg-logo.webp" width={44} height={44} alt=""/><span className="brand-word">{BRAND_NAME}</span></span>
      </SheetTitle>
      <nav className="buyer-mobile-menu-nav" aria-label="Services BDG">
        {menuEntries.map(([id, label]) => {
          const href = buyerDestination(id);
          const row = <>
            <span className="buyer-mobile-menu-icon" aria-hidden="true">
              {id === "hub" ? <House size={20}/> : id === "requests" ? <FileText size={20}/> : <ServiceIcon id={id} size={32}/>}
            </span>
            <span>{label}</span><ChevronRight size={16} aria-hidden="true"/>
          </>;
          const currentPage = current === id ? "page" : undefined;
          return <SheetClose asChild key={id}>
            {onNavigate
              ? <button type="button" className="buyer-mobile-menu-row" aria-current={currentPage} onClick={() => onNavigate(id)}>{row}</button>
              : <a href={href} className="buyer-mobile-menu-row" aria-current={currentPage} onClick={event => {
                if (event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) prepareCatalogueReturn(href);
              }}>{row}</a>}
          </SheetClose>;
        })}
      </nav>
      {onLogout && <div className="buyer-mobile-menu-footer">
        <SheetClose asChild><button type="button" className="buyer-mobile-menu-row" onClick={() => void onLogout()} disabled={busy}><LogOut size={18} aria-hidden="true"/><span>Se déconnecter</span></button></SheetClose>
      </div>}
    </SheetContent>
  </Sheet>;
}
