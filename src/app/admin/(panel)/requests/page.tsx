import Link from "next/link";
import type { Prisma, RequestStatus } from "@prisma/client";
import { db } from "@/lib/db";
import { formatDateTime } from "@/lib/dates";
import { REQUEST_STATUS_LABEL, REQUEST_STATUS_ORDER } from "@/lib/status";
import { PaymentBadge, RequestBadge } from "@/components/Status";

export const metadata = { title: "الطلبات" };
const PAGE = 20;

export default async function AdminRequests({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; service?: string; pay?: string; page?: string; deleted?: string }>;
}) {
  const sp = await searchParams;
  const q = (sp.q ?? "").trim().slice(0, 100);
  const page = Math.max(1, Number(sp.page) || 1);

  const where: Prisma.DreamRequestWhereInput = {};
  if (q) {
    where.OR = [
      { reference: { contains: q, mode: "insensitive" } },
      { name: { contains: q, mode: "insensitive" } },
      { email: { contains: q, mode: "insensitive" } },
      { whatsapp: { contains: q.replace(/\s/g, "") } },
      { title: { contains: q, mode: "insensitive" } },
    ];
  }
  if (sp.status === "open") where.status = { in: ["IN_REVIEW", "AWAITING_PAYMENT", "PREPARING"] };
  else if (sp.status === "done") where.status = { in: ["SENT", "COMPLETED"] };
  else if (sp.status && (REQUEST_STATUS_ORDER as string[]).includes(sp.status)) where.status = sp.status as RequestStatus;
  if (sp.service) where.service = { slug: sp.service };
  if (sp.pay === "PAID" || sp.pay === "PENDING" || sp.pay === "FAILED") where.payments = { some: { status: sp.pay } };
  if (sp.pay === "none") where.payments = { none: {} };

  const [items, count, services] = await Promise.all([
    db.dreamRequest.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE,
      take: PAGE,
      include: {
        service: { select: { name: true } },
        payments: { orderBy: { createdAt: "desc" }, take: 1, select: { status: true } },
      },
    }),
    db.dreamRequest.count({ where }),
    db.service.findMany({ orderBy: { sortOrder: "asc" }, select: { slug: true, name: true } }),
  ]);
  const pages = Math.max(1, Math.ceil(count / PAGE));
  const qs = (p: number) => {
    const u = new URLSearchParams();
    if (q) u.set("q", q);
    if (sp.status) u.set("status", sp.status);
    if (sp.service) u.set("service", sp.service);
    if (sp.pay) u.set("pay", sp.pay);
    u.set("page", String(p));
    return `?${u.toString()}`;
  };

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-2xl font-extrabold sm:text-3xl">الطلبات</h1>
        <span className="text-sm text-mist-400 tabular">{count.toLocaleString("ar-EG")} طلب</span>
      </div>
      {sp.deleted && <p className="alert-ok">حُذف الطلب نهائيًا.</p>}

      <form className="glass grid gap-3 p-4 md:grid-cols-[2fr_1fr_1fr_1fr_auto]" role="search">
        <input name="q" defaultValue={q} placeholder="بحث بالمرجع أو الاسم أو البريد أو الرقم أو العنوان" className="input" aria-label="بحث" />
        <select name="status" defaultValue={sp.status ?? ""} className="input" aria-label="الحالة">
          <option value="">كل الحالات</option>
          <option value="open">قيد الإنجاز</option>
          <option value="done">مكتملة</option>
          {REQUEST_STATUS_ORDER.map((s) => <option key={s} value={s}>{REQUEST_STATUS_LABEL[s]}</option>)}
        </select>
        <select name="service" defaultValue={sp.service ?? ""} className="input" aria-label="الخدمة">
          <option value="">كل الخدمات</option>
          {services.map((s) => <option key={s.slug} value={s.slug}>{s.name}</option>)}
        </select>
        <select name="pay" defaultValue={sp.pay ?? ""} className="input" aria-label="الدفع">
          <option value="">كل حالات الدفع</option>
          <option value="PAID">مدفوع</option>
          <option value="PENDING">بانتظار الدفع</option>
          <option value="FAILED">فشل</option>
          <option value="none">بدون دفع</option>
        </select>
        <button className="btn-gold btn-sm" type="submit">تصفية</button>
      </form>

      {items.length === 0 ? (
        <p className="glass p-6 text-mist-300">لا توجد طلبات مطابقة.</p>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>المرجع</th><th>الاسم</th><th>العنوان</th><th>الخدمة</th><th>الحالة</th><th>الدفع</th><th>التاريخ</th></tr></thead>
            <tbody>
              {items.map((r) => (
                <tr key={r.id}>
                  <td><Link className="ltr font-semibold text-gold-300" href={`/admin/requests/${r.id}`}>{r.reference}</Link></td>
                  <td className="max-w-[140px] truncate">{r.name}</td>
                  <td className="max-w-[240px] truncate">{r.title}</td>
                  <td className="whitespace-nowrap">{r.service.name}</td>
                  <td><RequestBadge status={r.status} /></td>
                  <td>{r.payments[0] ? <PaymentBadge status={r.payments[0].status} /> : <span className="text-mist-400">—</span>}</td>
                  <td className="whitespace-nowrap text-mist-400">{formatDateTime(r.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {pages > 1 && (
        <nav className="flex items-center justify-center gap-3" aria-label="الصفحات">
          {page > 1 && <Link className="btn-ghost btn-sm" href={qs(page - 1)}>السابق</Link>}
          <span className="text-sm text-mist-400 tabular">{page.toLocaleString("ar-EG")} / {pages.toLocaleString("ar-EG")}</span>
          {page < pages && <Link className="btn-ghost btn-sm" href={qs(page + 1)}>التالي</Link>}
        </nav>
      )}
    </div>
  );
}
