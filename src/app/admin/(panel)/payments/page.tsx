import Link from "next/link";
import type { PaymentStatus, Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { formatDateTime } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { PAYMENT_STATUS_LABEL } from "@/lib/status";
import { PaymentBadge } from "@/components/Status";

export const metadata = { title: "المدفوعات" };
const STATUSES: PaymentStatus[] = ["PENDING", "PAID", "FAILED", "CANCELLED"];

export default async function AdminPayments({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status } = await searchParams;
  const where: Prisma.PaymentWhereInput = STATUSES.includes(status as PaymentStatus) ? { status: status as PaymentStatus } : {};
  const [items, sums] = await Promise.all([
    db.payment.findMany({ where, orderBy: { createdAt: "desc" }, take: 100, include: { request: { select: { id: true, reference: true, name: true } } } }),
    db.payment.groupBy({ by: ["status"], _count: true, _sum: { amountCents: true } }),
  ]);

  return (
    <div className="grid gap-6">
      <h1 className="text-2xl font-extrabold sm:text-3xl">المدفوعات</h1>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {STATUSES.map((s) => {
          const g = sums.find((x) => x.status === s);
          return (
            <Link key={s} href={status === s ? "/admin/payments" : `/admin/payments?status=${s}`} className={`glass grid gap-1 p-4 ${status === s ? "border-gold-400/50" : ""}`}>
              <span className="text-sm text-mist-400">{PAYMENT_STATUS_LABEL[s]}</span>
              <span className="font-display text-2xl font-bold tabular">{(g?._count ?? 0).toLocaleString("ar-EG")}</span>
              <span className="text-xs text-mist-400 tabular">{formatMoney(g?._sum.amountCents ?? 0)}</span>
            </Link>
          );
        })}
      </div>
      <p className="text-sm text-mist-400">
        مدفوعات Paymob تتحول إلى «مدفوع» فقط بعد وصول رد Paymob الموقّع. الروابط الخارجية تُؤكَّد يدويًا من صفحة الطلب بعد التحقق من وصول المبلغ.
      </p>
      {items.length === 0 ? (
        <p className="glass p-6 text-mist-300">لا توجد مدفوعات{status ? " بهذه الحالة" : ""}.</p>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>الطلب</th><th>الاسم</th><th>الخدمة</th><th>المبلغ</th><th>الطريقة</th><th>الحالة</th><th>التاريخ</th></tr></thead>
            <tbody>
              {items.map((p) => (
                <tr key={p.id}>
                  <td><Link className="ltr font-semibold text-gold-300" href={`/admin/requests/${p.request.id}`}>{p.request.reference}</Link></td>
                  <td className="max-w-[140px] truncate">{p.request.name}</td>
                  <td>{p.serviceName}</td>
                  <td className="tabular">{formatMoney(p.amountCents, p.currency)}</td>
                  <td>{p.provider === "PAYMOB" ? "Paymob" : p.provider === "MANUAL" ? "تحويل يدوي" : "رابط خارجي"}</td>
                  <td><PaymentBadge status={p.status} /></td>
                  <td className="whitespace-nowrap text-mist-400">{formatDateTime(p.paidAt ?? p.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
