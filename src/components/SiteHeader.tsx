"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { LogoMark } from "./Crescent";

const LINKS = [
  { href: "/#how", label: "كيف تعمل الخدمة" },
  { href: "/#services", label: "الخدمات" },
  { href: "/#privacy", label: "الخصوصية" },
  { href: "/#faq", label: "الأسئلة الشائعة" },
  { href: "/blog", label: "مقالات" },
  { href: "/track", label: "متابعة طلب" },
];

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const reduce = useReducedMotion();

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <header
      className="sticky z-40 border-b border-white/5 bg-night-950/70 backdrop-blur-xl"
      style={{ top: "env(safe-area-inset-top, 0px)" }}
    >
      <div className="container-x flex h-16 items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2.5 font-display text-lg font-bold text-mist-100">
          <LogoMark />
          <span>تفسير الأحلام والرؤى</span>
        </Link>

        <nav aria-label="القائمة الرئيسية" className="hidden items-center gap-1 lg:flex">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="rounded-full px-3.5 py-2.5 font-display text-[15px] text-mist-200 transition hover:bg-white/5 hover:text-mist-100"
            >
              {l.label}
            </Link>
          ))}
          <Link href="/submit" className="btn-gold btn-sm mr-2">
            أرسل رؤياك
          </Link>
        </nav>

        <button
          type="button"
          className="btn-ghost h-11 w-11 px-0 lg:hidden"
          aria-expanded={open}
          aria-controls="mobile-menu"
          onClick={() => setOpen((v) => !v)}
        >
          <span className="sr-only">{open ? "إغلاق القائمة" : "فتح القائمة"}</span>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h10" />}
          </svg>
        </button>
      </div>

      <AnimatePresence>
        {open && (
          <motion.nav
            id="mobile-menu"
            aria-label="القائمة"
            initial={reduce ? false : { opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="border-t border-white/5 bg-night-950/95 lg:hidden"
          >
            <div className="container-x flex flex-col gap-1 py-4">
              {LINKS.map((l) => (
                <Link key={l.href} href={l.href} className="rounded-xl px-3 py-3.5 font-display text-[17px] text-mist-100 hover:bg-white/5">
                  {l.label}
                </Link>
              ))}
              <Link href="/submit" className="btn-gold mt-2">
                أرسل رؤياك الآن
              </Link>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
