import Link from "next/link";
import { requireAdmin } from "@/server/auth/admin";
import { adminLogout } from "@/server/actions/admin";
import { AdminNav } from "@/components/admin/AdminNav";
import { LogoMark } from "@/components/Crescent";
import { db } from "@/lib/db";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  const unread = await db.contactMessage.count({ where: { handled: false } });
  return (
    <div className="min-h-[100dvh] lg:grid lg:grid-cols-[250px_1fr]">
      <aside className="border-b border-white/10 bg-night-950/80 lg:sticky lg:top-0 lg:h-[100dvh] lg:border-b-0 lg:border-l">
        <div className="flex h-full flex-col gap-4 p-4 lg:p-5" style={{ paddingTop: "max(1rem, env(safe-area-inset-top, 0px))" }}>
          <div className="flex items-center justify-between gap-3">
            <Link href="/admin" className="flex items-center gap-2 font-display font-bold">
              <LogoMark /> لوحة الإدارة
            </Link>
            <Link href="/" className="text-xs text-mist-400 hover:text-gold-300 lg:hidden" target="_blank">الموقع ↗</Link>
          </div>
          <AdminNav unread={unread} />
          <div className="mt-auto hidden gap-3 border-t border-white/10 pt-4 lg:grid">
            <p className="truncate text-sm text-mist-300">{admin.name}<span className="ltr block text-xs text-mist-400">{admin.email}</span></p>
            <Link href="/" className="text-sm text-mist-400 hover:text-gold-300" target="_blank">عرض الموقع ↗</Link>
            <form action={adminLogout}><button className="btn-ghost btn-sm w-full">تسجيل الخروج</button></form>
          </div>
        </div>
      </aside>
      <main id="main" className="min-w-0 px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
        {children}
        <form action={adminLogout} className="mt-10 lg:hidden"><button className="btn-ghost btn-sm">تسجيل الخروج</button></form>
      </main>
    </div>
  );
}
