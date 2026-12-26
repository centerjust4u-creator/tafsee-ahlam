"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/admin", label: "نظرة عامة", exact: true },
  { href: "/admin/requests", label: "الطلبات" },
  { href: "/admin/payments", label: "المدفوعات" },
  { href: "/admin/messages", label: "الرسائل" },
  { href: "/admin/services", label: "الخدمات والأسعار" },
  { href: "/admin/settings", label: "الإعدادات" },
  { href: "/admin/security", label: "الأمان" },
];

export function AdminNav({ unread }: { unread: number }) {
  const path = usePathname();
  return (
    <nav aria-label="لوحة الإدارة" className="flex gap-1 overflow-x-auto lg:flex-col">
      {ITEMS.map((it) => {
        const active = it.exact ? path === it.href : path.startsWith(it.href);
        return (
          <Link
            key={it.href}
            href={it.href}
            aria-current={active ? "page" : undefined}
            className={`flex items-center justify-between gap-3 whitespace-nowrap rounded-xl px-3.5 py-2.5 font-display text-sm font-semibold transition ${
              active ? "bg-gold-400/15 text-gold-200" : "text-mist-300 hover:bg-white/5 hover:text-mist-100"
            }`}
          >
            {it.label}
            {it.href === "/admin/messages" && unread > 0 && (
              <span className="rounded-full bg-gold-400 px-2 text-xs text-night-900 tabular">{unread}</span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
