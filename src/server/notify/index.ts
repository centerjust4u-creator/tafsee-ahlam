import "server-only";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { getSettings, type Settings } from "@/server/settings";
import { emailChannel } from "./email";
import type { OutgoingMessage } from "./types";
import * as T from "./templates";

/** إخفاء جزء من المستلم في السجلات: s***@gmail.com */
export function maskRecipient(to: string) {
  const [user, domain] = to.split("@");
  if (!domain) return to.slice(0, 3) + "***";
  return `${user.slice(0, 1)}***@${domain}`;
}

/** إرسال آمن: لا يُفشل العملية الأصلية أبدًا، ويسجّل النتيجة بدون أي محتوى. */
async function deliverEmail(to: string | null | undefined, message: OutgoingMessage) {
  if (!to) return;
  if (!emailChannel.isConfigured()) {
    await log(to, message.template, false, "SMTP غير مُعد");
    if (!env.isProd()) {
      // في التطوير فقط: إظهار الروابط في الطرفية لتجربة الموقع بدون بريد
      console.info(`[dev-mail] ${message.template} → ${maskRecipient(to)}\n${message.text}\n`);
    } else {
      console.warn(`[notify] لم يُرسل ${message.template}: البريد غير مُعد.`);
    }
    return;
  }
  try {
    await emailChannel.send(to, message);
    await log(to, message.template, true);
  } catch (e) {
    const err = e instanceof Error ? e.message.slice(0, 200) : "unknown";
    await log(to, message.template, false, err);
    console.error(`[notify] فشل إرسال ${message.template}`);
  }
}

async function log(to: string, template: string, ok: boolean, error?: string) {
  try {
    await db.notificationLog.create({
      data: { channel: "email", template, recipient: maskRecipient(to), ok, error },
    });
  } catch {
    /* لا شيء */
  }
}

async function adminTo(s: Settings) {
  return s.notifications.adminEmail || null;
}

const adminRequestUrl = (id: string) => `${env.appUrl()}/admin/requests/${id}`;

export const notify = {
  async visitorReceived(r: { name: string; reference: string; email: string | null }, accessUrl: string) {
    const s = await getSettings();
    if (!s.notifications.visitorReceived) return;
    await deliverEmail(r.email, T.visitorReceived(r.name, r.reference, accessUrl));
  },

  async visitorPaymentRequired(
    r: { name: string; reference: string; email: string | null },
    serviceName: string,
    amount: string,
    payUrl: string,
  ) {
    const s = await getSettings();
    if (!s.notifications.visitorPaymentRequired) return;
    await deliverEmail(r.email, T.visitorPaymentRequired(r.name, r.reference, serviceName, amount, payUrl));
  },

  async visitorInterpretationReady(r: { name: string; reference: string; email: string | null }, url: string) {
    const s = await getSettings();
    if (!s.notifications.visitorInterpretationReady) return;
    await deliverEmail(r.email, T.visitorInterpretationReady(r.name, r.reference, url));
  },

  /** رابط الدخول يُرسل دائمًا (ليس إشعارًا اختياريًا). */
  async magicLink(email: string, url: string) {
    await deliverEmail(email, T.magicLink(url));
  },

  async adminNewDream(r: { id: string; reference: string }, serviceName: string) {
    const s = await getSettings();
    if (!s.notifications.adminNewDream) return;
    await deliverEmail(await adminTo(s), T.adminNewDream(r.reference, serviceName, adminRequestUrl(r.id)));
  },

  async adminReceiptUploaded(r: { id: string; reference: string }, amount: string) {
    const s = await getSettings();
    if (!s.notifications.adminReceiptUploaded) return;
    await deliverEmail(await adminTo(s), T.adminReceiptUploaded(r.reference, amount, adminRequestUrl(r.id)));
  },

  async adminPaymentVerified(r: { id: string; reference: string }, amount: string) {
    const s = await getSettings();
    if (!s.notifications.adminPaymentVerified) return;
    await deliverEmail(await adminTo(s), T.adminPaymentVerified(r.reference, amount, adminRequestUrl(r.id)));
  },

  async adminSupportMessage(kind: "SUPPORT" | "DELETION") {
    const s = await getSettings();
    if (!s.notifications.adminSupportMessage) return;
    await deliverEmail(await adminTo(s), T.adminSupportMessage(kind, `${env.appUrl()}/admin/messages`));
  },
};
