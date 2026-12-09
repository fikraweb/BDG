import Link from "next/link";
import { notFound } from "next/navigation";
import { House } from "lucide-react";
import AccessFurnitureMenu from "@/app/access-furniture-menu";
import { accessCategoryImageUrl, accessFurnitureCategories } from "@/lib/access-furniture";

export function generateStaticParams() {
  return accessFurnitureCategories.map(({ slug }) => ({ country: slug }));
}

export default async function FurnitureCountryPage({ params }: { params: Promise<{ country: string }> }) {
  const { country } = await params;
  const category = accessFurnitureCategories.find(({ slug }) => slug === country);
  if (!category) notFound();

  return (
    <div className="bdg-furniture-page" dir="rtl">
      <header className="bdg-furniture-header">
        <Link href="/" className="bdg-furniture-trigger bdg-category-back"><House size={19} aria-hidden="true"/>الرجوع إلى صفحة الدخول</Link>
        <AccessFurnitureMenu active={category.slug}/>
      </header>
      <main className="page-width">
        <section className="bdg-access-category-hero">
          <h1>{category.title}</h1>
          <div className="bdg-access-category-art">
            <img src={accessCategoryImageUrl(category.slug)} alt="" width={220} height={220}/>
          </div>
        </section>
      </main>
    </div>
  );
}
