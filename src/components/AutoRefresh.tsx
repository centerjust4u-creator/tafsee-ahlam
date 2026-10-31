"use client";
import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

/** يعيد جلب بيانات الصفحة من الخادم كل عدة ثوانٍ لعدد محدود من المرات. */
export function AutoRefresh({ seconds, maxTimes }: { seconds: number; maxTimes: number }) {
  const router = useRouter();
  const count = useRef(0);
  useEffect(() => {
    const t = setInterval(() => {
      if (++count.current > maxTimes) return clearInterval(t);
      router.refresh();
    }, seconds * 1000);
    return () => clearInterval(t);
  }, [router, seconds, maxTimes]);
  return <p className="text-xs text-mist-400" aria-live="polite">يتم التحديث تلقائيًا…</p>;
}
