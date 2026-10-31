import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { listMyRequests } from "@/server/visitor-data";
import { signOutVisitor } from "@/server/actions/public";
import { RequestBadge } from "@/components/Status";
import { formatDate } from "@/lib/dates";

export const metadata: Metadata = { title: "طلباتي", robots: { index: false } };

export default async function MyRequestsPage() {
  const { session, requests } = await listMyRequests();
  if (!session) redirect("/track");

  return (
    <div className="container-x py-14">
      <div className="mx-auto grid max-w-3xl gap-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="grid gap-2">
            <p className="eyebrow">مساحتك الخاصة</p>
            <h1 className="text-3xl font-extrabold">طلباتي وسجل التفسيرات</h1>
            {session.verifiedEmail && (
              <p className="text-sm text-mist-400">
                مسجّل الدخول بـ <span className="ltr">{session.verifiedEmail}</span>
              </p>
            )}
          </div>
          <form action={signOutVisitor}>
            <button className="btn-ghost btn-sm" type="submit">تسجيل الخروج من هذا المتصفح</button>
          </form>
        </div>

        {requests.length === 0 ? (
          <div className="glass grid gap-4 p-8 text-center">
            <p className="text-mist-300">لا توجد طلبات مرتبطة بهذا المتصفح بعد.</p>
            <div className="flex flex-wrap justify-center gap-3">
              <Link href="/submit" className="btn-gold">أرسل رؤياك</Link>
              <Link href="/track" className="btn-ghost">الدخول بالبريد</Link>
            </div>
          </div>
        ) : (
          <ul className="grid gap-4">
            {requests.map((r) => (
              <li key={r.id}>
                <Link href={`/my/${r.reference}`} className="glass flex flex-col gap-3 p-5 transition hover:border-gold-400/40 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="truncate font-display text-lg font-bold">{r.title}</p>
                    <p className="text-sm text-mist-400">
                      <span className="ltr">{r.reference}</span> · {r.service.name} · {formatDate(r.createdAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    {r.interpretationAt && <span className="badge border-gold-400/40 bg-gold-400/10 text-gold-300">التفسير متاح</span>}
                    <RequestBadge status={r.status} />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
