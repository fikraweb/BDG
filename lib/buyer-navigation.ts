import { extraServices } from "@/lib/buyer-services";

const serviceNavigation = [
  "destitutions", "nominations", "decisions", "livraison", "echantillons",
  "caution", "references", "reglementation", "echanges", "autres",
].map(id => [id, extraServices[id as keyof typeof extraServices]] as const);
export const chinaCatalogueLabel = "أثاث المكاتب الصيني";
export const navigation = [...serviceNavigation, ["china", chinaCatalogueLabel] as const];

export const paths: Record<string, string> = {
  access: "/", register: "/inscription", hub: "/marches-publics", requests: "/demandes",
  facture: "/demandes?type=facture", legacyDelivery: "/demandes?type=livraison",
  legacySamples: "/demandes?type=echantillons",
  china: "/catalogue/chine",
  ...Object.fromEntries(Object.keys(extraServices).map(id => [id, `/services/${id}`])),
};

export function buyerDestination(id: string) {
  const path = paths[id];
  return path.startsWith("/catalogue/") ? path + "?depuis=services" : path;
}

export function isBuyerReturnPath(path: string) {
  return Object.entries(paths).some(([id, href]) =>
    id !== "access" && id !== "register" && !href.startsWith("/catalogue/") && href.split("?")[0] === path);
}

export function buyerCatalogueId(id: string) {
  const href = paths[id];
  return href?.startsWith("/catalogue/") ? href.slice("/catalogue/".length) : undefined;
}

export function buyerPageId(pathname: string, search: URLSearchParams) {
  if (pathname === paths.requests) {
    const type = search.get("type");
    return type === "facture" ? "facture" : type === "livraison" ? "legacyDelivery" : type === "echantillons" ? "legacySamples" : "requests";
  }
  return Object.keys(paths).find(id => {
    if (id === "access" || id === "register" || paths[id] !== pathname) return false;
    return !buyerCatalogueId(id) || search.get("depuis") === "services";
  });
}
