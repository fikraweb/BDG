"use client";

import { useState, type FormEvent } from "react";
import CountrySelect from "@/app/country-select";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

const fields = [
  { name: "firstName", label: "الاسم الشخصي", type: "text", max: 80, autoComplete: "given-name" },
  { name: "lastName", label: "الاسم العائلي", type: "text", max: 80, autoComplete: "family-name" },
  { name: "phone", label: "رقم الهاتف", type: "tel", max: 30, autoComplete: "tel" },
  { name: "email", label: "البريد الإلكتروني", type: "email", max: 254, autoComplete: "email" },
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
      if (!response.ok || !data.received) throw new Error(data.error || "تعذّر تسجيل الطلب.");
      setSent(true);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "تعذّر تسجيل الطلب.");
    } finally { setBusy(false); }
  }

  return <Dialog>
    <DialogTrigger asChild><button type="button" className="access-request-trigger">طلب رمز الدخول</button></DialogTrigger>
    <DialogContent className="access-request-dialog" dir="rtl">
      <DialogTitle>طلب رمز الدخول</DialogTitle>
      <DialogDescription>سيتواصل معك فريق BDG عبر البريد الإلكتروني.</DialogDescription>
      {sent ? <p role="status">تم تسجيل طلبك.</p> : <form onSubmit={submit}>
        <fieldset disabled={busy} className="access-request-fields">
          {fields.map(field => <label className="field" key={field.name}>{field.label}
            <input name={field.name} type={field.type} autoComplete={field.autoComplete} required maxLength={field.max}/>
          </label>)}
          <label className="field">البلد<CountrySelect language="ar"/></label>
          <button type="submit" className="primary-button">{busy ? "جارٍ الإرسال…" : "إرسال الطلب"}</button>
        </fieldset>
        {error && <p className="form-error" role="alert">{error}</p>}
      </form>}
    </DialogContent>
  </Dialog>;
}
