import { flagName, isFlagCode, OIC_FLAG_CODES, type FlagCode } from "@/lib/access-banners";

const officialNames: Record<FlagCode, string> = {
  MA: "Royaume du Maroc", AF: "Afghanistan", AL: "République d’Albanie",
  DZ: "République algérienne démocratique et populaire", AZ: "République d’Azerbaïdjan",
  BH: "Royaume de Bahreïn", BD: "République populaire du Bangladesh", BJ: "République du Bénin",
  BN: "Brunei Darussalam", BF: "Burkina Faso", CM: "République du Cameroun", TD: "République du Tchad",
  KM: "Union des Comores", CI: "République de Côte d’Ivoire", DJ: "République de Djibouti",
  EG: "République arabe d’Égypte", GA: "République gabonaise", GM: "République de Gambie",
  GN: "République de Guinée", GW: "République de Guinée-Bissau", GY: "République coopérative du Guyana",
  ID: "République d’Indonésie", IR: "République islamique d’Iran", IQ: "République d’Iraq",
  JO: "Royaume hachémite de Jordanie", KZ: "République du Kazakhstan", KW: "État du Koweït",
  KG: "République kirghize", LB: "République libanaise", LY: "État de Libye", MY: "Malaisie",
  MV: "République des Maldives", ML: "République du Mali", MR: "République islamique de Mauritanie",
  MZ: "République du Mozambique", NE: "République du Niger", NG: "République fédérale du Nigéria",
  OM: "Sultanat d’Oman", PK: "République islamique du Pakistan", PS: "État de Palestine",
  QA: "État du Qatar", SA: "Royaume d’Arabie saoudite", SN: "République du Sénégal",
  SL: "République de Sierra Leone", SO: "République fédérale de Somalie", SD: "République du Soudan",
  SR: "République du Suriname", SY: "République arabe syrienne", TJ: "République du Tadjikistan",
  TG: "République togolaise", TN: "République tunisienne", TR: "République de Türkiye",
  TM: "Turkménistan", UG: "République de l’Ouganda", AE: "Émirats arabes unis",
  UZ: "République d’Ouzbékistan", YE: "République du Yémen",
};

export function countryCode(value: unknown) {
  if (typeof value !== "string") return undefined;
  const name = value.trim();
  if (isFlagCode(name)) return name;
  return OIC_FLAG_CODES.find(code => [flagName(code), officialNames[code]].some(label =>
    label.localeCompare(name, "fr", { sensitivity: "base" }) === 0));
}

export function countryName(value: unknown) {
  const code = countryCode(value);
  return code ? officialNames[code] : typeof value === "string" ? value : "";
}
