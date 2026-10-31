import Link from "next/link";
import { db } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { formatDateTime } from "@/lib/dates";
import { paymobConfigured } from "@/lib/env";
import { PAYMENT_STATUS_LABEL } from "@/lib/status";
import { RequestBadge } from "@/components/Status";
import { getSettings } from "@/server/settings";

export const metadata = { title: "نظرة عامة" };

export default async function AdminOverview() {
  const [total, byStatus, paidRequests, payGroups, paidSum, recent, settings, unhandled] = await Promise.all([
    db.dreamRequest.count(),
    db.dreamRequest.groupBy({ by: ["status"], _count: true }),
    db.dreamRequest.count({ where: { payments: { some: { status: "PAID" } } } }),
    db.payment.groupBy({ by: ["status"], _count: true }),
    db.payment.aggregate({ where: { status: "PAID" }, _sum: { amountCents: true } }),
    db.dreamRequest.findMany({ orderBy: { createdAt: "desc" }, take: 8, include: { service: { select: { name: true } } } }),
    getSettings(),
    db.contactMessage.count({ where: { handled: false } }),
  ]);
  const c = (s: string) => byStatus.find((b) => b.status === s)?._count ?? 0;
  const pc = (s: string) => payGroups.find((b) => b.status === s)?._count ?? 0;

  const stats = [
    { label: "إجمالي الرؤى", value: total, href: "/admin/requests" },
    { label: "طلبات جديدة", value: c("RECEIVED"), href: "/admin/requests?status=RECEIVED", tone: "text-violet-300" },
    { label: "تفسيرات قيد الإنجاز", value: c("IN_REVIEW") + c("AWAITING_PAYMENT") + c("PREPARING"), href: "/admin/requests?status=open", tone: "text-warn" },
    { label: "تفسيرات مكتملة", value: c("SENT") + c("COMPLETED"), href: "/admin/requests?status=done", tone: "text-ok" },
    { label: "طلبات مدفوعة", value: paidRequests, href: "/admin/payments?status=PAID", tone: "text-gold-300" },
  ];

  const setupWarnings = [
    !settings.notifications.adminEmail && "لم يُضبط بريد المشرف لاستقبال الإشعارات (الإعدادات ← الإشعارات).",
    !process.env.SMTP_HOST && "البريد (SMTP) غير مُعد، فلن تُرسل أي رسائل للزوار أو للمشرف.",
    !paymobConfigured() && "Paymob غير مُعد. يمكنك استخدام روابط دفع خارجية مع التأكيد اليدوي حتى يتم الإعداد.",
  ].filter(Boolean) as string[];

  return (
    <div className="grid gap-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-2xl font-extrabold sm:text-3xl">نظرة عامة</h1>
        {unhandled > 0 && <Link href="/admin/messages" className="badge border-gold-400/40 bg-gold-400/10 text-gold-300">{unhandled} رسالة بانتظار الرد</Link>}
      </div>

      {setupWarnings.length > 0 && (
        <ul className="grid gap-2 rounded-2xl border border-warn/30 bg-warn/5 p-4 text-sm text-warn">
          {setupWarnings.map((w) => <li key={w}>• {w}</li>)}
        </ul>
      )}

      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
        {stats.map((s) => (
          <Link key={s.label} href={s.href} className="glass grid gap-1 p-5 transition hover:border-gold-400/40">
            <span className="text-sm text-mist-400">{s.label}</span>
            <span className={`font-display text-3xl font-extrabold tabular ${s.tone ?? "text-mist-100"}`}>{s.value.toLocaleString("ar-EG")}</span>
          </Link>
        ))}
      </div>

      <section className="glass grid gap-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold">حالة المدفوعات</h2>
          <span className="text-sm text-mist-300">إجمالي المحصّل المؤكد: <strong className="text-gold-200 tabular">{formatMoney(paidSum._sum.amountCents ?? 0)}</strong></span>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {(["PENDING", "PAID", "FAILED", "CANCELLED"] as const).map((s) => (
            <Link key={s} href={`/admin/payments?status=${s}`} className="rounded-xl border border-white/10 bg-night-900/60 p-4 hover:border-gold-400/40">
              <span className="block text-sm text-mist-400">{PAYMENT_STATUS_LABEL[s]}</span>
              <span className="font-display text-2xl font-bold tabular">{pc(s).toLocaleString("ar-EG")}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="grid gap-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">أحدث الطلبات</h2>
          <Link href="/admin/requests" className="text-sm text-gold-300">عرض الكل</Link>
        </div>
        {recent.length === 0 ? (
          <p className="glass p-6 text-mist-300">لم تصل أي رؤى بعد. عند إرسال أول رؤيا ستظهر هنا.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>المرجع</th><th>العنوان</th><th>الخدمة</th><th>الحالة</th><th>التاريخ</th></tr></thead>
              <tbody>
                {recent.map((r) => (
                  <tr key={r.id}>
                    <td><Link className="ltr font-semibold text-gold-300" href={`/admin/requests/${r.id}`}>{r.reference}</Link></td>
                    <td className="max-w-[280px] truncate">{r.title}</td>
                    <td>{r.service.name}</td>
                    <td><RequestBadge status={r.status} /></td>
                    <td className="whitespace-nowrap text-mist-400">{formatDateTime(r.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
