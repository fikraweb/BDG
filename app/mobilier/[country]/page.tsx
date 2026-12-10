import CategoryImagePdf from "@/app/category-image-pdf";
import { notFound } from "next/navigation";
import { House } from "lucide-react";
import AccessFurnitureMenu from "@/app/access-furniture-menu";
import { listAccessGalleryItems } from "@/lib/access-category-store";
import { accessCategoryImageUrl, accessFurnitureCategories } from "@/lib/access-furniture";

export const dynamic = "force-dynamic";

export function generateStaticParams() {
  return accessFurnitureCategories.map(({ slug }) => ({ country: slug }));
}

export default async function FurnitureCountryPage({ params }: { params: Promise<{ country: string }> }) {
  const { country } = await params;
  const category = accessFurnitureCategories.find(({ slug }) => slug === country);
  if (!category) notFound();

  const images = ["", ...await listAccessGalleryItems(category.slug)];

  return (
    <div className="bdg-furniture-page" dir="rtl">
      <header className="bdg-furniture-header">
        <a href="/" className="bdg-furniture-trigger bdg-category-back"><House size={19} aria-hidden="true"/>الرجوع إلى صفحة الدخول</a>
        <AccessFurnitureMenu active={category.slug}/>
      </header>
      <main className="page-width bdg-category-content">
        <div className="bdg-category-heading">
          <span className={category.slug === "maroc" ? "bdg-access-category-thumbnail bdg-blue-flag" : "bdg-access-category-thumbnail"}>
            <img src={category.image} alt="" width={44} height={44}/>
          </span>
          <h1>{category.title}</h1>
        </div>
        <ul className="bdg-category-gallery" aria-label={"صور " + category.title}>
          {images.map((item, index) => (
            <li key={item}>
              <img src={accessCategoryImageUrl(category.slug, item)} alt={`صورة ${index + 1} — ${category.title}`} width={720} height={480} loading={index === 0 ? "eager" : "lazy"}/>
              <CategoryImagePdf src={accessCategoryImageUrl(category.slug, item)} filename={`BDG-${category.slug}-${index + 1}`}/>
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}
