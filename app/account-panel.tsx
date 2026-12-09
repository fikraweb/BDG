"use client";

import { useEffect, useState, type FormEvent } from "react";
import { CheckCircle2, Loader2, LockKeyhole, UserRound, X } from "lucide-react";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { BDG_COUNTRY_CODE, BDG_COUNTRY_NAME, countryCode } from "@/lib/countries";
import type { Buyer } from "@/lib/catalog";
import type { ProcurementType } from "@/lib/procurement";

const regions = new Intl.DisplayNames(["ar"], { type: "region" });
const procurementLabels: Record<ProcurementType, string> = {
  bon_de_commande: "سند طلب",
  marches: "صفقات",
};

const passwordErrors: Record<number, string> = {
  401: "كلمة المرور الحالية غير صحيحة.",
  403: "سجّل الدخول إلى حسابك لتغيير كلمة المرور.",
  409: "تغيّرت كلمة المرور مؤخراً. سجّل الدخول مجدداً قبل إعادة المحاولة.",
  429: "محاولات كثيرة. أعد المحاولة بعد ١٥ دقيقة.",
};

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  buyer: Buyer;
  onChangePassword: (values: Record<string, unknown>) => Promise<void>;
};

export default function AccountPanel({ open, onOpenChange, buyer, onChangePassword }: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [current, setCurrent] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const country = countryCode(buyer.maitreOuvrage);

  useEffect(() => {
    if (!open) {
      setCurrent("");
      setPassword("");
      setConfirmation("");
      setError("");
      setSuccess(false);
    }
  }, [open]);

  async function change(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setSuccess(false);
    if (password !== confirmation) {
      setError("كلمتا المرور غير متطابقتين.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await onChangePassword({ currentPassword: current, password, confirmPassword: confirmation });
      setCurrent("");
      setPassword("");
      setConfirmation("");
      setSuccess(true);
    } catch (err) {
      const status = (err as { status?: number } | null)?.status;
      setError((status && passwordErrors[status]) || "تعذّر تغيير كلمة المرور. أعد المحاولة.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={value => { if (!busy) onOpenChange(value); }}>
      <DialogContent className="account-dialog bdg-account-dialog" lang="ar" dir="rtl" showCloseButton={false}>
        <DialogTitle><UserRound size={23} aria-hidden="true"/>حسابي</DialogTitle>
        <DialogDescription>بيانات حسابك وكلمة المرور.</DialogDescription>
        <DialogClose className="bdg-menu-close" disabled={busy} aria-label="إغلاق حسابي"><X size={20}/></DialogClose>
        <dl className="account-details">
          <div><dt>الاسم الكامل</dt><dd dir="auto">{buyer.name}</dd></div>
          <div><dt>البريد الإلكتروني</dt><dd><bdi dir="ltr">{buyer.email}</bdi></dd></div>
          <div><dt>الهاتف</dt><dd><bdi dir="ltr">{buyer.phone}</bdi></dd></div>
          <div><dt>البلد</dt><dd dir="auto">{country === BDG_COUNTRY_CODE ? BDG_COUNTRY_NAME : country ? regions.of(country) : buyer.maitreOuvrage || "غير محدد"}</dd></div>
          <div><dt>إطار الشراء</dt><dd>{buyer.procurementType ? procurementLabels[buyer.procurementType] : "غير محدد"}</dd></div>
          <div><dt>المدينة</dt><dd dir="auto">{buyer.city || "غير محددة"}</dd></div>
        </dl>
        <form onSubmit={change} className="account-password-form">
          <h2><LockKeyhole size={19} aria-hidden="true"/>تغيير كلمة المرور</h2>
          <fieldset disabled={busy}>
            <label className="field">كلمة المرور الحالية
              <input dir="auto" type="password" required maxLength={128} autoComplete="current-password" value={current} onChange={e => setCurrent(e.target.value)}/>
            </label>
            <label className="field">كلمة المرور الجديدة
              <input dir="auto" type="password" required minLength={8} maxLength={128} autoComplete="new-password" value={password} onChange={e => setPassword(e.target.value)} aria-describedby="bdg-password-length"/>
              <small id="bdg-password-length">٨ أحرف على الأقل.</small>
            </label>
            <label className="field">تأكيد كلمة المرور الجديدة
              <input dir="auto" type="password" required minLength={8} maxLength={128} autoComplete="new-password" value={confirmation} onChange={e => setConfirmation(e.target.value)}/>
            </label>
          </fieldset>
          {error && <p className="form-error" role="alert">{error}</p>}
          {success && <p className="account-success" role="status"><CheckCircle2 size={18}/>تم تغيير كلمة المرور.</p>}
          <button className="primary-button" disabled={busy}>
            {busy ? <Loader2 size={18} className="spin"/> : <LockKeyhole size={18}/>}
            حفظ كلمة المرور
          </button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
