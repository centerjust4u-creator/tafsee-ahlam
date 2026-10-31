import type { Metadata } from "next";
import Link from "next/link";
import { LoginLinkForm } from "@/components/LoginLinkForm";
import { getVisitorSession } from "@/server/auth/visitor";

export const metadata: Metadata = { title: "متابعة طلب", robots: { index: false } };

export default async function TrackPage({
  searchParams,
}: {
  searchParams: Promise<{ invalid?: string; expired?: string; limited?: string }>;
}) {
  const sp = await searchParams;
  const session = await getVisitorSession();
  const hasAccess = Boolean(session && (session.verifiedEmail || session.grantedRequestIds.length));

  return (
    <div className="container-x py-14">
      <div className="mx-auto grid max-w-2xl gap-6">
        <div className="grid gap-3 text-center">
          <p className="eyebrow">متابعة آمنة</p>
          <h1 className="text-3xl font-extrabold sm:text-4xl">متابعة طلبك</h1>
          <p className="text-mist-300">
            لحماية خصوصيتك، لا يكفي الرقم المرجعي وحده لفتح الطلب. استخدم رابطك الخاص الذي ظهر بعد الإرسال، أو ادخل ببريدك.
          </p>
        </div>

        {sp.invalid && (
          <p className="alert-error" role="alert">رابط الوصول غير صالح أو انتهت مدته. اطلب رابط دخول جديدًا بالبريد، أو تواصل معنا.</p>
        )}
        {sp.expired && (
          <p className="alert-error" role="alert">انتهت صلاحية رابط الدخول أو استُخدم من قبل. اطلب رابطًا جديدًا.</p>
        )}
        {sp.limited && <p className="alert-error" role="alert">محاولات كثيرة خلال وقت قصير. حاول بعد قليل.</p>}

        {hasAccess && (
          <div className="glass-strong flex flex-wrap items-center justify-between gap-4 p-5">
            <p className="text-mist-200">لديك طلبات مفتوحة في هذا المتصفح.</p>
            <Link href="/my" className="btn-gold btn-sm">عرض طلباتي</Link>
          </div>
        )}

        <section className="glass grid gap-4 p-6 sm:p-8" aria-labelledby="by-email">
          <h2 id="by-email" className="text-xl font-bold">الدخول بالبريد الإلكتروني</h2>
          <p className="text-[15px] text-mist-300">سنرسل لك رابط دخول لمرة واحدة يعرض كل طلباتك المرسلة بهذا البريد وسجل تفسيراتك.</p>
          <LoginLinkForm />
        </section>

        <section className="glass grid gap-3 p-6 sm:p-8" aria-labelledby="by-whatsapp">
          <h2 id="by-whatsapp" className="text-xl font-bold">أرسلت رؤياك برقم واتساب فقط؟</h2>
          <p className="text-[15px] text-mist-300">
            افتح الرابط الخاص الذي ظهر لك بعد الإرسال. إن فقدته، <Link href="/contact" className="text-gold-300 underline underline-offset-4">راسلنا</Link> مع الرقم المرجعي، وبعد التحقق من رقمك سنرسل لك رابطًا جديدًا على واتساب.
          </p>
        </section>
      </div>
    </div>
  );
}
