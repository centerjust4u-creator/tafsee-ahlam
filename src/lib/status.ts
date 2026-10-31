import type { PaymentStatus, RequestStatus } from "@prisma/client";

export const REQUEST_STATUS_ORDER: RequestStatus[] = [
  "RECEIVED",
  "IN_REVIEW",
  "AWAITING_PAYMENT",
  "PREPARING",
  "SENT",
  "COMPLETED",
];

export const REQUEST_STATUS_LABEL: Record<RequestStatus, string> = {
  RECEIVED: "تم استلام الرؤيا",
  IN_REVIEW: "قيد المراجعة",
  AWAITING_PAYMENT: "بانتظار الدفع",
  PREPARING: "جاري إعداد التفسير",
  SENT: "تم إرسال التفسير",
  COMPLETED: "مكتمل",
};

export const REQUEST_STATUS_HINT: Record<RequestStatus, string> = {
  RECEIVED: "وصلت رؤياك بأمان، وستُراجع قريبًا.",
  IN_REVIEW: "المفسّر يقرأ رؤياك الآن.",
  AWAITING_PAYMENT: "أُرسل لك رابط دفع خاص. يبدأ إعداد التفسير بعد تأكيد الدفع.",
  PREPARING: "يُكتب تفسير رؤياك الآن.",
  SENT: "تفسير رؤياك جاهز ومعروض بالأسفل.",
  COMPLETED: "اكتمل الطلب. نسأل الله أن يجعلها خيرًا.",
};

export const PAYMENT_STATUS_LABEL: Record<PaymentStatus, string> = {
  PENDING: "قيد الانتظار",
  PAID: "مدفوع",
  FAILED: "فشل",
  CANCELLED: "ملغي",
};

/** فئات Tailwind لشارة كل حالة */
export const PAYMENT_STATUS_TONE: Record<PaymentStatus, string> = {
  PENDING: "border-warn/40 bg-warn/10 text-warn",
  PAID: "border-ok/40 bg-ok/10 text-ok",
  FAILED: "border-bad/40 bg-bad/10 text-bad",
  CANCELLED: "border-mist-400/40 bg-mist-400/10 text-mist-300",
};

export const REQUEST_STATUS_TONE: Record<RequestStatus, string> = {
  RECEIVED: "border-violet-400/40 bg-violet-400/10 text-violet-300",
  IN_REVIEW: "border-violet-400/40 bg-violet-400/10 text-violet-300",
  AWAITING_PAYMENT: "border-warn/40 bg-warn/10 text-warn",
  PREPARING: "border-gold-400/40 bg-gold-400/10 text-gold-300",
  SENT: "border-ok/40 bg-ok/10 text-ok",
  COMPLETED: "border-ok/40 bg-ok/10 text-ok",
};
