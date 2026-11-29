import { extraServices } from "@/lib/buyer-services";

export const navigation = [
 ["remise", "Remise d’achat"],
 ["imported", "Mobilier de bureaux importation haut de gamme"],
 ["moroccan", "Mobilier de bureaux marocain"],
 ["china", "Mobilier de bureaux de Chine"],
 ["facture", "Demande de facture"],
 ["livraison", "Demande de bon de livraison"],
 ["echantillons", "Demande de bon de livraison des échantillons"],
 ...Object.entries(extraServices),
];
export const paths: Record<string,string> = {access:"/",register:"/inscription",hub:"/marches-publics",remise:"/remise",requests:"/demandes",facture:"/demandes?type=facture",livraison:"/demandes?type=livraison",echantillons:"/demandes?type=echantillons",imported:"/catalogue/bureau",moroccan:"/catalogue/maroc",china:"/catalogue/chine",...Object.fromEntries(Object.keys(extraServices).map(id=>[id,`/services/${id}`]))};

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
    return type === "facture" || type === "livraison" || type === "echantillons" ? type : "requests";
  }
  return Object.keys(paths).find(id => {
    if (id === "access" || id === "register" || paths[id] !== pathname) return false;
    return !buyerCatalogueId(id) || search.get("depuis") === "services";
  });
}
