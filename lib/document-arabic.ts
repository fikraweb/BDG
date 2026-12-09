import { BDG_COUNTRY_CODE, BDG_COUNTRY_NAME, countryCode, countryName } from "@/lib/countries";
import type { DocumentKind } from "@/lib/document-types";

export const arabicDocumentTitles: Record<DocumentKind, string> = {
  facture: "فاتورة",
  livraison: "سند التسليم",
  echantillons: "سند تسليم العينات",
  declaration: "تصريح بالشرف",
  engagement: "عقد الالتزام",
  garantie: "شهادة الضمان",
};

const regions = new Intl.DisplayNames("ar", { type: "region" });
const officialNames: Partial<Record<NonNullable<ReturnType<typeof countryCode>>, string>> = {
  [BDG_COUNTRY_CODE]: BDG_COUNTRY_NAME,
  MA: "المملكة المغربية", DZ: "الجمهورية الجزائرية الديمقراطية الشعبية",
  TN: "الجمهورية التونسية", SA: "المملكة العربية السعودية", EG: "جمهورية مصر العربية",
  JO: "المملكة الأردنية الهاشمية", AE: "الإمارات العربية المتحدة", QA: "دولة قطر",
  KW: "دولة الكويت", BH: "مملكة البحرين", OM: "سلطنة عمان", PS: "دولة فلسطين",
};

export function arabicCountryName(country: unknown) {
  const code = countryCode(country);
  return code ? officialNames[code] ?? regions.of(code) ?? code : countryName(country) || "غير محدد";
}

const units = ["صفر", "واحد", "اثنان", "ثلاثة", "أربعة", "خمسة", "ستة", "سبعة", "ثمانية", "تسعة", "عشرة", "أحد عشر", "اثنا عشر", "ثلاثة عشر", "أربعة عشر", "خمسة عشر", "ستة عشر", "سبعة عشر", "ثمانية عشر", "تسعة عشر"];
const tens = ["", "", "عشرون", "ثلاثون", "أربعون", "خمسون", "ستون", "سبعون", "ثمانون", "تسعون"];
const hundreds = ["", "مائة", "مائتان", "ثلاثمائة", "أربعمائة", "خمسمائة", "ستمائة", "سبعمائة", "ثمانمائة", "تسعمائة"];

function integer(n: number): string {
  if (n < 20) return units[n];
  if (n < 100) return [n % 10 ? units[n % 10] : "", tens[Math.floor(n / 10)]].filter(Boolean).join(" و");
  if (n < 1000) return [hundreds[Math.floor(n / 100)], n % 100 ? integer(n % 100) : ""].filter(Boolean).join(" و");
  for (const [power, singular, dual, plural] of [
    [1e9, "مليار", "ملياران", "مليارات"], [1e6, "مليون", "مليونان", "ملايين"], [1e3, "ألف", "ألفان", "آلاف"],
  ] as const) {
    if (n < power) continue;
    const multiple = Math.floor(n / power);
    const head = multiple === 1 ? singular : multiple === 2 ? dual : integer(multiple) + " " + (multiple <= 10 ? plural : singular);
    return head + (n % power ? " و" + integer(n % power) : "");
  }
  return units[0];
}

export function arabicAmountInWords(value: number) {
  const cents = Math.round(value * 100);
  const whole = Math.floor(cents / 100), rest = cents % 100;
  const currency = (count: number, singular: string, dual: string, plural: string) =>
    count === 1 ? singular + " واحد" : count === 2 ? dual : integer(count) + " " + (count >= 3 && count <= 10 ? plural : singular);
  return currency(whole, "درهم", "درهمان", "دراهم") + (rest ? " و" + currency(rest, "سنتيم", "سنتيمان", "سنتيمات") : "");
}
