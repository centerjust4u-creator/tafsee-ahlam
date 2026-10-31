"use client";
import Link from "next/link";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main id="main" className="container-x grid min-h-[70dvh] place-items-center py-20">
      <div className="glass grid max-w-md gap-5 p-8 text-center">
        <h1 className="text-2xl font-extrabold">حدث خطأ غير متوقع</h1>
        <p className="text-mist-300">لم يكتمل طلبك. بياناتك لم تُفقد إن كانت قد أُرسلت. حاول مرة أخرى بعد لحظات.</p>
        <div className="flex flex-wrap justify-center gap-3">
          <button className="btn-gold" onClick={() => reset()}>إعادة المحاولة</button>
          <Link href="/" className="btn-ghost">الرئيسية</Link>
        </div>
      </div>
    </main>
  );
}
