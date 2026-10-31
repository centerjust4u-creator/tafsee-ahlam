import type { Metadata } from "next";
import { ContactForm } from "@/components/ContactForm";
import { getSettings } from "@/server/settings";

export const metadata: Metadata = { title: "تواصل معنا" };

export default async function ContactPage() {
  const s = await getSettings();
  return (
    <div className="container-x py-14">
      <div className="mx-auto grid max-w-2xl gap-6">
        <div className="grid gap-3">
          <p className="eyebrow">الدعم</p>
          <h1 className="text-3xl font-extrabold sm:text-4xl">تواصل معنا</h1>
          <p className="text-mist-300">لأسئلة الخدمة أو الدفع أو استعادة رابط طلبك.</p>
          {s.contact.supportEmail && <p className="text-mist-200">البريد: <span className="ltr select-all text-gold-300">{s.contact.supportEmail}</span></p>}
        </div>
        <div className="glass p-6 sm:p-8">
          <ContactForm />
        </div>
      </div>
    </div>
  );
}
