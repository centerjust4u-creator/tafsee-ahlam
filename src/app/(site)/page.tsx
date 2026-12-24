import Link from "next/link";
import { db } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { getSettings } from "@/server/settings";
import { Crescent } from "@/components/Crescent";
import { Stars } from "@/components/Stars";
import { ContactForm } from "@/components/ContactForm";

const STEPS = [
  { title: "أرسل رؤياك", body: "اكتب رؤياك بتفاصيلها من نموذج خاص. تحصل فورًا على رقم مرجعي ورابط متابعة خاص بك وحدك." },
  { title: "نراجعها بعناية", body: "يقرأ المفسّر رؤياك كاملة، وقد يتواصل معك إن احتاج توضيحًا لتفصيلة معينة." },
  { title: "رابط الدفع عند الحاجة", body: "في الخدمات المدفوعة يصلك رابط دفع آمن باسم الخدمة والمبلغ والرقم المرجعي. لا يُطلب منك الدفع قبل المراجعة." },
  { title: "تستلم التفسير", body: "يُكتب التفسير لك شخصيًا ويظهر في صفحتك الخاصة، مع إشعار بالبريد عند جاهزيته." },
];

const PRIVACY = [
  { title: "لا شيء يُنشر", body: "الرؤى لا تظهر على الموقع إطلاقًا، ولا يمكن لأي زائر البحث عنها أو الوصول إليها." },
  { title: "وصول بمفتاح خاص", body: "الرقم المرجعي وحده لا يفتح طلبك. الوصول يتم برابط خاص محدود المدة، أو بتسجيل الدخول عبر بريدك." },
  { title: "لا بيانات حساسة", body: "نطلب اسمًا أو كنية ووسيلة تواصل فقط. لا هوية، ولا عنوان، ولا بيانات بطاقة على موقعنا." },
  { title: "الحذف حقك", body: "يمكنك طلب حذف رؤياك وبياناتك نهائيًا في أي وقت، وننفذ الطلب بعد التحقق من هويتك." },
];

const KINDS = [
  { tag: "بشرى", title: "الرؤيا الصالحة", body: "واضحة المعالم، يستيقظ صاحبها مطمئنًا. هذه التي يُطلب تعبيرها." },
  { tag: "تحزين", title: "الحلم المفزع", body: "يُستعاذ بالله منه ولا يُحدَّث به أحد، ولا يُبنى عليه شيء." },
  { tag: "انعكاس", title: "حديث النفس", body: "ما يشغل الإنسان في يقظته فيراه في منامه، وغالبًا لا تأويل له." },
];

const TIPS = [
  "اكتب الرؤيا فور استيقاظك قبل أن تتلاشى تفاصيلها.",
  "اذكر الأشخاص والأماكن والألوان والأرقام كما رأيتها، دون زيادة أو نقص.",
  "صِف شعورك أثناء الرؤيا وبعد الاستيقاظ.",
  "أضف في «السياق» ما يهم من حالك: الحالة الاجتماعية، أو أمر يشغلك هذه الأيام.",
];

const INCLUDED = [
  "تفسير شخصي مكتوب لرؤياك وسياقها",
  "صفحة خاصة ورابط متابعة لا يفتحه غيرك",
  "إشعار بالبريد عند جاهزية التفسير",
  "لا دفع عند الإرسال — رابط دفع آمن بعد المراجعة",
];

/** أرقام عربية مشرقية (١٢٣) لاتساق الصفحة الرئيسية مهما كانت صيغة النص القادم من الإعدادات. */
function eastern(value: string): string {
  return value.replace(/[0-9]/g, (d) => "٠١٢٣٤٥٦٧٨٩"[Number(d)]);
}

