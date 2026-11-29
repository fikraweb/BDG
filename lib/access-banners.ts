export const OIC_FLAG_CODES = [
  "MA", "AF", "AL", "DZ", "AZ", "BH", "BD", "BJ", "BN", "BF", "CM", "TD",
  "KM", "CI", "DJ", "EG", "GA", "GM", "GN", "GW", "GY", "ID", "IR", "IQ",
  "JO", "KZ", "KW", "KG", "LB", "LY", "MY", "MV", "ML", "MR", "MZ", "NE",
  "NG", "OM", "PK", "PS", "QA", "SA", "SN", "SL", "SO", "SD", "SR", "SY",
  "TJ", "TG", "TN", "TR", "TM", "UG", "AE", "UZ", "YE",
] as const;
export const FLAG_CODES = [...OIC_FLAG_CODES, "DE", "BE", "CA", "CN", "ES", "US", "FR", "IT", "JP", "PT", "GB"] as const;
export type FlagCode = typeof FLAG_CODES[number];
export type AccessBanners = { brandText: string; welcomeText: string; flags: FlagCode[]; flagCatalogVersion: number };
export const BANNER_TEXT_LIMIT = 80;
export const FLAG_CATALOG_VERSION = 2;
export const DEFAULT_ACCESS_BANNERS: AccessBanners = { brandText: "BDG", welcomeText: "Bienvenue", flags: [...OIC_FLAG_CODES], flagCatalogVersion: FLAG_CATALOG_VERSION };

const countries = new Intl.DisplayNames("fr", { type: "region" });
export function flagName(code: FlagCode) { return countries.of(code) ?? code; }
export function isFlagCode(value: unknown): value is FlagCode {
  return FLAG_CODES.some(code => code === value);
}
