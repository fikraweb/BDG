import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import Portal from "@/app/portal";
import { CatalogueContent } from "@/app/furniture-preview";
import { buyerPageId, chinaCatalogueLabel } from "@/lib/buyer-navigation";
import { readPublicSettings } from "@/lib/site-store";
import { furnitureCategories } from "@/lib/furniture-preview";

type PageProps = { params: Promise<{ category: string }>; searchParams: Promise<{ depuis?: string | string[] }> };

export function generateStaticParams() {
  return furnitureCategories.map(({ id }) => ({ category: id }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { category } = await params;
  return { title: `BDG | ${furnitureCategories.find(({ id }) => id === category)?.label ?? "Catalogue"}` };
}

export default async function FurnitureCatalogue({ params, searchParams }: PageProps) {
  const { category } = await params;
  if (category === "bureau") redirect("/services/destitutions");
  if (category === "maroc") redirect("/services/nominations");
  const current = furnitureCategories.find(({ id }) => id === category);
  if (!current) notFound();
  const { depuis } = await searchParams;

  if (depuis === "services") {
    const screen = buyerPageId(`/catalogue/${category}`, new URLSearchParams({ depuis }));
    if (!screen) notFound();
    return <Portal initialScreen={screen} initialSettings={await readPublicSettings()}/>;
  }
  return <div lang="ar" dir="rtl" className="bdg-arabic-portal"><CatalogueContent category={{ ...current, label: chinaCatalogueLabel }} language="ar"/></div>;
}
