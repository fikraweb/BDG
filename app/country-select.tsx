import type { ComponentProps } from "react";
import { OIC_FLAG_CODES, flagName } from "@/lib/access-banners";
import { countryCode } from "@/lib/countries";

const countries = OIC_FLAG_CODES.map(code => ({ code, name: flagName(code) }))
  .sort((a, b) => a.name.localeCompare(b.name, "fr"));

export default function CountrySelect({ name = "country", defaultValue = "", value, ...props }: Pick<ComponentProps<"select">, "name" | "onChange"> & { defaultValue?: string; value?: string }) {
  const selection = value === undefined ? { defaultValue: countryCode(defaultValue) ?? "" } : { value: countryCode(value) ?? "" };
  return <select name={name} required autoComplete="country" {...selection} {...props}>
    <option value="" disabled>Choisissez votre pays</option>
    {countries.map(({ code, name }) => <option value={code} key={code}>{name}</option>)}
  </select>;
}
