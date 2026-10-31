import type { Metadata } from "next";
import Link from "next/link";
import { findPaymentByToken } from "@/server/payments/service";
import { PaymentPanel } from "@/components/PaymentPanel";
import { getSettings } from "@/server/settings";
export const metadata: Metadata = { title: "الدفع", robots: { index: false } };

export default async function PayPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ e?: string }>;
}) {
  const { token } = await params;
  const { e } = await searchParams;
  const payment = await findPaymentByToken(token);
  const settings = await getSettings();

  return (
    <div className="container-x py-14">
      <div className="mx-auto max-w-lg">
        {payment ? (
          <PaymentPanel payment={payment} reference={payment.request.reference} auth={{ token }} back={`/pay/${token}`} error={e} 
            manualPaymentNumber={settings.manualPayment.vodafoneCashNumber}
            />
        ) : (
          <div className="glass grid gap-4 p-8 text-center">
            <h1 className="text-2xl font-extrabold">رابط الدفع غير صالح</h1>
            <p className="text-mist-300">تأكد من نسخ الرابط كاملًا، أو تواصل معنا لإرسال رابط جديد.</p>
            <Link href="/contact" className="btn-gold">تواصل معنا</Link>
          </div>
        )}
      </div>
    </div>
  );
}
