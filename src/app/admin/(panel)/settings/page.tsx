import { getSettings } from "@/server/settings";
import { saveSettingsAction } from "@/server/actions/admin";
import { ActionForm } from "@/components/admin/ActionForm";
import { paymobConfigured } from "@/lib/env";

export const metadata = { title: "الإعدادات" };

const NOTIFY = [
  ["adminNewDream", "للمشرف: وصول رؤيا جديدة"],
  ["adminReceiptUploaded", "للمشرف: وصول إيصال تحويل يحتاج مراجعة"],
  ["adminPaymentVerified", "للمشرف: تأكيد دفع"],
  ["adminSupportMessage", "للمشرف: رسالة دعم أو طلب حذف"],
  ["visitorReceived", "للزائر: تأكيد استلام الرؤيا (مع رابطه الخاص)"],
  ["visitorPaymentRequired", "للزائر: رابط الدفع"],
  ["visitorInterpretationReady", "للزائر: جاهزية التفسير"],
] as const;

export default async function AdminSettings() {
  const s = await getSettings();
  const smtpReady = Boolean(process.env.SMTP_HOST && process.env.MAIL_FROM);
  return (
    <div className="grid gap-6">
      <h1 className="text-2xl font-extrabold sm:text-3xl">الإعدادات</h1>
      <div className="grid gap-6 xl:grid-cols-2">
        <section className="glass p-5 sm:p-6">
          <h2 className="mb-4 text-lg font-bold">محتوى الموقع</h2>
          <ActionForm action={saveSettingsAction} submitLabel="حفظ">
            <input type="hidden" name="section" value="content" />
            <div><label className="label" htmlFor="heroHeadline">العنوان الرئيسي</label><input id="heroHeadline" name="heroHeadline" className="input" defaultValue={s.content.heroHeadline} maxLength={120} /></div>
            <div><label className="label" htmlFor="heroSubtitle">العنوان الفرعي</label><textarea id="heroSubtitle" name="heroSubtitle" rows={2} className="input" defaultValue={s.content.heroSubtitle} maxLength={300} /></div>
            <div><label className="label" htmlFor="announcement">شريط إعلان أعلى الموقع <span className="font-normal text-mist-400">(اتركه فارغًا لإخفائه)</span></label><input id="announcement" name="announcement" className="input" defaultValue={s.content.announcement} maxLength={200} placeholder="مثال: نستقبل الطلبات المجانية يوم الجمعة فقط" /></div>
          </ActionForm>
        </section>

        <section className="glass p-5 sm:p-6">
          <h2 className="mb-4 text-lg font-bold">التواصل والدعم</h2>
          <ActionForm action={saveSettingsAction} submitLabel="حفظ">
            <input type="hidden" name="section" value="contact" />
            <div><label className="label" htmlFor="whatsappNumber">رقم واتساب الدعم</label><input id="whatsappNumber" name="whatsappNumber" dir="ltr" className="input text-right" defaultValue={s.contact.whatsappNumber} placeholder="201012345678" /><p className="hint">بالصيغة الدولية بدون +. يظهر زر واتساب عائم في الموقع عند ضبطه.</p></div>
            <div><label className="label" htmlFor="supportEmail">بريد الدعم المعروض للزوار</label><input id="supportEmail" name="supportEmail" type="email" dir="ltr" className="input text-right" defaultValue={s.contact.supportEmail} /></div>
          </ActionForm>
        </section>
<section className="glass p-5 sm:p-6">
  <h2 className="mb-4 text-lg font-bold">
    إعدادات الدفع اليدوي
  </h2>

  <ActionForm action={saveSettingsAction} submitLabel="حفظ رقم التحويل">
    <input type="hidden" name="section" value="manualPayment" />
    {!s.manualPayment.vodafoneCashNumber && (
      <p className="text-sm text-warn">لم يُحفظ رقم التحويل بعد، فلن يظهر للزوار. راجع الرقم ثم اضغط «حفظ رقم التحويل».</p>
    )}

    <div>
      <label className="label" htmlFor="vodafoneCashNumber">
        رقم فودافون كاش وإنستاباي
      </label>

      <input
        id="vodafoneCashNumber"
        name="vodafoneCashNumber"
        type="tel"
        dir="ltr"
        className="input text-right"
        defaultValue={s.manualPayment.vodafoneCashNumber || "01097123654"}
        maxLength={11}
      />

      <input
        type="hidden"
        name="instapayNumber"
        value={s.manualPayment.vodafoneCashNumber || "01097123654"}
      />

      <p className="hint">
        نفس الرقم يُستخدم لاستقبال تحويلات فودافون كاش وإنستاباي.
      </p>
    </div>
  </ActionForm>
</section>
        <section className="glass p-5 sm:p-6">
          <h2 className="mb-1 text-lg font-bold">الإشعارات بالبريد</h2>
          <p className={`mb-4 text-sm ${smtpReady ? "text-ok" : "text-warn"}`}>{smtpReady ? "البريد (SMTP) مُعد." : "البريد (SMTP) غير مُعد في متغيرات البيئة، فلن تُرسل الرسائل."}</p>
          <ActionForm action={saveSettingsAction} submitLabel="حفظ">
            <input type="hidden" name="section" value="notifications" />
            <div><label className="label" htmlFor="adminEmail">بريد المشرف لاستقبال الإشعارات</label><input id="adminEmail" name="adminEmail" type="email" dir="ltr" className="input text-right" defaultValue={s.notifications.adminEmail} /></div>
            <fieldset className="grid gap-2">
              <legend className="label">الإشعارات المفعّلة</legend>
              {NOTIFY.map(([k, label]) => (
                <label key={k} className="flex items-center gap-2 text-sm"><input type="checkbox" name={k} defaultChecked={s.notifications[k]} className="accent-[#d9b25f]" /> {label}</label>
              ))}
            </fieldset>
            <p className="hint">لا تحتوي الإشعارات أبدًا نص الرؤيا أو التفسير. قناة واتساب الرسمية (WhatsApp Business) مهيأة في الكود للإضافة لاحقًا.</p>
          </ActionForm>
        </section>

        <section className="glass p-5 sm:p-6">
          <h2 className="mb-4 text-lg font-bold">مدد صلاحية الروابط</h2>
          <ActionForm action={saveSettingsAction} submitLabel="حفظ">
            <input type="hidden" name="section" value="links" />
            <div className="grid gap-3 sm:grid-cols-2">
              <div><label className="label" htmlFor="accessLinkDays">رابط الوصول الخاص (أيام)</label><input id="accessLinkDays" name="accessLinkDays" type="number" min={1} max={365} className="input tabular" defaultValue={s.links.accessLinkDays} /></div>
              <div><label className="label" htmlFor="paymentLinkDays">رابط الدفع (أيام)</label><input id="paymentLinkDays" name="paymentLinkDays" type="number" min={1} max={60} className="input tabular" defaultValue={s.links.paymentLinkDays} /></div>
            </div>
          </ActionForm>
          <div className="mt-6 border-t border-white/10 pt-4 text-sm">
            <p className="font-display font-semibold">مزوّد الدفع Paymob</p>
            <p className={paymobConfigured() ? "text-ok" : "text-warn"}>
              {paymobConfigured() ? "مُعد ويعمل بالتأكيد التلقائي." : "غير مُعد. أضف مفاتيح PAYMOB_* في متغيرات البيئة (راجع README). حتى ذلك الحين استخدم روابط الدفع الخارجية."}
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
