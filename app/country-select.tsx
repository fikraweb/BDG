import { OIC_FLAG_CODES, flagName } from "@/lib/access-banners";

const countries = OIC_FLAG_CODES.map(code => ({ code, name: flagName(code) }))
  .sort((a, b) => a.name.localeCompare(b.name, "fr"));

export default function CountrySelect() {
  return <select name="country" required autoComplete="country" defaultValue="">
    <option value="" disabled>Choisissez votre pays</option>
    {countries.map(({ code, name }) => <option value={code} key={code}>{name}</option>)}
  </select>;
}
