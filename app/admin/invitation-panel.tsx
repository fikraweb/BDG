"use client";

import CountrySelect from "@/app/country-select";
import { useRef, useState, type FormEvent } from "react";
import { ImageOff, Plus, Send } from "lucide-react";
import { money } from "@/lib/catalog";
import { invitationCatalogue } from "@/lib/invitation-catalogue";

function ProductThumbnail({ src }: { src: string }) {
  const [failed, setFailed] = useState(false);
  return <span className="invitation-product-thumbnail">
    {failed
      ? <ImageOff size={22} aria-label="Photo indisponible"/>
      : <img src={src} alt="" width={70} height={56} loading="lazy" onError={() => setFailed(true)}/>}
  </span>;
}

export default function InvitationPanel({ token, onSessionExpired }: { token: string; onSessionExpired: () => void }) {
  const [showCatalogue, setShowCatalogue] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ error: boolean; message: string } | null>(null);
  const key = useRef<string | null>(null);
  const sending = useRef(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending.current) return;
    const form = event.currentTarget;
    sending.current = true;
    setBusy(true);
    setFeedback(null);
    key.current ??= crypto.randomUUID();
    try {
      const response = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ ...Object.fromEntries(new FormData(form)), action: "invitation-send", products: selected, key: key.current }),
      });
      const data = await response.json() as { sent?: boolean; error?: string };
      if (response.status === 403) onSessionExpired();
      if (!response.ok || !data.sent) throw new Error(data.error || "L’envoi n’a pas été confirmé.");
      form.reset();
      setSelected([]);
      setShowCatalogue(false);
      key.current = null;
      setFeedback({ error: false, message: "Invitation acceptée par le service d’envoi." });
    } catch (error) {
      setFeedback({ error: true, message: error instanceof Error ? error.message : "L’envoi n’a pas été confirmé." });
    } finally {
      sending.current = false;
      setBusy(false);
    }
  }

  return <section className="admin-panel">
    <div className="admin-panel-heading">
      <h2>Invitez un destinataire</h2>
      <p>Envoyez le lien du site et un rappel de confidentialité. Vous pouvez joindre un PDF des produits sélectionnés.</p>
    </div>
    <form onSubmit={submit} onChange={() => { key.current = null; setFeedback(null); }}>
      <fieldset className="admin-fields" disabled={busy}>
        <label className="field admin-full">Email du destinataire<input name="email" type="email" required maxLength={254} placeholder="destinataire@exemple.ma"/></label>
        <label className="field">N° / référence du devis<input name="reference" required maxLength={100} placeholder="Ex. : BDG 5/2026"/></label>
        <label className="field">Pays<CountrySelect name="maitreOuvrage"/></label>
        <label className="field admin-full">Objet de la prestation<textarea name="objet" rows={4} required maxLength={1000} placeholder="Ex. : Fourniture de mobilier de bureaux"/></label>
        <label className="field admin-full">Nom du signataire du PDF<input name="signer" maxLength={100}/></label>
        <div className="admin-full invitation-catalogue">
          <button type="button" className="secondary-button" aria-expanded={showCatalogue} aria-controls="invitation-products" onClick={() => setShowCatalogue(value => !value)}>
            <Plus size={16} aria-hidden="true"/>Choisir les produits du catalogue
          </button>
          <div id="invitation-products" className="invitation-products" hidden={!showCatalogue}>
            {invitationCatalogue.map(category => <fieldset key={category.label}>
              <legend>{category.label}</legend>
              {category.products.map(product => <label key={product.id}>
                <input type="checkbox" checked={selected.includes(product.id)} onChange={event => setSelected(current => event.target.checked ? [...current, product.id] : current.filter(id => id !== product.id))}/>
                <ProductThumbnail src={product.image}/>
                <span>{product.title}<strong>{money(product.price)}</strong></span>
              </label>)}
            </fieldset>)}
          </div>
          <p role="status">{selected.length ? `${selected.length} produit(s) dans le PDF joint.` : "Aucun produit sélectionné. L’invitation sera envoyée sans PDF."}</p>
        </div>
        <div className="admin-full"><button type="submit" className="primary-button"><Send size={16} aria-hidden="true"/>{busy ? "Envoi…" : "Envoyer l’invitation"}</button></div>
      </fieldset>
    </form>
    {feedback && <p className={feedback.error ? "form-error" : "admin-help"} role={feedback.error ? "alert" : "status"}>{feedback.message}</p>}
  </section>;
}
