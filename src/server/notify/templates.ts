import type { OutgoingMessage } from "./types";

const SITE = "تفسير الأحلام والرؤى";

function esc(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

/** قالب بريد بسيط RTL. كل القيم المتغيرة تُهرَّب. */
function layout(title: string, paragraphs: string[], cta?: { label: string; url: string }) {
  const body = paragraphs.map((p) => `<p style="margin:0 0 14px;line-height:1.9">${esc(p)}</p>`).join("");
  const button = cta
    ? `<p style="margin:22px 0"><a href="${esc(cta.url)}" style="display:inline-block;background:#d9b25f;color:#0a1128;text-decoration:none;font-weight:bold;padding:12px 22px;border-radius:999px">${esc(cta.label)}</a></p>
       <p style="margin:0 0 14px;font-size:12px;color:#8089ab;word-break:break-all">إن لم يعمل الزر، انسخ هذا الرابط في المتصفح:<br>${esc(cta.url)}</p>`
    : "";
  return `<!doctype html><html lang="ar" dir="rtl"><body style="margin:0;background:#0a1128;padding:24px;font-family:Tahoma,Arial,sans-serif;color:#eef0f8">
  <div style="max-width:560px;margin:0 auto;background:#111a38;border:1px solid #26336a;border-radius:16px;padding:28px;text-align:right">
    <p style="margin:0 0 18px;color:#d9b25f;font-weight:bold">${SITE}</p>
    <h1 style="margin:0 0 16px;font-size:20px;color:#eef0f8">${esc(title)}</h1>
    ${body}${button}
    <p style="margin:24px 0 0;font-size:12px;color:#8089ab">لا تُرسل هذه الرسالة أي تفاصيل من رؤياك حفاظًا على خصوصيتك. لا تشارك الروابط الخاصة مع أحد.</p>
  </div></body></html>`;
}

function build(template: string, subject: string, paragraphs: string[], cta?: { label: string; url: string }): OutgoingMessage {
  const text = [...paragraphs, cta ? `${cta.label}: ${cta.url}` : ""].filter(Boolean).join("\n\n");
  return { template, subject: `${subject} — ${SITE}`, text, html: layout(subject, paragraphs, cta) };
}

// ---------- للزائر ----------

export const visitorReceived = (name: string, reference: string, accessUrl: string) =>
  build(
    "visitor.received",
    "وصلت رؤياك",
    [
      `أهلًا ${name}،`,
      `استلمنا رؤياك بأمان. الرقم المرجعي لطلبك: ${reference}`,
      "يمكنك متابعة حالة الطلب وقراءة التفسير عند جاهزيته من رابطك الخاص. الرابط شخصي ومحدود المدة، فلا تشاركه مع أحد.",
    ],
    { label: "متابعة طلبي", url: accessUrl },
  );

export const visitorPaymentRequired = (name: string, reference: string, serviceName: string, amount: string, payUrl: string) =>
  build(
    "visitor.payment_required",
    "رابط الدفع لطلبك",
    [
      `أهلًا ${name}،`,
      `راجعنا طلبك ${reference}. لإكمال خدمة «${serviceName}» يرجى سداد ${amount} من خلال الرابط الآمن التالي.`,
      "يبدأ إعداد التفسير بعد تأكيد الدفع من مزوّد الدفع.",
    ],
    { label: "الانتقال إلى صفحة الدفع", url: payUrl },
  );

export const visitorInterpretationReady = (name: string, reference: string, url: string) =>
  build(
    "visitor.interpretation_ready",
    "تفسير رؤياك جاهز",
    [`أهلًا ${name}،`, `تفسير طلبك ${reference} أصبح جاهزًا. يمكنك قراءته في صفحتك الخاصة.`],
    { label: "قراءة التفسير", url },
  );

export const magicLink = (url: string) =>
  build(
    "visitor.magic_link",
    "رابط الدخول إلى طلباتك",
    [
      "طلبت رابط دخول لمتابعة طلباتك. الرابط صالح لمدة ٢٠ دقيقة ولمرة واحدة فقط.",
      "إذا لم تطلب هذا الرابط فتجاهل الرسالة، ولن يتغير شيء.",
    ],
    { label: "الدخول إلى طلباتي", url },
  );

// ---------- للمشرف ----------

export const adminNewDream = (reference: string, serviceName: string, url: string) =>
  build("admin.new_dream", "رؤيا جديدة", [`وصل طلب جديد ${reference} لخدمة «${serviceName}».`], {
    label: "فتح الطلب في لوحة الإدارة",
    url,
  });

export const adminReceiptUploaded = (reference: string, amount: string, url: string) =>
  build(
    "admin.receipt_uploaded",
    "إيصال تحويل يحتاج مراجعة",
    [`رفع الزائر إيصال تحويل بقيمة ${amount} للطلب ${reference}.`, "تحقق من وصول المبلغ في حسابك، ثم أكّد الاستلام من صفحة الطلب."],
    { label: "مراجعة الإيصال", url },
  );

export const adminPaymentVerified = (reference: string, amount: string, url: string) =>
  build("admin.payment_verified", "تم تأكيد دفع", [`تم التحقق من دفع ${amount} للطلب ${reference}.`], {
    label: "فتح الطلب",
    url,
  });

export const adminSupportMessage = (kind: "SUPPORT" | "DELETION", url: string) =>
  build(
    "admin.support_message",
    kind === "DELETION" ? "طلب حذف بيانات" : "رسالة دعم جديدة",
    [kind === "DELETION" ? "وصل طلب جديد لحذف بيانات شخصية." : "وصلت رسالة دعم جديدة من زائر."],
    { label: "فتح الرسائل", url },
  );
