import { extraServices } from "@/lib/buyer-services";

const serviceGroups = [
  { title: "القرارات والتعيينات", ids: ["destitutions", "nominations", "decisions"] },
  { title: "طلبات الإصلاح والميزانية", ids: ["livraison", "echantillons", "caution"] },
  { title: "المراجع والتواصل", ids: ["references", "reglementation", "echanges", "autres"] },
] as const;

export const buyerServiceGroups = serviceGroups.map(({ title, ids }) => ({
  title,
  entries: ids.map(id => [id, extraServices[id]] as const),
}));

export const navigation = buyerServiceGroups.flatMap(({ entries }) => entries);

export const paths: Record<string, string> = {
  access: "/", register: "/inscription", hub: "/marches-publics", requests: "/demandes",
  facture: "/demandes?type=facture", legacyDelivery: "/demandes?type=livraison",
  legacySamples: "/demandes?type=echantillons",
  ...Object.fromEntries(Object.keys(extraServices).map(id => [id, `/services/${id}`])),
};

export function buyerDestination(id: string) {
  return paths[id];
}

export function isBuyerReturnPath(path: string) {
  return Object.entries(paths).some(([id, href]) =>
    id !== "access" && id !== "register" && href.split("?")[0] === path);
}

export function buyerPageId(pathname: string, search: URLSearchParams) {
  if (pathname === paths.requests) {
    const type = search.get("type");
    return type === "facture" ? "facture" : type === "livraison" ? "legacyDelivery" : type === "echantillons" ? "legacySamples" : "requests";
  }
  return Object.keys(paths).find(id => id !== "access" && id !== "register" && paths[id] === pathname);
}