export default async function HomePage() {
  const [settings, services] = await Promise.all([
    getSettings(),
    db.service.findMany({ where: { enabled: true }, orderBy: { sortOrder: "asc" } }),
  ]);

  const paid = services.filter((s) => s.priceCents > 0);
  const mainService = paid[0] ?? services[0];
  const single = services.length === 1;
  const priceLabel = mainService ? formatMoney(mainService.priceCents, mainService.currency) : null;
  const trustItems = [
    priceLabel ? `${priceLabel} — الدفع بعد المراجعة` : "الدفع بعد المراجعة",
    mainService ? `الرد ${eastern(mainService.responseTime)}` : "رد مكتوب بعناية",
    "خصوصية تامة — لا تُنشر رؤياك",
  ];

  const faq = [
    {
      q: "هل يطّلع أحد على رؤياي؟",
      a: "لا. رؤياك تُحفظ في قاعدة بيانات محمية ولا تُعرض علنًا أبدًا. يراها المفسّر المسؤول فقط، وأنت عبر رابطك الخاص أو تسجيل الدخول ببريدك.",
    },
    {
      q: "كيف تتم عملية التفسير؟",
      a: "يقرأ المفسّر الرؤيا وسياقها، ويفسرها على أصول التعبير المعروفة مع مراعاة حال الرائي. ثم يكتب لك التفسير ويظهر في صفحتك الخاصة.",
    },
    {
      q: "كم تكلفة الخدمة؟",
      a: services.length
        ? services.map((s) => `${s.name}: ${formatMoney(s.priceCents, s.currency)}`).join("، ") +
          ". الأسعار بالجنيه المصري، ولا تدفع إلا من خلال رابط الدفع الذي يصلك بعد مراجعة طلبك."
        : "تُعرض الأسعار في قسم الخدمات عند تفعيلها.",
    },
    {
      q: "متى يصلني التفسير؟",
      a: services.length
        ? "تختلف المدة حسب الخدمة: " + services.map((s) => `${s.name} (${eastern(s.responseTime)})`).join("، ") + ". المدد تقديرية وقد تتغير حسب عدد الطلبات."
        : "تظهر المدة المتوقعة لكل خدمة في قسم الخدمات.",
    },
    {
      q: "هل التفسير مؤكد؟",
      a: "لا. تعبير الرؤى اجتهاد يحتمل الصواب والخطأ، وليس تنبؤًا بالمستقبل ولا فتوى شرعية ولا استشارة طبية أو نفسية. والله أعلم بالغيب.",
    },
    {
      q: "رأيت حلمًا مزعجًا، ماذا أفعل؟",
      a: "استعذ بالله من شره، وانفث عن يسارك ثلاثًا، وتحوّل عن جنبك، ولا تحدّث به أحدًا. وإن تكررت الكوابيس أو أثّرت على نومك فاستشر طبيبًا مختصًا.",
    },
    {
      q: "كيف أدفع؟ وهل بياناتي البنكية آمنة؟",
      a: "يصلك رابط دفع خاص يوضح الخدمة والمبلغ والرقم المرجعي. الدفع يتم على صفحة مزوّد الدفع مباشرة، ولا يمر رقم بطاقتك بموقعنا أبدًا. ولا يُعتبر الطلب مدفوعًا إلا بعد تأكيد مزوّد الدفع.",
    },
  ];

  return (
    <>
      {/* ===== الواجهة ===== */}
      <section className="relative isolate overflow-hidden">
        <Stars count={70} />
        <div className="pattern-bg absolute inset-0 -z-10 opacity-50 [mask-image:radial-gradient(70%_60%_at_50%_40%,#000,transparent)]" aria-hidden="true" />
        <div className="container-x grid items-center gap-6 pb-12 pt-8 sm:gap-10 md:grid-cols-[1.3fr_0.7fr] md:pb-16 md:pt-14">
          <div className="min-w-0 animate-rise">
            <p className="eyebrow mb-4 inline-flex items-center gap-2 rounded-full border border-gold-400/30 bg-gold-400/10 px-3.5 py-1.5">
              تفسير الأحلام والرؤى
            </p>
            <h1 className="text-4xl font-extrabold leading-[1.3] sm:text-5xl lg:text-6xl">
              <span className="bg-gradient-to-l from-gold-200 via-gold-300 to-gold-400 bg-clip-text text-transparent">
                {settings.content.heroHeadline}
              </span>
            </h1>
            <p className="mt-4 max-w-xl text-lg leading-[1.9] text-mist-200 sm:text-xl">{settings.content.heroSubtitle}</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/submit" className="btn-gold px-7 py-3 text-base">
                أرسل رؤياك الآن{priceLabel ? ` — ${priceLabel}` : ""}
              </Link>
              <Link href="#how" className="btn-ghost px-7 py-3 text-base">كيف تعمل الخدمة؟</Link>
            </div>
            <ul className="mt-7 flex flex-wrap gap-2" aria-label="مميزات الخدمة">
              {trustItems.map((item) => (
                <li
                  key={item}
                  className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-night-800/70 px-3.5 py-1.5 text-sm font-semibold text-mist-100"
                >
                  <span aria-hidden="true" className="h-1.5 w-1.5 rotate-45 bg-gold-400" />
                  {item}
                </li>
              ))}
            </ul>
            <p className="mt-7 border-r-2 border-gold-400/60 pr-4 text-mist-200">
              ﴿ إِن كُنتُمْ لِلرُّؤْيَا تَعْبُرُونَ ﴾
              <span className="mt-1 block text-sm text-mist-300">سورة يوسف، الآية ٤٣</span>
            </p>
          </div>
          <div className="relative order-first justify-self-center md:order-none">
            <div className="absolute inset-0 -z-10 rounded-full bg-violet-500/20 blur-3xl" aria-hidden="true" />
            <Crescent className="h-28 w-28 animate-float sm:h-48 sm:w-48 md:h-64 md:w-64" />
          </div>
        </div>
      </section>

      {/* ===== كيف تعمل الخدمة ===== */}
      <section id="how" className="scroll-mt-24 bg-night-900/40 py-16">
        <div className="container-x">
          <div className="mb-10 grid gap-3">
            <p className="eyebrow">كيف تعمل الخدمة</p>
            <h2 className="section-title">من رؤياك إلى تفسيرها في أربع خطوات</h2>
          </div>
          <ol className="relative grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <span aria-hidden="true" className="absolute right-6 top-6 hidden h-px w-[calc(100%-3rem)] bg-gradient-to-l from-gold-400/50 via-white/10 to-transparent lg:block" />
            {STEPS.map((s, i) => (
              <li key={s.title} className="glass relative min-w-0 p-6">
                <span className="grid h-12 w-12 place-items-center rounded-full border border-gold-400/40 bg-night-900 font-display text-xl font-extrabold text-gold-300">
                  {(i + 1).toLocaleString("ar-EG")}
                </span>
                <h3 className="mt-4 text-lg font-bold">{s.title}</h3>
                <p className="mt-2 text-mist-200">{s.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ===== الخدمات ===== */}
      <section id="services" className="relative scroll-mt-24 py-16">
        <div className="absolute inset-x-0 top-0 -z-10 h-full bg-gradient-to-b from-violet-900/30 via-transparent to-transparent" aria-hidden="true" />
        <div className="container-x">
          <div className="mb-10 grid justify-items-center gap-3 text-center">
            <p className="eyebrow">خدمات التفسير</p>
            <h2 className="section-title">{single ? "خدمة واحدة واضحة" : "اختر الخدمة التي تناسبك"}</h2>
            <p className="lede">
              الأسعار بالجنيه المصري. في الخدمات المدفوعة لا تدفع شيئًا عند الإرسال، بل يصلك رابط دفع خاص بعد مراجعة رؤياك.
            </p>
          </div>
          {services.length === 0 ? (
            <p className="glass mx-auto max-w-xl p-6 text-center text-mist-200">لا توجد خدمات متاحة حاليًا. عُد لاحقًا أو تواصل معنا.</p>
          ) : (
            <div className={`grid gap-5 ${services.length >= 3 ? "lg:grid-cols-3" : services.length === 2 ? "mx-auto max-w-3xl md:grid-cols-2" : "mx-auto max-w-xl"}`}>
              {services.map((s) => {
                const featured = paid.length > 1 && s.id === paid[paid.length - 1].id;
                return (
                  <article key={s.id} className="glass-strong flex min-w-0 flex-col gap-4 p-7 shadow-glow sm:p-8">
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="text-xl font-bold">{s.name}</h3>
                      {!s.accepting ? (
                        <span className="badge border-warn/40 bg-warn/10 text-warn">متوقفة مؤقتًا</span>
                      ) : featured ? (
                        <span className="badge border-gold-400/40 bg-gold-400/10 text-gold-300">أولوية</span>
                      ) : null}
                    </div>
                    <p className="font-display text-4xl font-extrabold text-gold-200 tabular">{formatMoney(s.priceCents, s.currency)}</p>
                    <p className="text-mist-200">{s.description}</p>
                    <ul className="grid gap-2 border-y border-white/10 py-4">
                      {INCLUDED.map((item) => (
                        <li key={item} className="flex gap-2.5 text-mist-200">
                          <svg className="mt-1.5 flex-none text-gold-300" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true"><path d="M20 6 9 17l-5-5" /></svg>
                          {item}
                        </li>
                      ))}
                    </ul>
                    <p className="flex items-center gap-2 font-semibold text-mist-100">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>
                      الرد المتوقع: {eastern(s.responseTime)}
                    </p>
                    {s.accepting ? (
                      <Link href={`/submit?service=${encodeURIComponent(s.slug)}`} className="btn-gold w-full px-7 py-3 text-base">
                        اطلب هذه الخدمة
                      </Link>
                    ) : (
                      <span className="btn-ghost pointer-events-none w-full opacity-60" aria-disabled="true">غير متاحة الآن</span>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* ===== مثال توضيحي ===== */}
      <section id="sample" className="scroll-mt-24 bg-night-900/40 py-16">
        <div className="container-x grid items-center gap-10 lg:grid-cols-[0.85fr_1.15fr]">
          <div className="min-w-0">
            <p className="eyebrow mb-3">كيف يبدو التفسير؟</p>
            <h2 className="section-title">رسالة مكتوبة لك وحدك</h2>
            <p className="lede mt-3">
              لا ردود جاهزة ولا عبارات عامة. يقرأ المفسّر رؤياك وسياقها، ثم يكتب لك ما تحتمله من معانٍ بهدوء ووضوح،
              مع التنبيه إلى أن التعبير اجتهاد يحتمل الصواب والخطأ.
            </p>
            <Link href="/submit" className="btn-gold mt-7">أرسل رؤياك الآن</Link>
          </div>
          <figure className="min-w-0 rounded-3xl bg-[#f7efdb] p-7 text-[#2b2416] shadow-card sm:p-9">
            <figcaption className="mb-5 inline-flex rounded-full border border-[#b98a2f]/40 bg-white/50 px-3 py-1 text-sm font-bold text-[#7a5a16]">
              مثال توضيحي مجهّل — ليس طلبًا حقيقيًا
            </figcaption>
            <blockquote className="grid gap-4 leading-[2]">
              <p>
                <strong className="font-display">الرؤيا:</strong> رأيت أنني أمشي في طريق واسع وقت الفجر،
                وفي يدي مفتاح صغير، وكنت مطمئنًا رغم أنني لا أعرف إلى أين يؤدي الطريق.
              </p>
              <p>
                <strong className="font-display">من التفسير:</strong> الطريق الواسع وقت الفجر قد يدل على بداية
                مرحلة أوضح بعد حيرة، والمفتاح في يدك — لا في يد غيرك — يشير إلى أن الحل أو القرار بيدك أنت.
                وطمأنينتك في الرؤيا جزء من معناها، لا تفصيل عابر. والله أعلم.
              </p>
            </blockquote>
          </figure>
        </div>
      </section>

      {/* ===== كيف ترسل رؤياك ===== */}
      <section id="guide" className="scroll-mt-24 py-16">
        <div className="container-x grid gap-10 lg:grid-cols-2">
          <div className="min-w-0">
            <p className="eyebrow mb-3">قبل أن ترسل</p>
            <h2 className="section-title">ليس كل ما يُرى في النوم رؤيا</h2>
            <p className="lede mt-3">
              جاء في الحديث الشريف أن ما يراه النائم ثلاثة أقسام. معرفة القسم أول التفسير، وأحيانًا يكون الجواب أن المنام لا يحتاج تأويلًا.
            </p>
            <div className="mt-8 grid gap-3">
              {KINDS.map((k, i) => (
                <div key={k.title} className={`flex gap-4 rounded-2xl border p-5 ${i === 0 ? "border-gold-400/30 bg-gold-400/[0.07]" : "border-white/10 bg-night-800/50"}`}>
                  <span className="mt-1 h-fit whitespace-nowrap rounded-full border border-gold-400/30 px-2.5 py-0.5 text-sm text-gold-300">{k.tag}</span>
                  <div className="min-w-0">
                    <h3 className="font-bold">{k.title}</h3>
                    <p className="text-mist-200">{k.body}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="min-w-0 rounded-3xl border border-white/10 bg-night-800/40 p-7 sm:p-8">
            <p className="eyebrow mb-3">كيف ترسل رؤياك</p>
            <h2 className="section-title">كلما زادت التفاصيل، اقترب التفسير</h2>
            <ul className="mt-8 grid gap-4">
              {TIPS.map((t) => (
                <li key={t} className="flex gap-3 text-mist-100">
                  <span aria-hidden="true" className="mt-2.5 h-2 w-2 flex-none rotate-45 bg-gold-400" />
                  {t}
                </li>
              ))}
            </ul>
            <Link href="/submit" className="btn-gold mt-8">ابدأ كتابة رؤياك</Link>
          </div>
        </div>
      </section>

      {/* ===== الخصوصية ===== */}
      <section id="privacy" className="relative scroll-mt-24 py-16">
        <div className="pattern-bg absolute inset-0 -z-10 opacity-40" aria-hidden="true" />
        <div className="container-x">
          <div className="glass-strong grid gap-10 p-8 md:p-12 lg:grid-cols-[0.8fr_1.2fr]">
            <div className="min-w-0">
              <p className="eyebrow mb-3">الخصوصية والسرية</p>
              <h2 className="section-title">رؤياك أمانة</h2>
              <p className="lede mt-3">
                الرؤى قد تحمل ما لا يقوله الإنسان لأحد. لذلك بُنيت الخدمة كلها على أن رؤياك لا يراها إلا أنت والمفسّر.
              </p>
              <Link href="/privacy" className="btn-ghost mt-6">اقرأ سياسة الخصوصية</Link>
            </div>
            <div className="grid min-w-0 gap-6 sm:grid-cols-2">
              {PRIVACY.map((p) => (
                <div key={p.title} className="min-w-0 rounded-2xl border border-white/10 bg-night-900/50 p-5">
                  <h3 className="flex items-center gap-2 text-lg font-bold">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#d9b25f" strokeWidth="2" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>
                    {p.title}
                  </h3>
                  <p className="mt-1 text-mist-200">{p.body}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ===== الأسئلة الشائعة ===== */}
      <section id="faq" className="scroll-mt-24 bg-night-900/40 py-16">
        <div className="container-x grid gap-10 lg:grid-cols-[0.7fr_1.3fr]">
          <div>
            <p className="eyebrow mb-3">الأسئلة الشائعة</p>
            <h2 className="section-title">قبل أن تسأل</h2>
            <p className="lede mt-3">إجابات قصيرة عن الخصوصية والدفع ومدة الرد، قبل أن ترسل رؤياك.</p>
          </div>
          <div className="min-w-0 divide-y divide-white/10 border-y border-white/10">
            {faq.map((item, i) => (
              <details key={item.q} open={i === 0} className="group py-2">
                <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-4 py-3 font-display text-lg font-semibold [&::-webkit-details-marker]:hidden">
                  {item.q}
                  <span aria-hidden="true" className="grid h-8 w-8 flex-none place-items-center rounded-full border border-white/10 text-gold-300 transition group-open:rotate-45">+</span>
                </summary>
                <p className="pb-4 text-mist-200">{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ===== التواصل والدعم ===== */}
      <section id="contact" className="scroll-mt-24 py-16">
        <div className="container-x grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
          <div className="min-w-0">
            <p className="eyebrow mb-3">التواصل والدعم</p>
            <h2 className="section-title">نحن هنا لمساعدتك</h2>
            <p className="lede mt-3">لأي استفسار عن الخدمة أو الدفع أو متابعة طلبك، راسلنا وسنرد عليك.</p>
            <div className="mt-6 grid gap-2 text-mist-100">
              {settings.contact.supportEmail && (
                <p>البريد: <span className="ltr select-all text-gold-300">{settings.contact.supportEmail}</span></p>
              )}
              {settings.contact.whatsappNumber && (
                <p>
                  واتساب:{" "}
                  <a className="ltr text-gold-300 underline underline-offset-4" href={`https://wa.me/${settings.contact.whatsappNumber.replace(/\D/g, "")}`} target="_blank" rel="noopener noreferrer">
                    +{settings.contact.whatsappNumber.replace(/\D/g, "")}
                  </a>
                </p>
              )}
            </div>
          </div>
          <div className="glass min-w-0 p-6 sm:p-8">
            <ContactForm />
          </div>
        </div>
      </section>

      {/* ===== تنبيه ===== */}
      <section className="pb-28 lg:pb-6">
        <div className="container-x">
          <div className="rounded-2xl border border-white/10 bg-night-900/60 p-6 text-mist-200">
            <strong className="font-display text-mist-100">تنبيه مهم: </strong>
            تفسير الأحلام والرؤى اجتهاد شخصي يحتمل الصواب والخطأ، وليس تنبؤًا مؤكدًا بالمستقبل، ولا يُعد فتوى شرعية،
            ولا يغني عن استشارة الطبيب أو المختص النفسي. لا تتخذ قرارات مصيرية بناءً على تفسير منام.
          </div>
        </div>
      </section>

      {/* ===== زر ثابت للجوال ===== */}
      <div
        className="fixed inset-x-4 z-40 lg:hidden"
        style={{ bottom: "calc(1rem + env(safe-area-inset-bottom, 0px))", paddingLeft: "4.5rem" }}
      >
        <Link href="/submit" className="btn-gold w-full px-6 py-3.5 text-base shadow-glow">
          أرسل رؤياك الآن{priceLabel ? ` — ${priceLabel}` : ""}
        </Link>
      </div>
    </>
  );
}
