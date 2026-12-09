import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "عن بوابة By BDG",
  description: "تعرّف على بوابة By BDG، وطريقة طلب رمز الدخول وإنشاء حساب ومتابعة الطلبات والوثائق.",
  robots: { index: true, follow: true },
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <div className="bdg-arabic-portal" dir="rtl">
      <main className="bdg-themed buyer-workspace">
        <div className="page-width document-page">
          <section className="bdg-hub-heading">
            <img src="/images/bdg-logo.webp" alt="" width={74} height={74}/>
            <h1>عن بوابة By BDG</h1>
          </section>
          <section className="form-section">
            <h2>الطلبات والوثائق</h2>
            <p>توفّر بوابة By BDG مساحة رقمية لإرسال الطلبات ومتابعة سجلّها والاطلاع على الوثائق المتاحة في حسابك.</p>
            <h2>كيف تبدأ؟</h2>
            <p>من صفحة الدخول، اختر «طلب رمز الدخول» وأرسل بياناتك. بعد الموافقة، يصلك الرمز عبر البريد الإلكتروني. يمكنك بعد ذلك تقديم طلب التسجيل للدخول إلى حسابك بعد مراجعته.</p>
            <p><Link href="/" className="secondary-button">صفحة الدخول وطلب الرمز</Link></p>
          </section>
        </div>
      </main>
    </div>
  );
}
