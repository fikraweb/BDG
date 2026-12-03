"use client";

import { useState } from "react";
import { ArrowLeft, Menu } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { money } from "@/lib/catalog";
import { furnitureCategories, type PreviewPhoto } from "@/lib/furniture-preview";

function FurniturePhoto({ photo }: { photo: PreviewPhoto }) {
  const [failed, setFailed] = useState(false);
  const displayed = failed ? photo.fallback ?? photo : photo;
  const price = money(displayed.price);

  return <Dialog>
    <DialogTrigger asChild>
      <button type="button" className="furniture-preview-photo">
        <img src={displayed.image} alt="" loading="lazy" onError={() => setFailed(true)}/>
        <span className="furniture-card-caption">
          <span>{displayed.label}</span>
          <strong>{price}</strong>
        </span>
      </button>
    </DialogTrigger>
    <DialogContent className="furniture-product-dialog" aria-describedby={undefined}>
      <DialogTitle>{displayed.label}</DialogTitle>
      <img src={displayed.image} alt={displayed.label} onError={() => setFailed(true)}/>
      <strong className="furniture-product-price">{price}</strong>
    </DialogContent>
  </Dialog>;
}

export function CatalogueContent({ category, onReturn, language = "fr" }: {
  category: typeof furnitureCategories[number];
  onReturn?: () => void;
  language?: "fr" | "ar";
}) {
  return <main className="furniture-catalogue bdg-themed">
    <header className="furniture-catalogue-hero">
      <div className="furniture-catalogue-body">
        {onReturn
          ? <button type="button" className="furniture-catalogue-back" onClick={onReturn}><ArrowLeft size={18} aria-hidden="true"/>{language === "ar" ? "العودة إلى الرئيسية" : "Retour aux services"}</button>
          : <a className="furniture-catalogue-back" href="/"><ArrowLeft size={18} aria-hidden="true"/>{language === "ar" ? "العودة إلى صفحة الدخول" : "Retour à l’accès"}</a>}
        <h1>{category.label}</h1>
      </div>
    </header>
    <div className="furniture-catalogue-body">
      <p>{language === "ar" ? "صور توضيحية · الأسعار بالدرهم المغربي" : "Photos d’illustration · Prix indicatifs en MAD"}</p>
      <FurnitureGallery photos={category.photos}/>
    </div>
  </main>;
}

export function FurnitureGallery({ photos }: { photos: PreviewPhoto[] }) {
  return <div className="furniture-preview-photos">
    {photos.map(photo => <FurniturePhoto key={photo.image} photo={photo}/>)}
  </div>;
}

export default function FurniturePreview() {
  return <Sheet>
    <SheetTrigger asChild>
      <button type="button" className="furniture-preview-trigger"><Menu size={18}/>Mobilier de bureau</button>
    </SheetTrigger>
    <SheetContent side="left" className="furniture-preview-sheet">
      <SheetTitle>Mobilier de bureau</SheetTitle>
      <SheetDescription className="sr-only">Choisissez une catégorie.</SheetDescription>
      <nav className="furniture-preview-categories" aria-label="Catégories de mobilier">
        {furnitureCategories.map(category => (
          <a key={category.id} href={`/catalogue/${category.id}`}>{category.label}</a>
        ))}
      </nav>
    </SheetContent>
  </Sheet>;
}
