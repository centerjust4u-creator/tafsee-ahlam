"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { submitDream, type SubmitState } from "@/server/actions/public";
import { PendingContext, SubmitButton } from "./SubmitButton";
import { useFormAction } from "./useFormAction";
import { Crescent } from "./Crescent";

type ServiceOption = {
  slug: string;
  name: string;
  price: string;
  responseTime: string;
  description: string;
};

const DRAFT_KEY = "tafseer-dream-draft";

export function DreamForm({ services, initialService }: { services: ServiceOption[]; initialService?: string }) {
  const { state, onSubmit, pending } = useFormAction<SubmitState>(submitDream, {});
  const v = state.values ?? {};
  const f = state.fields ?? {};
  const [method, setMethod] = useState<"EMAIL" | "WHATSAPP">((v.contactMethod as "EMAIL" | "WHATSAPP") || "EMAIL");
  const [desc, setDesc] = useState(v.description ?? "");
  const errorRef = useRef<HTMLParagraphElement>(null);

  // مسودة محلية في هذا المتصفح فقط (لا تُرسل لأي مكان)
  useEffect(() => {
    if (v.description) return;
    try {
      const d = sessionStorage.getItem(DRAFT_KEY);
      if (d) setDesc(d);
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    const t = setTimeout(() => {
      try {
        sessionStorage.setItem(DRAFT_KEY, desc);
      } catch {}
    }, 400);
    return () => clearTimeout(t);
  }, [desc]);
  useEffect(() => {
    if (state.error) errorRef.current?.focus();
    if (state.ok) {
      try {
        sessionStorage.removeItem(DRAFT_KEY);
      } catch {}
      window.scrollTo({ top: 0 });
    }
  }, [state]);

  if (state.ok && state.result) return <Confirmation r={state.result} />;

  const selected = v.serviceSlug || initialService || services[0]?.slug;

  return (
    <PendingContext.Provider value={pending}>
    <form onSubmit={onSubmit} noValidate className="grid gap-7" aria-busy={pending}>
      <div aria-hidden="true" className="hidden">
        <label>
          اترك هذا الحقل فارغًا
          <input type="text" name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      {state.error && (
        <p ref={errorRef} tabIndex={-1} className="alert-error" role="alert">
          {state.error}
        </p>
      )}

      <fieldset className="grid gap-5">
        <legend className="mb-4 font-display text-lg font-bold text-gold-200">بياناتك</legend>
        <div>
          <label className="label" htmlFor="name">الاسم أو الكنية</label>
          <input id="name" name="name" className="input" placeholder="مثال: أم يوسف" defaultValue={v.name} aria-invalid={!!f.name} aria-describedby={f.name ? "name-err" : "name-hint"} autoComplete="nickname" maxLength={60} />
          {f.name ? <p id="name-err" className="field-error">{f.name}</p> : <p id="name-hint" className="hint">لا يلزم اسمك الحقيقي. اكتب ما تحب أن نخاطبك به.</p>}
        </div>

        <div>
          <span className="label" id="cm-label">وسيلة التواصل المفضلة</span>
          <div role="radiogroup" aria-labelledby="cm-label" className="grid grid-cols-2 gap-3">
            {(["EMAIL", "WHATSAPP"] as const).map((m) => (
              <label
                key={m}
                className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl border px-4 py-3 font-display text-sm font-semibold transition ${
                  method === m ? "border-gold-400/70 bg-gold-400/10 text-gold-200" : "border-white/10 bg-night-900/60 text-mist-300 hover:border-white/25"
                }`}
              >
                <input type="radio" name="contactMethod" value={m} checked={method === m} onChange={() => setMethod(m)} className="sr-only" />
                {m === "EMAIL" ? "البريد الإلكتروني" : "واتساب"}
              </label>
            ))}
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div className={method === "EMAIL" ? "sm:col-span-2" : ""}>
            <label className="label" htmlFor="email">
              البريد الإلكتروني {method === "WHATSAPP" && <span className="font-normal text-mist-400">(اختياري)</span>}
            </label>
            <input id="email" name="email" type="email" inputMode="email" autoComplete="email" dir="ltr" className="input text-right" placeholder="name@example.com" defaultValue={v.email} aria-invalid={!!f.email} />
            {f.email ? <p className="field-error">{f.email}</p> : <p className="hint">يصلك عليه رابط المتابعة، وتستطيع الدخول به لاحقًا لرؤية كل طلباتك.</p>}
          </div>
          {method === "WHATSAPP" && (
            <div>
              <label className="label" htmlFor="whatsapp">رقم واتساب</label>
              <input id="whatsapp" name="whatsapp" type="tel" inputMode="tel" autoComplete="tel" dir="ltr" className="input text-right" placeholder="01012345678" defaultValue={v.whatsapp} aria-invalid={!!f.whatsapp} />
              {f.whatsapp && <p className="field-error">{f.whatsapp}</p>}
            </div>
          )}
        </div>
      </fieldset>

      <fieldset className="grid gap-5">
        <legend className="mb-4 font-display text-lg font-bold text-gold-200">الرؤيا</legend>
        <div>
          <label className="label" htmlFor="title">عنوان قصير للرؤيا</label>
          <input id="title" name="title" className="input" placeholder="مثال: نهر صافٍ وشجرة كبيرة" defaultValue={v.title} aria-invalid={!!f.title} maxLength={120} />
          {f.title && <p className="field-error">{f.title}</p>}
        </div>
        <div>
          <label className="label" htmlFor="description">نص الرؤيا بالتفصيل</label>
          <textarea
            id="description"
            name="description"
            rows={9}
            className="input leading-[2]"
            placeholder="رأيت أنني أمشي في بستان واسع، وكان فيه نهر ماؤه صافٍ جدًا. شربت منه، ثم رأيت والدي رحمه الله واقفًا عند شجرة كبيرة يبتسم…"
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
            aria-invalid={!!f.description}
            aria-describedby="desc-count"
            maxLength={8000}
          />
          <div className="mt-1 flex items-center justify-between gap-3">
            {f.description ? <p className="field-error mt-0">{f.description}</p> : <span className="hint mt-0">الأشخاص، الأماكن، الألوان، وشعورك عند الاستيقاظ.</span>}
            <span id="desc-count" className="tabular text-xs text-mist-400">{desc.length.toLocaleString("ar-EG")} / ٨٠٠٠</span>
          </div>
        </div>
        <div>
          <label className="label" htmlFor="context">سياق إضافي <span className="font-normal text-mist-400">(اختياري)</span></label>
          <textarea id="context" name="context" rows={3} className="input" placeholder="مثال: متزوجة، والرؤيا قبيل الفجر، وأمر ما يشغلني هذه الأيام…" defaultValue={v.context} aria-invalid={!!f.context} maxLength={2000} />
          {f.context ? <p className="field-error">{f.context}</p> : <p className="hint">لا تكتب أي بيانات حساسة مثل أرقام الهوية أو العناوين.</p>}
        </div>
      </fieldset>

      <fieldset className="grid gap-4">
        <legend className="mb-4 font-display text-lg font-bold text-gold-200">الخدمة المطلوبة</legend>
        {services.length === 0 ? (
          <p className="alert-error">لا توجد خدمات تستقبل طلبات الآن. حاول لاحقًا.</p>
        ) : (
          <div className="grid gap-3">
            {services.map((s) => (
              <label key={s.slug} className="group relative flex cursor-pointer gap-4 rounded-2xl border border-white/10 bg-night-900/60 p-4 transition has-[:checked]:border-gold-400/70 has-[:checked]:bg-gold-400/10 hover:border-white/25">
                <input type="radio" name="serviceSlug" value={s.slug} defaultChecked={s.slug === selected} className="mt-1.5 h-4 w-4 flex-none accent-[#d9b25f]" />
                <span className="grid min-w-0 flex-1 gap-1">
                  <span className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="font-display font-bold">{s.name}</span>
                    <span className="font-display font-bold text-gold-200 tabular">{s.price}</span>
                  </span>
                  <span className="text-sm text-mist-300">{s.description}</span>
                  <span className="text-xs text-mist-400">الرد المتوقع: {s.responseTime}</span>
                </span>
              </label>
            ))}
          </div>
        )}
        {f.serviceSlug && <p className="field-error">{f.serviceSlug}</p>}
        <p className="hint">في الخدمات المدفوعة لا تدفع الآن. يصلك رابط دفع آمن بعد مراجعة رؤياك.</p>
      </fieldset>

      <div className="grid gap-2">
        <label className="flex items-start gap-3 text-[15px] text-mist-200">
          <input type="checkbox" name="consent" className="mt-1.5 h-4 w-4 flex-none accent-[#d9b25f]" aria-invalid={!!f.consent} />
          <span>
            قرأت <Link href="/privacy" target="_blank" className="text-gold-300 underline underline-offset-4">سياسة الخصوصية</Link> و
            <Link href="/terms" target="_blank" className="text-gold-300 underline underline-offset-4">شروط الاستخدام</Link>، وأوافق على
            حفظ رؤياي لغرض تفسيرها فقط، وأعلم أن التفسير اجتهاد وليس يقينًا.
          </span>
        </label>
        {f.consent && <p className="field-error">{f.consent}</p>}
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <SubmitButton pendingText="جارٍ الإرسال بأمان…">إرسال الرؤيا بشكل خاص</SubmitButton>
        <span className="flex items-center gap-2 text-sm text-mist-400">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>
          لا تُنشر رؤياك ولا يراها غيرك وغير المفسّر.
        </span>
      </div>
    </form>
    </PendingContext.Provider>
  );
}

function Confirmation({ r }: { r: NonNullable<SubmitState["result"]> }) {
  const [copied, setCopied] = useState(false);
  const linkRef = useRef<HTMLInputElement>(null);

  async function copy() {
    try {
      await navigator.clipboard.writeText(r.accessUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      linkRef.current?.select();
    }
  }

  return (
    <div className="grid gap-7 text-center animate-rise" role="status">
      <Crescent className="mx-auto h-24 w-24" size={96} />
      <div className="grid gap-2">
        <h2 className="text-3xl font-extrabold text-gold-200">وصلت رؤياك بأمان</h2>
        <p className="text-mist-300">نسأل الله أن يجعلها خيرًا. ستُراجع رؤياك ضمن خدمة «{r.serviceName}».</p>
      </div>

      <div className="glass mx-auto grid w-full max-w-md gap-1 p-5">
        <span className="text-sm text-mist-400">الرقم المرجعي</span>
        <span className="ltr select-all font-display text-2xl font-bold tracking-wider text-mist-100">{r.reference}</span>
        <span className="text-xs text-mist-400">للمراسلة فقط — لا يفتح طلبك وحده.</span>
      </div>

      <div className="glass-strong grid gap-3 p-5 text-right">
        <p className="font-display font-bold text-gold-200">رابطك الخاص لمتابعة الطلب</p>
        <p className="text-sm text-mist-300">
          احفظ هذا الرابط في مكان آمن ولا تشاركه مع أحد. صالح لمدة {r.accessDays.toLocaleString("ar-EG")} يومًا، ويعرض حالة طلبك والتفسير عند جاهزيته.
          {r.hasEmail ? " أرسلنا نسخة منه إلى بريدك أيضًا." : ""}
        </p>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input ref={linkRef} readOnly value={r.accessUrl} dir="ltr" className="input min-w-0 flex-1 text-xs" aria-label="رابط المتابعة الخاص" onFocus={(e) => e.currentTarget.select()} />
          <button type="button" onClick={copy} className="btn-ghost btn-sm whitespace-nowrap">
            {copied ? "تم النسخ" : "نسخ الرابط"}
          </button>
        </div>
      </div>

      <div className="flex flex-wrap justify-center gap-3">
        <Link href={`/my/${r.reference}`} className="btn-gold">متابعة طلبي الآن</Link>
        <Link href="/" className="btn-ghost">العودة للرئيسية</Link>
      </div>
    </div>
  );
}
