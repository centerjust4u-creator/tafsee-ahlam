import type { Metadata } from "next";
import { db } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { DreamForm } from "@/components/DreamForm";
import { Stars } from "@/components/Stars";

export const metadata: Metadata = {
  title: "أرسل رؤياك",
  description: "أرسل رؤياك أو حلمك في خصوصية تامة واطلب تفسيرًا شخصيًا.",
};

export default async function SubmitPage({ searchParams }: { searchParams: Promise<{ service?: string }> }) {
  const { service } = await searchParams;
  const services = await db.service.findMany({
    where: { enabled: true, accepting: true },
    orderBy: { sortOrder: "asc" },
  });

  return (
    <div className="relative">
      <div className="absolute inset-x-0 top-0 h-72 overflow-hidden" aria-hidden="true">
        <Stars count={40} seed={21} />
      </div>
      <div className="container-x relative py-12 md:py-16">
        <div className="mx-auto max-w-3xl">
          <div className="mb-8 grid gap-3 text-center">
            <p className="eyebrow">إرسال خاص</p>
            <h1 className="text-3xl font-extrabold sm:text-4xl">أرسل رؤياك</h1>
            <p className="mx-auto max-w-xl text-mist-300">
              اكتب رؤياك كما رأيتها. لا يراها أحد غيرك وغير المفسّر، وستحصل بعد الإرسال على رابط خاص لمتابعة طلبك.
            </p>
          </div>
          <div className="glass p-5 sm:p-8">
            <DreamForm
              initialService={service}
              services={services.map((s) => ({
                slug: s.slug,
                name: s.name,
                price: formatMoney(s.priceCents, s.currency),
                responseTime: s.responseTime,
                description: s.description,
              }))}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
