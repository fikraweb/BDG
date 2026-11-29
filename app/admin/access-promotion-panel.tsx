"use client";

import { useState } from "react";
import { emptyAccessPromotion, promotionImageLimit, promotionTextLimit, type AccessPromotion } from "@/lib/access-promotion";

async function prepareImage(file: File) {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size > 12_000_000) {
    throw new Error("Choisissez une image JPG, PNG ou WebP de 12 Mo maximum.");
  }
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const factor = Math.min(1, 720 / image.naturalWidth, 480 / image.naturalHeight);
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * factor));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * factor));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Impossible de préparer l’image.");
    context.fillStyle = "#102d24";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    for (const quality of [.86, .72, .55, .4]) {
      const encoded = canvas.toDataURL("image/jpeg", quality);
      if (encoded.length <= promotionImageLimit && encoded.startsWith("data:image/jpeg;base64,")) return encoded;
    }
    throw new Error("L’image est trop lourde. Choisissez une image plus légère.");
  } finally {
    URL.revokeObjectURL(url);
  }
}

export default function AccessPromotionPanel({ promotion, revision, locked, onSave }: {
  promotion: AccessPromotion;
  revision: number;
  locked: boolean;
  onSave: (action: string, values: Record<string, unknown>) => Promise<boolean>;
}) {
  const [draft, setDraft] = useState(promotion ?? emptyAccessPromotion);
  const [reading, setReading] = useState(false);
  const [error, setError] = useState("");

  return <section className="admin-panel admin-access-promotion">
    <div className="admin-panel-heading">
      <h2>Bandeau publicitaire</h2>
      <p>Affichez une image et un texte sur la page d’accès.</p>
    </div>
    <form onSubmit={event => { event.preventDefault(); if (!reading) void onSave("access-promotion-save", { ...draft, revision }); }}>
      <fieldset className="admin-fields" disabled={locked || reading}>
        <label className="field admin-full">Image du bandeau
          <input type="file" accept="image/jpeg,image/png,image/webp" onChange={async event => {
            const file = event.currentTarget.files?.[0];
            event.currentTarget.value = "";
            if (!file) return;
            setReading(true);
            setError("");
            try {
              const image = await prepareImage(file);
              setDraft(current => ({ ...current, image }));
            } catch (reason) {
              setError(reason instanceof Error ? reason.message : "Impossible de lire l’image.");
            } finally {
              setReading(false);
            }
          }}/>
        </label>
        {draft.image && <div className="admin-full admin-access-promotion-preview">
          <img src={draft.image} alt="Aperçu du bandeau"/>
          <button type="button" className="secondary-button" onClick={() => setDraft({ ...draft, image: "", enabled: false })}>Retirer l’image</button>
        </div>}
        <label className="field admin-full">Texte du bandeau
          <textarea rows={3} value={draft.text} maxLength={promotionTextLimit} required={draft.enabled} onChange={event => setDraft({ ...draft, text: event.target.value })}/>
        </label>
        <label className="company-content-visibility admin-full"><input type="checkbox" checked={draft.enabled} onChange={event => setDraft({ ...draft, enabled: event.target.checked })}/>Afficher sur la page d’accès</label>
        <div className="admin-full"><button type="submit" className="primary-button" disabled={draft.enabled && !draft.image}>Enregistrer le bandeau publicitaire</button></div>
      </fieldset>
      {reading && <p role="status">Préparation de l’image…</p>}
      {error && <p className="form-error" role="alert">{error}</p>}
    </form>
  </section>;
}
