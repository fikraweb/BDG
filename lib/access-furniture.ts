export const accessFurnitureCategories = [
  { slug: "maroc", title: "دولة مالك الملك", image: "/images/tawzala-crown.png" },
  { slug: "algerie", title: "الأسلحة الخاصة ب BDG", image: "/images/divine-guard-marquee.webp" },
  { slug: "espagne", title: "إقالات إلهية", image: "/images/service-references.webp" },
  { slug: "france", title: "تعيينات إلهية", image: "/images/service-facture-mark.webp" },
  { slug: "chine", title: "إصلاحات و اقتراحات إلهية", image: "/images/service-livraison-mark.webp" },
] as const;

export function findAccessCategory(slug: unknown) {
  return accessFurnitureCategories.find(category => category.slug === slug);
}

export function accessCategoryImageUrl(slug: string, item = "") {
  return "/api/access-category-image/" + slug + (item ? "?image=" + encodeURIComponent(item) : "");
}
