"use client";

import { useState } from "react";
import { BookOpen, CircleDollarSign, ClipboardList, FilePenLine, Fingerprint, House, ListChecks, LogOut, Menu, ScrollText, ShieldCheck, Siren, UserMinus, UserPlus, UserRound, X, type LucideIcon } from "lucide-react";
import { navigation } from "@/lib/buyer-navigation";
import { Dialog, DialogContent, DialogTitle, DialogTrigger, DialogClose } from "@/components/ui/dialog";

const icons: Record<string, LucideIcon> = {
  destitutions: UserMinus, nominations: UserPlus, decisions: ScrollText,
  livraison: FilePenLine, echantillons: Siren, caution: CircleDollarSign,
  references: ListChecks, reglementation: BookOpen, echanges: Fingerprint, autres: ShieldCheck,
  hub: House, requests: ClipboardList,
};
export function ServiceIcon({ id, size = 40 }: { id: string; size?: number }) {
  const Icon = icons[id] ?? ClipboardList;
  return <span className="bdg-service-symbol" data-service={id} aria-hidden="true">
    <Icon size={size} strokeWidth={1.9}/>
  </span>;
}

type Props = {
  current: string;
  onNavigate: (id: string) => void;
  onAccount?: () => void;
  onLogout: () => Promise<void>;
  busy?: boolean;
};

export default function BuyerMenu({ current, onNavigate, onAccount, onLogout, busy }: Props) {
  const [open, setOpen] = useState(false);
  const entries = [["hub", "الرئيسية"], ...navigation, ["requests", "الوثائق السابقة"]];
  return <header className="bdg-portal-toolbar">
    <nav aria-label="التنقل">
      <button type="button" onClick={() => onNavigate("hub")} aria-label="الرئيسية" aria-current={current === "hub" ? "page" : undefined}><House size={20}/><span>الرئيسية</span></button>
      {onAccount && <button type="button" onClick={onAccount} aria-label="حسابي"><UserRound size={20}/></button>}
      {current !== "hub" && <>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><button type="button" aria-label="القائمة"><Menu size={20}/><span>القائمة</span></button></DialogTrigger>
          <DialogContent dir="rtl" className="bdg-portal-menu" showCloseButton={false}>
            <DialogTitle>أقسام البوابة</DialogTitle>
            <DialogClose className="bdg-menu-close" aria-label="إغلاق القائمة"><X size={20}/></DialogClose>
            <div className="bdg-menu-links">
              {entries.map(([id, label]) => <button key={id} type="button" aria-current={current === id ? "page" : undefined} onClick={() => { setOpen(false); onNavigate(id); }}>
                <ServiceIcon id={id} size={20}/><span>{label}</span>
              </button>)}
            </div>
          </DialogContent>
        </Dialog>
      </>}
      <button type="button" disabled={busy} onClick={() => void onLogout()} aria-label="تسجيل الخروج"><LogOut size={20}/></button>
    </nav>
    <div className="bdg-toolbar-emblem"><img src="/images/bdg-logo.webp" width={84} height={84} alt="BDG"/></div>
  </header>;
}
