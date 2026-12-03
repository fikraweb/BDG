type Photo = { label: string; image: string; price: number };
export type PreviewPhoto = Photo & { fallback?: Photo };

function localPhoto(label: string, image: string, price: number): Photo {
  return { label, image: `/images/furniture-preview/${image}.webp`, price };
}

export const furnitureCategories: { id: string; label: string; photos: PreviewPhoto[] }[] = [
  {
    id: "bureau",
    label: "Mobilier de bureaux importation",
    photos: [
      localPhoto("Bureau de direction", "office-20835", 5800),
      localPhoto("Table de conférence", "office-24784", 9200),
      localPhoto("Bureau multiposte", "office-6015", 8600),
    ],
  },
  {
    id: "maroc",
    label: "Mobilier de bureaux marocain",
    photos: [
      localPhoto("Bureau compact", "moroccan-28065", 1250),
      localPhoto("Bureau avec caisson", "moroccan-28110", 2450),
      localPhoto("Bureau avec retour", "moroccan-27980", 4200),
    ],
  },
];
