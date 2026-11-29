"use client";

import { useState, type FormEvent } from "react";
import CountrySelect from "@/app/country-select";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

const fields = [
  { name: "firstName", label: "Prénom", type: "text", max: 80, autoComplete: "given-name" },
  { name: "lastName", label: "Nom", type: "text", max: 80, autoComplete: "family-name" },
  { name: "phone", label: "Téléphone", type: "tel", max: 30, autoComplete: "tel" },
  { name: "email", label: "Email", type: "email", max: 254, autoComplete: "email" },
] as const;

export default function AccessRequestDialog() {
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const body = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/access-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await response.json() as { received?: boolean; error?: string };
      if (!response.ok || !data.received) throw new Error(data.error || "La demande n’a pas pu être enregistrée.");
      setSent(true);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "La demande n’a pas pu être enregistrée.");
    } finally { setBusy(false); }
  }

  return <Dialog>
    <DialogTrigger asChild><button type="button" className="access-request-trigger">Demander le mot de passe</button></DialogTrigger>
    <DialogContent className="access-request-dialog">
      <DialogTitle>Demander le mot de passe</DialogTitle>
      <DialogDescription>L’équipe BDG vous répondra par email.</DialogDescription>
      {sent ? <p role="status">Votre demande a été prise en compte.</p> : <form onSubmit={submit}>
        <fieldset disabled={busy} className="access-request-fields">
          {fields.map(field => <label className="field" key={field.name}>{field.label}
            <input name={field.name} type={field.type} autoComplete={field.autoComplete} required maxLength={field.max}/>
          </label>)}
          <label className="field">Pays<CountrySelect/></label>
          <button type="submit" className="primary-button">{busy ? "Envoi…" : "Envoyer ma demande"}</button>
        </fieldset>
        {error && <p className="form-error" role="alert">{error}</p>}
      </form>}
    </DialogContent>
  </Dialog>;
}
