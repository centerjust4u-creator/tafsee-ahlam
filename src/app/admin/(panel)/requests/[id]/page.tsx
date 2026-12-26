import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { formatDateTime } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { paymobConfigured } from "@/lib/env";
import { REQUEST_STATUS_LABEL, REQUEST_STATUS_ORDER } from "@/lib/status";
import { requireAdmin } from "@/server/auth/admin";
import {
  cancelPaymentAction,
  revokeAccessLinks,
  saveAdminNote,
  updateRequestStatus,
} from "@/server/actions/admin";
import { PaymentBadge, RequestBadge, StatusTimeline } from "@/components/Status";
import { SubmitButton } from "@/components/SubmitButton";
import { InterpretationEditor } from "@/components/admin/InterpretationEditor";
import { PaymentCreator } from "@/components/admin/PaymentCreator";
import { MarkPaidForm } from "@/components/admin/MarkPaidForm";
import { AccessLinkForm, DeleteRequestForm } from "@/components/admin/DangerZone";

export const metadata = { title: "تفاصيل الطلب" };

export default async function AdminRequestDetail({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  if (!/^[a-z0-9]{10,40}$/.test(id)) notFound();

  const r = await db.dreamRequest.findUnique({
    where: { id },
    include: {
      service: true,
      payments: { orderBy: { createdAt: "desc" } },
      events: { orderBy: { createdAt: "asc" } },
      accessTokens: { where: { revokedAt: null, expiresAt: { gt: new Date() } }, select: { id: true, expiresAt: true } },
    },
  });
  if (!r) notFound();

  const delivered = Boolean(r.interpretationAt);
  const defaultAmount = r.service.priceCents > 0 ? String(r.service.priceCents / 100) : "";

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="grid min-w-0 gap-1">
          <Link href="/admin/requests" className="text-sm text-mist-400 hover:text-gold-300">→ الطلبات</Link>
          <h1 className="text-2xl font-extrabold">{r.title}</h1>
          <p className="text-sm text-mist-400">
            <span className="ltr select-all">{r.reference}</span> · {r.service.name} ({formatMoney(r.service.priceCents, r.service.currency)}) · {formatDateTime(r.createdAt)}
          </p>
        </div>
        <RequestBadge status={r.status} />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        {/* ===== العمود الرئيسي ===== */}
        <div className="grid min-w-0 content-start gap-6">
          <section className="glass grid gap-4 p-5 sm:p-6" aria-labelledby="dream">
            <h2 id="dream" className="text-lg font-bold">الرؤيا</h2>
            <div className="whitespace-pre-wrap leading-[2] text-mist-100">{r.description}</div>
            {r.context && (
              <div className="border-t border-white/10 pt-4">
                <p className="mb-1 text-sm font-semibold text-mist-300">السياق الإضافي</p>
                <p className="whitespace-pre-wrap text-mist-200">{r.context}</p>
              </div>
            )}
          </section>

          <section className="glass-strong grid gap-4 p-5 sm:p-6" aria-labelledby="interp">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 id="interp" className="text-lg font-bold">التفسير</h2>
              {delivered ? (
                <span className="badge border-ok/40 bg-ok/10 text-ok">سُلّم {formatDateTime(r.interpretationAt!)}</span>
              ) : r.interpretation ? (
                <span className="badge border-mist-400/40 bg-mist-400/10 text-mist-300">مسودة</span>
              ) : null}
            </div>
            <InterpretationEditor requestId={r.id} initial={r.interpretation ?? ""} delivered={delivered} whatsapp={r.whatsapp} reference={r.reference} />
          </section>

          <section className="glass grid gap-4 p-5 sm:p-6" aria-labelledby="pay">
            <h2 id="pay" className="text-lg font-bold">الدفع</h2>
            {r.payments.length > 0 && (
              <ul className="grid gap-3">
                {r.payments.map((p) => (
                  <li key={p.id} className="grid gap-3 rounded-xl border border-white/10 bg-night-900/60 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-display font-bold tabular">{formatMoney(p.amountCents, p.currency)}</span>
                      <PaymentBadge status={p.status} />
                    </div>
                    <p className="text-xs text-mist-400">
                      {p.provider === "PAYMOB" ? "Paymob" : p.provider === "MANUAL" ? "تحويل يدوي" : "رابط خارجي"} · أُنشئ {formatDateTime(p.createdAt)} · ينتهي {formatDateTime(p.expiresAt)}
                      {p.paidAt && <> · دُفع {formatDateTime(p.paidAt)} ({p.verifiedBy === "paymob-webhook" ? "تأكيد Paymob" : "تأكيد يدوي"})</>}
                    </p>
                    {p.externalUrl && <p className="ltr truncate text-xs text-mist-400">{p.externalUrl}</p>}
                    {p.receiptUrl && (
  <a
    href={`/api/admin/payment-receipt/${p.id}`}
    target="_blank"
    rel="noopener noreferrer"
    className="btn-ghost btn-sm text-center"
  >
    عرض إيصال التحويل
  </a>
)}
                    {p.provider === "MANUAL" && p.receiptUploadedAt && (
  <div className="rounded-xl border border-green-500/30 bg-green-500/10 p-3">
    <p className="font-semibold text-green-400">
      ✓ العميل رفع إيصال التحويل
    </p>
    <p className="mt-1 text-xs text-mist-300">
      تاريخ الرفع: {formatDateTime(p.receiptUploadedAt)}
    </p>
    {p.status === "PENDING" && (
      <p className="mt-2 text-sm text-mist-300">
        في انتظار مراجعة الإيصال والتأكد من وصول المبلغ.
      </p>
    )}
  </div>
)}
                    {p.status === "PENDING" && (
                      <div className="grid gap-3 border-t border-white/10 pt-3">
                      {(p.provider === "EXTERNAL" || (p.provider === "MANUAL" && Boolean(p.receiptUploadedAt))) && (
  <MarkPaidForm paymentId={p.id} />
)}
                           <form action={cancelPaymentAction}>
                          <input type="hidden" name="paymentId" value={p.id} />
                          <SubmitButton className="btn-danger btn-sm" pendingText="جارٍ الإلغاء…">إلغاء رابط الدفع</SubmitButton>
                        </form>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
            <div className="border-t border-white/10 pt-4">
              <h3 className="mb-3 font-display font-semibold">إنشاء رابط دفع جديد</h3>
              <PaymentCreator requestId={r.id} defaultAmount={defaultAmount} paymobReady={paymobConfigured()} whatsapp={r.whatsapp} reference={r.reference} />
            </div>
          </section>
        </div>

        {/* ===== الشريط الجانبي ===== */}
        <aside className="grid content-start gap-6">
          <section className="glass grid gap-3 p-5" aria-labelledby="contact">
            <h2 id="contact" className="text-lg font-bold">بيانات التواصل (خاصة)</h2>
            <dl className="grid gap-2 text-sm">
              <div className="flex justify-between gap-3"><dt className="text-mist-400">الاسم</dt><dd>{r.name}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-mist-400">الوسيلة المفضلة</dt><dd>{r.contactMethod === "EMAIL" ? "البريد" : "واتساب"}</dd></div>
              {r.email && <div className="flex justify-between gap-3"><dt className="text-mist-400">البريد</dt><dd className="ltr select-all truncate">{r.email}</dd></div>}
              {r.whatsapp && (
                <div className="flex justify-between gap-3">
                  <dt className="text-mist-400">واتساب</dt>
                  <dd><a className="ltr text-gold-300 underline underline-offset-4" href={`https://wa.me/${
  (() => {
    const phone = r.whatsapp.replace(/\D/g, "");
    return phone.startsWith("0") ? `2${phone}` : phone;
  })()
}?text=${encodeURIComponent(
  `السلام عليكم ${r.name}،

مع حضرتك إدارة موقع تفسير الأحلام والرؤى، بخصوص طلب الرؤيا رقم: ${r.reference}`
)}`} target="_blank" rel="noopener noreferrer">{r.whatsapp}</a></dd>
                </div>
              )}
            </dl>
            {r.whatsapp && (
              <div className="grid gap-2 border-t border-white/10 pt-3">
                <p className="hint">لإرسال رابط المتابعة الخاص بالزائر، جهّز الرسالة ثم اضغط «إرسال عبر واتساب».</p>
                <AccessLinkForm
                  requestId={r.id}
                  whatsapp={r.whatsapp}
                  reference={r.reference}
                  label="تجهيز رسالة واتساب بالرابط الخاص"
                  intro={`السلام عليكم ${r.name}،\n\nمع حضرتك إدارة موقع تفسير الأحلام والرؤى، بخصوص طلب الرؤيا رقم: ${r.reference}\n\nيمكنك متابعة طلبك من رابطك الخاص:`}
                />
              </div>
            )}
          </section>

          <section className="glass grid gap-3 p-5" aria-labelledby="status">
            <h2 id="status" className="text-lg font-bold">الحالة</h2>
            <form key={r.status} action={updateRequestStatus} className="flex gap-2">
              <input type="hidden" name="id" value={r.id} />
              <select name="status" defaultValue={r.status} className="input" aria-label="الحالة">
                {REQUEST_STATUS_ORDER.map((s) => <option key={s} value={s}>{REQUEST_STATUS_LABEL[s]}</option>)}
              </select>
              <SubmitButton className="btn-gold btn-sm" pendingText="…">حفظ</SubmitButton>
            </form>
            <div className="pt-2"><StatusTimeline status={r.status} events={r.events} /></div>
          </section>

          <section className="glass grid gap-3 p-5" aria-labelledby="note">
            <h2 id="note" className="text-lg font-bold">ملاحظة داخلية</h2>
            <form action={saveAdminNote} className="grid gap-2">
              <input type="hidden" name="id" value={r.id} />
              <textarea name="note" rows={3} className="input" defaultValue={r.adminNote ?? ""} placeholder="لا يراها الزائر" aria-label="ملاحظة داخلية" maxLength={4000} />
              <SubmitButton className="btn-ghost btn-sm" pendingText="…">حفظ الملاحظة</SubmitButton>
            </form>
          </section>

          <section className="glass grid gap-3 p-5" aria-labelledby="access">
            <h2 id="access" className="text-lg font-bold">روابط الوصول</h2>
            <p className="text-sm text-mist-300">
              روابط فعّالة: <span className="tabular">{r.accessTokens.length.toLocaleString("ar-EG")}</span>. أنشئ رابطًا جديدًا إذا فقد الزائر رابطه (بعد التحقق من هويته).
            </p>
            <AccessLinkForm requestId={r.id} whatsapp={r.whatsapp} reference={r.reference} />
            {r.accessTokens.length > 0 && (
              <form action={revokeAccessLinks}>
                <input type="hidden" name="id" value={r.id} />
                <SubmitButton className="btn-danger btn-sm" pendingText="…">إبطال كل الروابط</SubmitButton>
              </form>
            )}
          </section>

          <section className="grid gap-3 rounded-2xl border border-bad/30 bg-bad/5 p-5" aria-labelledby="danger">
            <h2 id="danger" className="text-lg font-bold text-bad">حذف البيانات</h2>
            <DeleteRequestForm requestId={r.id} reference={r.reference} />
          </section>
        </aside>
      </div>
    </div>
  );
}
