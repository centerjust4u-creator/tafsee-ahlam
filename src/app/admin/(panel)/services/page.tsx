import { db } from "@/lib/db";
import { updateServiceAction } from "@/server/actions/admin";
import { ActionForm } from "@/components/admin/ActionForm";

export const metadata = { title: "الخدمات والأسعار" };

export default async function AdminServices() {
  const services = await db.service.findMany({ orderBy: { sortOrder: "asc" }, include: { _count: { select: { requests: true } } } });
  return (
    <div className="grid gap-6">
      <div className="grid gap-2">
        <h1 className="text-2xl font-extrabold sm:text-3xl">الخدمات والأسعار</h1>
        <p className="text-sm text-mist-400">الأسعار بالجنيه المصري. السعر ٠ يعني خدمة مجانية. «إيقاف الاستقبال» يُبقي الخدمة ظاهرة مع منع طلبات جديدة.</p>
      </div>
      <div className="grid gap-5 xl:grid-cols-2">
        {services.map((s) => (
          <section key={s.id} className="glass p-5 sm:p-6">
            <ActionForm action={updateServiceAction} submitLabel="حفظ الخدمة">
              <input type="hidden" name="id" value={s.id} />
              <div className="flex items-center justify-between gap-2">
                <span className="ltr text-xs text-mist-400">{s.slug}</span>
                <span className="text-xs text-mist-400">{s._count.requests.toLocaleString("ar-EG")} طلب</span>
              </div>
              <div>
                <label className="label" htmlFor={`n-${s.id}`}>الاسم</label>
                <input id={`n-${s.id}`} name="name" className="input" defaultValue={s.name} />
              </div>
              <div>
                <label className="label" htmlFor={`d-${s.id}`}>الوصف</label>
                <textarea id={`d-${s.id}`} name="description" rows={3} className="input" defaultValue={s.description} />
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="label" htmlFor={`p-${s.id}`}>السعر (ج.م)</label>
                  <input id={`p-${s.id}`} name="price" dir="ltr" inputMode="decimal" className="input text-right tabular" defaultValue={String(s.priceCents / 100)} />
                </div>
                <div>
                  <label className="label" htmlFor={`r-${s.id}`}>مدة الرد المتوقعة</label>
                  <input id={`r-${s.id}`} name="responseTime" className="input" defaultValue={s.responseTime} />
                </div>
                <div>
                  <label className="label" htmlFor={`o-${s.id}`}>الترتيب</label>
                  <input id={`o-${s.id}`} name="sortOrder" type="number" min={0} max={100} className="input tabular" defaultValue={s.sortOrder} />
                </div>
              </div>
              <div className="flex flex-wrap gap-5 text-sm">
                <label className="flex items-center gap-2"><input type="checkbox" name="enabled" defaultChecked={s.enabled} className="accent-[#d9b25f]" /> مفعّلة وظاهرة في الموقع</label>
                <label className="flex items-center gap-2"><input type="checkbox" name="accepting" defaultChecked={s.accepting} className="accent-[#d9b25f]" /> تستقبل طلبات جديدة</label>
              </div>
            </ActionForm>
          </section>
        ))}
      </div>
    </div>
  );
}
