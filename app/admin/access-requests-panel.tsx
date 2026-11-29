"use client";

import { useEffect, useState, type FormEvent } from "react";
import type { AccessRequest } from "@/lib/access-requests";

export default function AccessRequestsPanel({ token, onSessionExpired }: { token: string; onSessionExpired: () => void }) {
  const [requests, setRequests] = useState<AccessRequest[] | null>(null);
  const [selection, setSelection] = useState<{ id: string; decision: "accepted" | "refused" } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function refresh() {
    setError("");
    try {
      const response = await fetch("/api/access-requests", { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
      const data = await response.json() as { requests: AccessRequest[]; error?: string };
      if (response.status === 403) onSessionExpired();
      if (!response.ok) throw new Error(data.error);
      setRequests(data.requests);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Chargement impossible.");
    }
  }
  useEffect(() => { void refresh(); }, [token]);

  async function answer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selection || busy) return;
    const code = new FormData(event.currentTarget).get("code");
    setBusy(true);
    setNotice("");
    try {
      const response = await fetch("/api/access-requests", {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ ...selection, code }),
      });
      const data = await response.json() as { requests: AccessRequest[]; error?: string };
      if (response.status === 403) onSessionExpired();
      if (!response.ok) throw new Error(data.error);
      setRequests(data.requests);
      setSelection(null);
      setError("");
      setNotice("Réponse acceptée par le service d’envoi.");
    } catch (reason) {
      await refresh();
      setError(reason instanceof Error ? reason.message : "L’envoi n’a pas été confirmé.");
    } finally { setBusy(false); }
  }

  return <section className="admin-panel">
    <div className="company-content-heading">
      <div className="admin-panel-heading"><h2>Demandes de mot de passe</h2><p>Consultez les demandes et envoyez votre réponse au destinataire.</p></div>
      <button type="button" className="secondary-button" onClick={() => void refresh()} disabled={busy}>Actualiser</button>
    </div>
    {error && <p className="form-error" role="alert">{error}</p>}
    {notice && <p role="status">{notice}</p>}
    {!requests ? <p>{error ? "Liste indisponible." : "Chargement…"}</p> : !requests.length ? <p>Aucune demande reçue.</p> :
      <ul className="company-content-list">
        {requests.map(request => <li key={request.id}>
          <div>
            <h3>{request.firstName} {request.lastName}</h3>
            <p>{request.email} · {request.phone} · {request.country}</p>
            <small>{request.status === "sent" ? request.decision === "accepted" ? "Acceptée · réponse envoyée" : "Refusée · réponse envoyée" : request.status === "failed" ? "Envoi à réessayer" : request.status === "sending" ? "Envoi en cours" : "En attente"}</small>
          </div>
          {request.status !== "sent" && request.status !== "sending" && selection?.id !== request.id && <div className="company-content-actions">
            {(!request.decision || request.decision === "accepted") && <button type="button" className="primary-button" disabled={busy} onClick={() => setSelection({ id: request.id, decision: "accepted" })}>Accepter</button>}
            {(!request.decision || request.decision === "refused") && <button type="button" className="secondary-button" disabled={busy} onClick={() => setSelection({ id: request.id, decision: "refused" })}>Refuser</button>}
          </div>}
          {selection?.id === request.id && <form key={selection.decision} className="admin-access-request-answer" onSubmit={answer}>
            <fieldset className="admin-fields" disabled={busy}>
              {selection.decision === "accepted" && <label className="field admin-full">Code d’accès actuel
                <input name="code" type="password" required maxLength={128} autoComplete="off"/>
              </label>}
              <div className="company-content-actions admin-full">
                <button type="submit" className="primary-button">{busy ? "Envoi…" : selection.decision === "accepted" ? "Envoyer le code" : "Envoyer le refus"}</button>
                <button type="button" className="secondary-button" onClick={() => setSelection(null)}>Annuler</button>
              </div>
            </fieldset>
          </form>}
        </li>)}
      </ul>}
  </section>;
}
