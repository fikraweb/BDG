"use client";

import { useRef, useState, type FormEvent } from "react";
import { Send } from "lucide-react";

export default function InvitationPanel({ token, onSessionExpired }: { token: string; onSessionExpired: () => void }) {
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
        body: JSON.stringify({ ...Object.fromEntries(new FormData(form)), action: "invitation-send", key: key.current }),
      });
      const data = await response.json() as { sent?: boolean; error?: string };
      if (response.status === 403) onSessionExpired();
      if (!response.ok || !data.sent) throw new Error(data.error || "L’envoi n’a pas été confirmé.");
      form.reset();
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
      <p>Le destinataire reçoit un e-mail de bienvenue avec le code d’accès et le lien du site.</p>
    </div>
    <form onSubmit={submit} onChange={() => { key.current = null; setFeedback(null); }}>
      <fieldset className="admin-fields" disabled={busy}>
        <label className="field admin-full">Email du destinataire<input name="email" type="email" required maxLength={254} placeholder="destinataire@exemple.ma"/></label>
        <div className="admin-full"><button type="submit" className="primary-button"><Send size={16} aria-hidden="true"/>{busy ? "Envoi…" : "Envoyer l’invitation"}</button></div>
      </fieldset>
    </form>
    {feedback && <p className={feedback.error ? "form-error" : "admin-help"} role={feedback.error ? "alert" : "status"}>{feedback.message}</p>}
  </section>;
}
