import Link from "next/link";
import { Crescent } from "@/components/Crescent";

export default function NotFound() {
  return (
    <main id="main" className="container-x grid min-h-[70dvh] place-items-center py-20">
      <div className="grid max-w-md gap-5 text-center">
        <Crescent className="mx-auto h-28 w-28" size={112} />
        <h1 className="text-3xl font-extrabold">الصفحة غير موجودة</h1>
        <p className="text-mist-300">قد يكون الرابط غير صحيح، أو لا تملك صلاحية الوصول إليه من هذا المتصفح.</p>
        <div className="flex flex-wrap justify-center gap-3">
          <Link href="/" className="btn-gold">الصفحة الرئيسية</Link>
          <Link href="/track" className="btn-ghost">متابعة طلب</Link>
        </div>
      </div>
    </main>
  );
}
