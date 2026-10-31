import "server-only";
import type { NotificationChannel } from "./types";

/**
 * قناة واتساب — غير مفعّلة بعد.
 * المكان المخصص لربط WhatsApp Business عبر مزوّد رسمي لاحقًا.
 * رسائل واتساب التجارية تتطلب قوالب معتمدة مسبقًا من Meta، لذا يجب ربط كل template هنا بقالب معتمد.
 */
export const whatsappChannel: NotificationChannel = {
  name: "whatsapp",
  isConfigured() {
    return false;
  },
  async send() {
    throw new Error("قناة واتساب غير مفعّلة بعد.");
  },
};
