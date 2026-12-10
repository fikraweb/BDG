"use client";

import { useRef, useState, type FormEvent } from "react";

export default function EmailPanel({ token, onSessionExpired }: { token: string; onSessionExpired: () => void }) {
  const key = useRef<string | null>(null);
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState<{ error: boolean; message: string } | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;
    const form = event.currentTarget;
    const body = { ...Object.fromEntries(new FormData(form)), key: key.current ??= crypto.randomUUID() };
    setFeedback(null);
    setSending(true);
    try {
      const response = await fetch("/api/admin/email", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(body),
      });
      if (response.status === 403) onSessionExpired();
      const data = await response.json() as { sent?: boolean; error?: string };
      if (!response.ok || !data.sent) throw new Error(data.error || "L’envoi n’a pas été confirmé.");
      form.reset();
      key.current = null;
      setFeedback({ error: false, message: "Message accepté par le service d’envoi." });
    } catch (error) {
      setFeedback({ error: true, message: error instanceof Error ? error.message : "L’envoi n’a pas été confirmé." });
    } finally {
      setSending(false);
    }
  }

  return <section className="admin-panel">
    <div className="admin-panel-heading"><h2>Envoyer un e-mail</h2></div>
    <form onSubmit={submit} onChange={() => { key.current = null; setFeedback(null); }}>
      <fieldset className="admin-fields" disabled={sending}>
        <label className="field">Expéditeur<select name="sender" defaultValue="morocco">
          <option value="morocco">Maroc · president.bdg@by-bdg.com</option>
          <option value="international">International · general.principal.international@by-bdg.com</option>
        </select></label>
        <label className="field">Destinataire<input type="email" name="to" maxLength={254} required/></label>
        <label className="field admin-full">Objet<input name="subject" maxLength={200} required/></label>
        <label className="field admin-full">Message<textarea name="message" rows={5} maxLength={10000} required/></label>
        <div className="admin-full"><button type="submit" className="primary-button">{sending ? "Envoi…" : "Envoyer le message"}</button></div>
      </fieldset>
    </form>
    {feedback && <p className={feedback.error ? "form-error" : "admin-help"} role={feedback.error ? "alert" : "status"}>{feedback.message}</p>}
  </section>;
}
