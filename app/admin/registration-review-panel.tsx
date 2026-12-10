"use client";

import { useEffect, useState } from "react";
import { countryOptionName, isCountryCode } from "@/lib/countries";
import type { RegistrationReview } from "@/lib/registration-review";

export default function RegistrationReviewPanel({ token, onSessionExpired }: { token: string; onSessionExpired: () => void }) {
  const [requests, setRequests] = useState<RegistrationReview[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function request(method = "GET", body?: Record<string, unknown>, path = "") {
    const response = await fetch("/api/registrations" + path, {
      method, cache: "no-store",
      headers: { Authorization: `Bearer ${token}`, ...(body ? { "Content-Type": "application/json" } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (response.status === 403) onSessionExpired();
    if (!response.ok) {
      const data = await response.json() as { error?: string };
      throw new Error(data.error || "Opération impossible.");
    }
    return response;
  }

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError("");
    try { await action(); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "Opération impossible."); }
    finally { setBusy(false); }
  }

  async function load() {
    const { requests } = await (await request()).json() as { requests: RegistrationReview[] };
    setRequests(requests);
  }

  useEffect(() => { void run(load); }, [token]);

  async function download(id: string) {
    const response = await request("GET", undefined, "?document=" + encodeURIComponent(id));
    const url = URL.createObjectURL(await response.blob());
    const link = document.createElement("a");
    link.href = url;
    link.download = response.headers.get("Content-Disposition")?.match(/filename="([^"]+)"/)?.[1] || "justificatif";
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 30000);
  }

  async function decide(id: string, decision: "accepted" | "refused") {
    const { requests } = await (await request("PATCH", { id, decision })).json() as { requests: RegistrationReview[] };
    setRequests(requests);
  }

  return <section className="admin-panel">
    <div className="company-content-heading">
      <div className="admin-panel-heading"><h2>Demandes d’inscription</h2><p>Consultez le justificatif avant de prendre votre décision.</p></div>
      <button type="button" className="secondary-button" disabled={busy} onClick={() => void run(load)}>Actualiser</button>
    </div>
    {error && <p className="form-error" role="alert">{error}</p>}
    {!requests ? <p>{error ? "Liste indisponible." : "Chargement…"}</p> : !requests.length ? <p>Aucune inscription reçue.</p> :
      <ul className="company-content-list">{requests.map(entry => <li key={entry.id}>
        <div>
          <h3>{entry.name}</h3>
          <p>{entry.email} · {entry.phone} · {isCountryCode(entry.country) ? countryOptionName(entry.country) : entry.country}</p>
          <small>{entry.status === "accepted" ? "Acceptée" : entry.status === "refused" ? "Refusée" : "En attente"}</small>
          {entry.decisionEmail && <p role="status">{entry.decisionEmail === "sent" ? "E-mail envoyé" : entry.decisionEmail === "sending" ? "Envoi en cours" : "Envoi de l’e-mail à réessayer"}</p>}
        </div>
        <div className="company-content-actions">
          {entry.hasDocument && <button type="button" className="secondary-button" disabled={busy} onClick={() => void run(() => download(entry.id))}>Télécharger le justificatif</button>}
          {entry.status !== "pending" && entry.decisionEmail === "failed" && <button type="button" className="secondary-button" disabled={busy} onClick={() => void run(() => decide(entry.id, entry.status as "accepted" | "refused"))}>Renvoyer l’e-mail</button>}
          {entry.status === "pending" && <>
            <button type="button" className="primary-button" disabled={busy || !entry.hasDocument} onClick={() => void run(() => decide(entry.id, "accepted"))}>Accepter</button>
            <button type="button" className="secondary-button" disabled={busy} onClick={() => void run(() => decide(entry.id, "refused"))}>Refuser</button>
          </>}
        </div>
      </li>)}</ul>}
  </section>;
}
