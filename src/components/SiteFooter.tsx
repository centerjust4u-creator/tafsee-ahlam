import Link from "next/link";
import { LogoMark } from "./Crescent";

export function SiteFooter({ supportEmail }: { supportEmail?: string }) {
  return (
    <footer className="relative mt-24 border-t border-white/5 bg-night-950/80">
      <div className="pattern-bg absolute inset-0 opacity-60" aria-hidden="true" />
      <div className="container-x relative grid gap-10 py-14 md:grid-cols-[1.4fr_1fr_1fr]">
        <div className="min-w-0 space-y-4">
          <div className="flex items-center gap-2.5 font-display text-xl font-bold">
            <LogoMark size={32} />
            تفسير الأحلام والرؤى
          </div>
          <p className="max-w-md text-[15px] text-mist-200">
            خدمة لاستقبال الرؤى والأحلام بخصوصية تامة وتقديم تفسير شخصي لها. التفسير اجتهاد يحتمل الصواب والخطأ،
            وليس تنبؤًا مؤكدًا ولا فتوى شرعية ولا استشارة طبية أو نفسية.
          </p>
          {supportEmail ? (
            <p className="text-[15px] text-mist-200">
              للتواصل: <span className="ltr select-all text-gold-300">{supportEmail}</span>
            </p>
          ) : null}
        </div>
        <nav aria-label="روابط الموقع" className="grid content-start gap-1 text-[15px]">
          <span className="font-display font-semibold text-mist-200">الخدمة</span>
          <Link className="py-1 text-mist-200 hover:text-gold-300" href="/submit">أرسل رؤياك</Link>
          <Link className="py-1 text-mist-200 hover:text-gold-300" href="/track">متابعة طلب</Link>
          <Link className="py-1 text-mist-200 hover:text-gold-300" href="/#services">الخدمات والأسعار</Link>
          <Link className="py-1 text-mist-200 hover:text-gold-300" href="/blog">مقالات عن النوم والأحلام</Link>
        </nav>
        <nav aria-label="روابط قانونية" className="grid content-start gap-1 text-[15px]">
          <span className="font-display font-semibold text-mist-200">الخصوصية والدعم</span>
          <Link className="py-1 text-mist-200 hover:text-gold-300" href="/privacy">سياسة الخصوصية</Link>
          <Link className="py-1 text-mist-200 hover:text-gold-300" href="/terms">شروط الاستخدام</Link>
          <Link className="py-1 text-mist-200 hover:text-gold-300" href="/data-deletion">طلب حذف البيانات</Link>
          <Link className="py-1 text-mist-200 hover:text-gold-300" href="/contact">تواصل معنا</Link>
        </nav>
      </div>
      <div className="container-x relative border-t border-white/5 py-5 text-sm text-mist-300">
        © {new Date().getFullYear().toLocaleString("ar-EG", { useGrouping: false })} تفسير الأحلام والرؤى. جميع الحقوق محفوظة.
      </div>
    </footer>
  );
}
