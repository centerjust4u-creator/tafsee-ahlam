import Link from "next/link";
import type { Payment } from "@prisma/client";
import { formatMoney } from "@/lib/money";
import { formatDateTime } from "@/lib/dates";
import { paymobConfigured } from "@/lib/env";
import { startPaymobCheckout } from "@/server/actions/payments";
import { ReceiptUploadForm } from "./ReceiptUploadForm";
import { PaymentBadge } from "./Status";
import { SubmitButton } from "./SubmitButton";
import { Crescent } from "./Crescent";

const ERRORS: Record<string, string> = {
  provider: "تعذّر فتح صفحة الدفع لدى مزوّد الدفع الآن. حاول مرة أخرى بعد قليل.",
  unavailable: "الدفع الإلكتروني غير متاح حاليًا لهذا الطلب. تواصل معنا.",
  limited: "محاولات كثيرة خلال وقت قصير. انتظر قليلًا ثم حاول مجددًا.",
};

/**
 * صفحة الدفع: الخدمة، المبلغ، العملة، الرقم المرجعي، والحالة.
 * auth: إما رمز الرابط الخاص أو معرّف الدفعة (يُتحقق من الجلسة في الإجراء).
 */
export function PaymentPanel({
  payment,
  reference,
  auth,
  back,
  error,
  manualPaymentNumber,
}: {
  payment: Payment;
  reference: string;
  auth: { token: string } | { paymentId: string };
  back: string;
  error?: string;
  manualPaymentNumber: string;
}) {
  const expired = payment.expiresAt < new Date() && payment.status !== "PAID";

  if (payment.status === "PAID") {
    return (
      <div className="grid gap-6 text-center animate-rise">
        <Crescent className="mx-auto h-24 w-24" size={96} />
        <div className="grid gap-2">
          <h1 className="text-3xl font-extrabold text-gold-200">تم تأكيد الدفع</h1>
          <p className="text-mist-300">شكرًا لك. بدأ إعداد تفسير رؤياك، وسيصلك إشعار عند جاهزيته.</p>
        </div>
        <Summary payment={payment} reference={reference} />
        {payment.paidAt && <p className="text-sm text-mist-400">تاريخ التأكيد: {formatDateTime(payment.paidAt)}</p>}
        <div>
          <Link href={`/my/${reference}`} className="btn-gold">متابعة طلبي</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-6">
      <div className="grid gap-2 text-center">
        <p className="eyebrow">دفع آمن</p>
        <h1 className="text-3xl font-extrabold">إتمام الدفع</h1>
      </div>

      {error && ERRORS[error] && <p className="alert-error" role="alert">{ERRORS[error]}</p>}

      <Summary payment={payment} reference={reference} />

      {payment.status === "CANCELLED" ? (
        <p className="alert-error">أُلغي رابط الدفع هذا. إن كان لديك رابط أحدث فاستخدمه، أو تواصل معنا.</p>
      ) : payment.provider === "MANUAL" && payment.receiptUploadedAt ? (
        // قبل فحص الانتهاء: من رفع إيصاله في الموعد ينتظر المراجعة، ولا يُطلب منه التحويل مرة أخرى
        <div className="grid gap-4">
          <p className="alert-ok text-center" role="status">
            وصلنا إيصال التحويل، وجارٍ مراجعته بواسطة الإدارة. لا تحوّل المبلغ مرة أخرى.
          </p>
          <details className="glass p-5">
            <summary className="cursor-pointer text-mist-300">رفعت صورة خاطئة؟ استبدل الإيصال</summary>
            <div className="grid gap-3 pt-4">
              <p className="hint">الصورة الجديدة تحل محل السابقة.</p>
              <ReceiptUploadForm auth={auth} />
            </div>
          </details>
        </div>
      ) : expired ? (
        <p className="alert-error">انتهت صلاحية رابط الدفع. تواصل معنا لإرسال رابط جديد.</p>
      ) : payment.provider === "PAYMOB" ? (
        paymobConfigured() ? (
          <form action={startPaymobCheckout} className="grid gap-3">
            {"token" in auth ? <input type="hidden" name="token" value={auth.token} /> : <input type="hidden" name="paymentId" value={auth.paymentId} />}
            <input type="hidden" name="back" value={back} />
            {payment.status === "FAILED" && <p className="alert-error">لم تكتمل محاولة الدفع السابقة. يمكنك المحاولة مرة أخرى.</p>}
            <SubmitButton pendingText="جارٍ فتح صفحة الدفع…">
              {payment.status === "FAILED" ? "إعادة محاولة الدفع" : `ادفع ${formatMoney(payment.amountCents, payment.currency)}`}
            </SubmitButton>
            <p className="hint text-center">ستنتقل إلى صفحة Paymob الآمنة. لا يمر رقم بطاقتك بموقعنا.</p>
          </form>
        ) : (
          <p className="alert-error">الدفع الإلكتروني غير مُفعّل حاليًا. تواصل معنا لإتمام الدفع.</p>
        )
     ) : payment.provider === "MANUAL" && manualPaymentNumber ? (
  <div className="glass grid gap-4 p-5 text-center">
    <h2 className="text-xl font-bold text-gold-200">
      الدفع بفودافون كاش أو إنستاباي
    </h2>

    <p className="text-mist-300">
      حوّل المبلغ المطلوب إلى الرقم التالي:
    </p>

    <p dir="ltr" className="text-2xl font-bold text-gold-200">
      {manualPaymentNumber}
    </p>

    <p className="hint">
      بعد التحويل احتفظ بصورة الإيصال. لن يتم تأكيد الدفع
      إلا بعد مراجعة وصول المبلغ بواسطة الإدارة.
    </p>
    <ReceiptUploadForm auth={auth} />
  </div>
      ) : payment.externalUrl ? (
        <div className="grid gap-3">
          <a href={payment.externalUrl} target="_blank" rel="noopener noreferrer" className="btn-gold">
            الانتقال إلى رابط الدفع
          </a>
          <p className="hint text-center">
            يُفتح رابط الدفع لدى مزوّد الدفع في نافذة جديدة. بعد السداد نتحقق من وصول المبلغ ثم تتغير حالة الطلب إلى «مدفوع»، وقد يستغرق ذلك بعض الوقت.
          </p>
        </div>
      ) : (
        <div className="glass grid gap-4 p-5 text-center">
          <p className="text-mist-300">بيانات الدفع غير متاحة حاليًا. تواصل معنا لإتمام الدفع، واذكر الرقم المرجعي {reference}.</p>
          <Link href="/contact" className="btn-gold">تواصل معنا</Link>
        </div>
      )}
    </div>
  );
}

function Summary({ payment, reference }: { payment: Payment; reference: string }) {
  return (
    <dl className="glass grid gap-0 divide-y divide-white/10 p-0 text-[15px]">
      <Row label="الخدمة" value={payment.serviceName} />
      <Row label="المبلغ" value={<span className="font-display text-xl font-bold text-gold-200 tabular">{formatMoney(payment.amountCents, payment.currency)}</span>} />
      <Row label="العملة" value={payment.currency === "EGP" ? "جنيه مصري (EGP)" : payment.currency} />
      <Row label="الرقم المرجعي" value={<span className="ltr font-display font-semibold tracking-wider">{reference}</span>} />
      <Row label="حالة الدفع" value={<PaymentBadge status={payment.status} />} />
    </dl>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 px-5 py-3.5">
      <dt className="text-mist-400">{label}</dt>
      <dd className="min-w-0 text-left">{value}</dd>
    </div>
  );
}
