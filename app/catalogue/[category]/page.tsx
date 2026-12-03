import { notFound, redirect } from "next/navigation";

export function generateStaticParams() {
  return [{ category: "bureau" }, { category: "maroc" }, { category: "chine" }];
}

export default async function FurnitureCatalogue({ params }: { params: Promise<{ category: string }> }) {
  const { category } = await params;
  if (category === "bureau") redirect("/services/destitutions");
  if (category === "maroc") redirect("/services/nominations");
  if (category === "chine") redirect("/marches-publics");
  notFound();
}
