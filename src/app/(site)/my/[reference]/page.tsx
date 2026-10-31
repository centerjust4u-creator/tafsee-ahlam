import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getMyRequest } from "@/server/visitor-data";
import { REQUEST_STATUS_HINT } from "@/lib/status";
import { formatDateTime } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { PaymentBadge, RequestBadge, StatusTimeline } from "@/components/Status";

export const metadata: Metadata = { title: "تفاصيل الطلب", robots: { index: false } };

export default async function MyRequestPage({ params }: { params: Promise<{ reference: string }> }) {
  const { reference } = await params;
  const r = await getMyRequest(reference);
  if (!r) notFound();

  const pending = r.payments.find((p) => p.status === "PENDING" || p.status === "FAILED");
  const paid = r.payments.find((p) => p.status === "PAID");
  const delivered = Boolean(r.interpretation && r.interpretationAt);

  return (
    <div className="container-x py-12">
      <div className="mx-auto grid max-w-5xl gap-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="grid min-w-0 gap-2">
            <Link href="/my" className="text-sm text-mist-400 hover:text-gold-300">→ كل طلباتي</Link>
            <h1 className="text-2xl font-extrabold sm:text-3xl">{r.title}</h1>
            <p className="text-sm text-mist-400">
              <span className="ltr">{r.reference}</span> · {r.service.name} · أُرسلت {formatDateTime(r.createdAt)}
            </p>
          </div>
          <RequestBadge status={r.status} />
        </div>

        <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
          <div className="grid min-w-0 content-start gap-6">
            <p className="glass-strong p-5 text-mist-200">{REQUEST_STATUS_HINT[r.status]}</p>

            {pending && r.status === "AWAITING_PAYMENT" && (
              <section className="glass grid gap-3 p-6" aria-labelledby="pay-h">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 id="pay-h" className="text-xl font-bold">الدفع مطلوب</h2>
                  <PaymentBadge status={pending.status} />
                </div>
                <p className="text-mist-300">
                  {pending.serviceName}: <strong className="text-gold-200 tabular">{formatMoney(pending.amountCents, pending.currency)}</strong>
                </p>
                <Link href={`/my/${r.reference}/pay`} className="btn-gold w-fit">الانتقال إلى الدفع</Link>
              </section>
            )}

            {delivered && (
              <section className="glass-strong relative overflow-hidden p-6 sm:p-8" aria-labelledby="int-h">
                <div className="pattern-bg absolute inset-0 opacity-40" aria-hidden="true" />
                <div className="relative grid gap-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 id="int-h" className="text-2xl font-extrabold text-gold-200">تفسير رؤياك</h2>
                    <span className="text-xs text-mist-400">{formatDateTime(r.interpretationAt!)}</span>
                  </div>
                  <div className="whitespace-pre-wrap text-[17px] leading-[2.1] text-mist-100">{r.interpretation}</div>
                  <p className="border-t border-white/10 pt-4 text-sm text-mist-400">
                    هذا التفسير اجتهاد يحتمل الصواب والخطأ، وليس تنبؤًا مؤكدًا ولا فتوى شرعية. والله أعلم.
                  </p>
                </div>
              </section>
            )}

            <section className="glass grid gap-4 p-6" aria-labelledby="dream-h">
              <h2 id="dream-h" className="text-lg font-bold">رؤياك كما أرسلتها</h2>
              <div className="whitespace-pre-wrap leading-[2] text-mist-200">{r.description}</div>
              {r.context && (
                <div className="border-t border-white/10 pt-4">
                  <p className="mb-1 text-sm font-semibold text-mist-300">السياق</p>
                  <p className="whitespace-pre-wrap text-mist-300">{r.context}</p>
                </div>
              )}
            </section>
          </div>

          <aside className="grid content-start gap-6">
            <section className="glass p-5" aria-labelledby="tl-h">
              <h2 id="tl-h" className="mb-4 text-lg font-bold">حالة الطلب</h2>
              <StatusTimeline status={r.status} events={r.events} />
            </section>
            {paid && (
              <section className="glass grid gap-2 p-5">
                <h2 className="text-lg font-bold">الدفع</h2>
                <p className="flex items-center justify-between gap-2 text-sm">
                  <span className="tabular">{formatMoney(paid.amountCents, paid.currency)}</span>
                  <PaymentBadge status="PAID" />
                </p>
              </section>
            )}
            <section className="glass grid gap-2 p-5 text-sm text-mist-300">
              <p>تريد حذف هذا الطلب نهائيًا؟</p>
              <Link href={`/data-deletion?ref=${r.reference}`} className="text-gold-300 underline underline-offset-4">اطلب حذف البيانات</Link>
            </section>
          </aside>
        </div>
      </div>
    </div>
  );
}
