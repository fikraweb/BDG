"use client";

import { useRef, useState } from "react";
import { ChevronLeft, Menu } from "lucide-react";
import AccessNotice from "@/app/access-notice";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { accessFurnitureCategories } from "@/lib/access-furniture";

export default function AccessFurnitureMenu({ active }: { active?: string }) {
  const [open, setOpen] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const firstLink = useRef<HTMLAnchorElement>(null);

  function close() {
    setOpen(false);
    setConfirmed(false);
  }

  return (
    <Dialog open={open} onOpenChange={value => value ? setOpen(true) : close()}>
      <div className="bdg-access-menu-brand">
        <DialogTrigger asChild>
          <button type="button" className="bdg-furniture-trigger" aria-label="القائمة"><Menu size={24} aria-hidden="true"/></button>
        </DialogTrigger>
        <img src="/images/bdg-logo.webp" width={96} height={96} alt="BDG"/>
      </div>
      <DialogContent dir="rtl" className={active || confirmed ? "bdg-access-notice-dialog bdg-category-menu-dialog" : "bdg-access-notice-dialog"} showCloseButton={false}>
        {active || confirmed ? <>
          <DialogTitle>أقسام الموقع</DialogTitle>
          <DialogDescription>اختر القسم الذي تريد تصفّحه.</DialogDescription>
          <nav className="bdg-access-menu-list" aria-label="أقسام الموقع">
            {accessFurnitureCategories.map(({ slug, title, image }, index) => (
              <a key={slug} ref={index === 0 ? firstLink : undefined} href={`/mobilier/${slug}`} aria-current={slug === active ? "page" : undefined}>
                <span className={slug === "maroc" ? "bdg-access-category-thumbnail bdg-blue-flag" : "bdg-access-category-thumbnail"}>
                  <img src={image} alt="" width={44} height={44}/>
                </span>
                <span>{title}</span>
                <ChevronLeft size={17} aria-hidden="true"/>
              </a>
            ))}
          </nav>
          <button type="button" className="secondary-button" onClick={close}>رجوع</button>
        </> : <AccessNotice title="قبل تصفّح القائمة" description="ستظهر لك أقسام الموقع. اختر القسم الذي ترغب في الاطلاع عليه، ويمكنك العودة إلى هذه الصفحة في أي وقت."
          onContinue={() => { setConfirmed(true); requestAnimationFrame(() => firstLink.current?.focus()); }} onBack={close}/>}
      </DialogContent>
    </Dialog>
  );
}
