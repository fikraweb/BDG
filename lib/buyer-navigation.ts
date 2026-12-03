import { extraServices } from "@/lib/buyer-services";

export const navigation = [
  "destitutions", "nominations", "decisions", "livraison", "echantillons",
  "caution", "references", "reglementation", "echanges", "autres",
].map(id => [id, extraServices[id as keyof typeof extraServices]] as const);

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
