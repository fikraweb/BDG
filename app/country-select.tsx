import type { ComponentProps } from "react";
import { OIC_FLAG_CODES, flagName } from "@/lib/access-banners";
import { arabicCountryName } from "@/lib/document-arabic";
import { countryCode } from "@/lib/countries";

const countries = OIC_FLAG_CODES.map(code => ({ code, name: flagName(code) }))
  .sort((a, b) => a.name.localeCompare(b.name, "fr"));

export default function CountrySelect({ name = "country", defaultValue = "", value, language = "fr", ...props }: Pick<ComponentProps<"select">, "name" | "onChange"> & { defaultValue?: string; value?: string; language?: "ar" | "fr" }) {
  const selection = value === undefined ? { defaultValue: countryCode(defaultValue) ?? "" } : { value: countryCode(value) ?? "" };
  return <select name={name} required autoComplete="country" {...selection} {...props}>
    <option value="" disabled>{language === "ar" ? "اختر البلد" : "Choisissez votre pays"}</option>
    {countries.map(({ code, name }) => <option value={code} key={code}>{language === "ar" ? arabicCountryName(code) : name}</option>)}
  </select>;
}
