import { furnitureCategories } from "@/lib/furniture-preview";

export const invitationCatalogue = furnitureCategories.map(category => ({
  label: category.label,
  products: category.photos.map((photo, index) => ({
    id: `${category.id}-${index + 1}`,
    title: photo.label,
    image: photo.image,
    price: photo.price,
  })),
}));
