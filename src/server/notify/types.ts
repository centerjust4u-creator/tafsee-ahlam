/** رسالة جاهزة للإرسال. لا تحتوي أبدًا نص الرؤيا أو التفسير. */
export type OutgoingMessage = {
  template: string;
  subject: string;
  /** نص مختصر بسيط */
  text: string;
  /** HTML اختياري للبريد */
  html?: string;
};

/**
 * قناة إشعار. البريد هو القناة الأولى المفعّلة.
 * لإضافة WhatsApp Business لاحقًا: نفّذ هذه الواجهة باستخدام مزوّد رسمي
 * (مثل WhatsApp Cloud API من Meta أو مزوّد معتمد) وسجّلها في channels.ts.
 */
export interface NotificationChannel {
  readonly name: "email" | "whatsapp";
  isConfigured(): boolean;
  send(to: string, message: OutgoingMessage): Promise<void>;
}
