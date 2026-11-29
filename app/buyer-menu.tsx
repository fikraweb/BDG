"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronRight, FileText, House, LogOut, Menu, UserRound, X } from "lucide-react";
import { buyerDestination, navigation } from "@/lib/buyer-navigation";
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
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

type BuyerMenuProps = {
  current: string;
  onNavigate: (id: string) => void;
  onAccount?: () => void;
  onLogout?: () => Promise<void>;
  busy?: boolean;
};

export default function BuyerMenu(props: BuyerMenuProps) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const mobile = window.matchMedia("(max-width: 760px)");
    const closeOnDesktop = () => { if (!mobile.matches) setOpen(false); };
    mobile.addEventListener("change", closeOnDesktop);
    return () => mobile.removeEventListener("change", closeOnDesktop);
  }, [open]);

  return <>
    <BuyerSidebar {...props}/>
    {props.current !== "hub" && <button type="button" className="buyer-mobile-home-shortcut" aria-label="Retour à l’accueil des services" onClick={() => props.onNavigate("hub")}>
      <House size={23} aria-hidden="true"/>
    </button>}
    <Sheet open={open} onOpenChange={setOpen}>
      <div className="buyer-mobile-toolbar">
        <SheetTrigger asChild>
          <button type="button" className="buyer-mobile-menu-trigger"><Menu size={20} aria-hidden="true"/>Menu</button>
        </SheetTrigger>
        {props.current === "hub" && <img className="buyer-mobile-home-logo" src="/images/bdg-logo.webp" width={56} height={56} alt={BRAND_NAME}/>}
      </div>
      <SheetContent side="left" className="buyer-mobile-drawer" showCloseButton={false} aria-describedby={undefined}>
        <SheetTitle className="sr-only">Menu des services BDG</SheetTitle>
        <SheetClose className="buyer-mobile-drawer-close" aria-label="Fermer le menu"><X size={20} aria-hidden="true"/></SheetClose>
        <BuyerSidebar {...props}
          onNavigate={id => { setOpen(false); props.onNavigate(id); }}
          onAccount={props.onAccount ? () => { setOpen(false); props.onAccount?.(); } : undefined}
          onLogout={props.onLogout ? async () => { setOpen(false); await props.onLogout?.(); } : undefined}/>
      </SheetContent>
    </Sheet>
  </>;
}

function BuyerSidebar({ current, onNavigate, onAccount, onLogout, busy }: BuyerMenuProps) {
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
      event.preventDefault();
      onNavigate("hub");
    }}>
      <img className="brand-logo" src="/images/bdg-logo.webp" width={88} height={88} alt=""/>
    </a>
    <nav ref={navigationRef} className="buyer-sidebar-nav" aria-label="Services BDG">
      {onAccount && <button type="button" className="buyer-sidebar-row" aria-label="Mon compte" onClick={onAccount}>
        <span className="buyer-sidebar-icon"><UserRound size={18} aria-hidden="true"/></span><span className="buyer-sidebar-label">Mon compte</span>
      </button>}
      {menuEntries.map(([id, label]) => {
        const row = <>
          <span className="buyer-sidebar-icon" aria-hidden="true">
            {id === "hub" ? <House size={20}/> : id === "requests" ? <FileText size={20}/> : <ServiceIcon id={id} size={32}/>}
          </span>
          <span className="buyer-sidebar-label">{label}</span><ChevronRight size={16} aria-hidden="true"/>
        </>;
        const currentPage = current === id ? "page" : undefined;
        return <button key={id} type="button" className="buyer-sidebar-row" aria-current={currentPage} onClick={() => onNavigate(id)}>{row}</button>;
      })}
    </nav>
    {onLogout && <div className="buyer-sidebar-footer">
      <button type="button" className="buyer-sidebar-row" aria-label="Se déconnecter" onClick={() => void onLogout()} disabled={busy}><span className="buyer-sidebar-icon"><LogOut size={18} aria-hidden="true"/></span><span className="buyer-sidebar-label">Se déconnecter</span></button>
    </div>}
  </aside>;
}
