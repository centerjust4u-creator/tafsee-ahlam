import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { PaymentBadge } from "@/components/Status";
import { AutoRefresh } from "@/components/AutoRefresh";

export const metadata: Metadata = { title: "نتيجة الدفع", robots: { index: false } };

/**
 * صفحة العودة من Paymob. نتجاهل تمامًا أي معاملات في العنوان،
 * ونعرض فقط الحالة المسجلة لدينا والتي لا تتغير إلا برد Paymob الموقّع.
 */
export default async function PayReturnPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const payment = /^[a-z0-9]{20,40}$/.test(id)
    ? await db.payment.findUnique({ where: { id }, select: { status: true, amountCents: true, currency: true } })
    : null;

  return (
    <div className="container-x py-20">
      <div className="glass mx-auto grid max-w-md gap-5 p-8 text-center">
        {!payment ? (
          <>
            <h1 className="text-2xl font-extrabold">لم نعثر على عملية الدفع</h1>
            <Link href="/track" className="btn-gold">متابعة طلبي</Link>
          </>
        ) : payment.status === "PAID" ? (
          <>
            <h1 className="text-2xl font-extrabold text-gold-200">تم تأكيد الدفع</h1>
            <p className="text-mist-300">وصلنا تأكيد مزوّد الدفع بمبلغ {formatMoney(payment.amountCents, payment.currency)}. بدأ إعداد تفسير رؤياك.</p>
            <Link href="/my" className="btn-gold">متابعة طلبي</Link>
          </>
        ) : payment.status === "FAILED" ? (
          <>
            <h1 className="text-2xl font-extrabold">لم تكتمل عملية الدفع</h1>
            <p className="text-mist-300">لم يُخصم أي مبلغ بحسب إفادة مزوّد الدفع. يمكنك المحاولة مرة أخرى من صفحة طلبك.</p>
            <Link href="/my" className="btn-gold">العودة لطلبي</Link>
          </>
        ) : (
          <>
            <h1 className="text-2xl font-extrabold">جارٍ التحقق من الدفع</h1>
            <p className="text-mist-300">ننتظر تأكيد مزوّد الدفع. تتحدث هذه الصفحة تلقائيًا، وقد يستغرق التأكيد دقيقة أو أكثر.</p>
            <div className="flex justify-center"><PaymentBadge status={payment.status} /></div>
            <AutoRefresh seconds={5} maxTimes={24} />
            <Link href="/my" className="btn-ghost">العودة لطلبي</Link>
          </>
        )}
      </div>
    </div>
  );
}
