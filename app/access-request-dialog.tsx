"use client";

import { useState, type FormEvent } from "react";
import AccessNotice from "@/app/access-notice";
import CountrySelect from "@/app/country-select";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

const fields = [
  { name: "firstName", label: "الاسم الشخصي", type: "text", max: 80, autoComplete: "given-name" },
  { name: "lastName", label: "الاسم العائلي", type: "text", max: 80, autoComplete: "family-name" },
  { name: "phone", label: "رقم الهاتف", type: "tel", max: 30, autoComplete: "tel" },
  { name: "email", label: "البريد الإلكتروني", type: "email", max: 254, autoComplete: "email" },
] as const;

export default function AccessRequestDialog() {
  const [confirmed, setConfirmed] = useState(false);
  const [open, setOpen] = useState(false);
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

  function close() {
    setOpen(false);
    setConfirmed(false);
    setSent(false);
    setError("");
  }

  return <Dialog open={open} onOpenChange={value => {
    if (value) setOpen(true);
    else if (!busy) close();
  }}>
    <DialogTrigger asChild><button type="button" className="access-request-trigger">طلب رمز الدخول</button></DialogTrigger>
    <DialogContent className={confirmed ? "access-request-dialog" : "bdg-access-notice-dialog"} dir="rtl" showCloseButton={confirmed}>
      {!confirmed ? <AccessNotice title="قبل طلب رمز الدخول"
        description="أدخل اسمك ورقم هاتفك وبريدك الإلكتروني واختر بلدك. بعد مراجعة الطلب والموافقة عليه، يرسل لك فريق BDG رمز الدخول عبر البريد الإلكتروني."
        onContinue={() => setConfirmed(true)} onBack={close}/> : <>
      <DialogTitle>طلب رمز الدخول</DialogTitle>
      <DialogDescription>سيتواصل معك فريق BDG عبر البريد الإلكتروني.</DialogDescription>
      {sent ? <p role="status">تم تسجيل طلبك.</p> : <form onSubmit={submit}>
        <fieldset disabled={busy} className="access-request-fields">
          {fields.map(field => <label className="field" key={field.name}>{field.label}
            <input name={field.name} type={field.type} autoComplete={field.autoComplete} autoFocus={field.name === "firstName"} required maxLength={field.max}/>
          </label>)}
          <label className="field">البلد<CountrySelect language="ar"/></label>
          <button type="submit" className="primary-button">{busy ? "جارٍ الإرسال…" : "إرسال الطلب"}</button>
        </fieldset>
        {error && <p className="form-error" role="alert">{error}</p>}
      </form>}
      </>}
    </DialogContent>
  </Dialog>;
}
