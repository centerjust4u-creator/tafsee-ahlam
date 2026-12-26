import "server-only";
import type { Payment, PaymentProvider } from "@prisma/client";
import { db } from "@/lib/db";
import { env, paymobConfigured } from "@/lib/env";
import { newToken, sha256 } from "@/lib/crypto";
import { formatMoney } from "@/lib/money";
import { getSettings } from "@/server/settings";
import { notify } from "@/server/notify";
import { paymobOutcome } from "./paymob-hmac";

export const payUrlFor = (token: string) => `${env.appUrl()}/pay/${token}`;

/**
 * ينشئ طلب دفع لطلب رؤيا. يُلغي أي طلب دفع سابق "قيد الانتظار" لنفس الطلب
 * حتى لا يوجد إلا رابط دفع واحد صالح.
 */
export async function createPaymentRequest(opts: {
  requestId: string;
  provider: PaymentProvider;
  amountCents: number;
  externalUrl?: string;
}) {
  if (opts.provider === "PAYMOB" && !paymobConfigured()) {
    throw new Error("Paymob غير مُعد. أضف مفاتيح Paymob في متغيرات البيئة أولًا.");
  }
  if (opts.provider === "EXTERNAL") {
    const u = opts.externalUrl ? safeHttpsUrl(opts.externalUrl) : null;
    if (!u) throw new Error("اكتب رابط الدفع الخارجي، ويجب أن يبدأ بـ https://");
    opts.externalUrl = u;
  }
  if (!Number.isInteger(opts.amountCents) || opts.amountCents <= 0) throw new Error("المبلغ غير صحيح.");

  const request = await db.dreamRequest.findUniqueOrThrow({
    where: { id: opts.requestId },
    include: { service: true },
  });
  const settings = await getSettings();
  // بدون رقم محفوظ لن يجد الزائر في صفحة الدفع أي رقم يحوّل إليه
  if (opts.provider === "MANUAL" && !settings.manualPayment.vodafoneCashNumber) {
    throw new Error("احفظ رقم التحويل من صفحة الإعدادات أولًا («حفظ رقم التحويل»)، ثم أنشئ رابط الدفع.");
  }
  const token = newToken();

  const payment = await db.$transaction(async (tx) => {
    await tx.payment.updateMany({
      where: { requestId: request.id, status: "PENDING" },
      data: { status: "CANCELLED" },
    });
    const p = await tx.payment.create({
      data: {
        requestId: request.id,
        tokenHash: sha256(token),
        serviceName: request.service.name,
        amountCents: opts.amountCents,
        currency: request.service.currency || "EGP",
        provider: opts.provider,
        externalUrl: opts.externalUrl ?? null,
        expiresAt: new Date(Date.now() + settings.links.paymentLinkDays * 86400 * 1000),
      },
    });
    if (request.status !== "AWAITING_PAYMENT") {
      await tx.dreamRequest.update({ where: { id: request.id }, data: { status: "AWAITING_PAYMENT" } });
      await tx.requestEvent.create({ data: { requestId: request.id, status: "AWAITING_PAYMENT" } });
    }
    return p;
  });

  const url = payUrlFor(token);
  await notify.visitorPaymentRequired(
    request,
    payment.serviceName,
    formatMoney(payment.amountCents, payment.currency),
    url,
  );
  return { payment, url };
}

export function safeHttpsUrl(input: string): string | null {
  try {
    const u = new URL(input.trim());
    if (u.protocol !== "https:") return null;
    if (u.username || u.password) return null;
    return u.toString();
  } catch {
    return null;
  }
}

export async function findPaymentByToken(token: string) {
  if (!/^[A-Za-z0-9_-]{30,100}$/.test(token)) return null;
  return db.payment.findUnique({
    where: { tokenHash: sha256(token) },
    include: { request: { select: { id: true, reference: true, name: true, email: true, whatsapp: true } } },
  });
}

/** تأكيد الدفع — المصدر الوحيد لتحويل الحالة إلى "مدفوع". */
export async function markPaymentPaid(payment: Payment, verifiedBy: string, providerTxnId?: string) {
  const updated = await db.$transaction(async (tx) => {
    // شرط الحالة يمنع التكرار ويضمن عدم تغيير دفعة ملغاة إلى مدفوعة بالخطأ
    const res = await tx.payment.updateMany({
      where: {
  id: payment.id,
  status: { in: ["PENDING", "FAILED"] },
  // الإيصال لا يُقبل إلا قبل انتهاء الرابط، فمن رفعه في الموعد يمكن تأكيد دفعته بعد ذلك
  ...(payment.provider === "MANUAL"
    ? { OR: [{ expiresAt: { gte: new Date() } }, { receiptUploadedAt: { not: null } }] }
    : payment.provider === "EXTERNAL"
      ? { expiresAt: { gte: new Date() } }
      : {}),
},
      data: { status: "PAID", paidAt: new Date(), verifiedBy, providerTxnId: providerTxnId ?? undefined },
    });
    if (res.count !== 1) return false;
    const req = await tx.dreamRequest.findUniqueOrThrow({ where: { id: payment.requestId } });
    if (req.status === "AWAITING_PAYMENT" || req.status === "RECEIVED" || req.status === "IN_REVIEW") {
      await tx.dreamRequest.update({ where: { id: req.id }, data: { status: "PREPARING" } });
      await tx.requestEvent.create({ data: { requestId: req.id, status: "PREPARING" } });
    }
    return true;
  });
  if (updated) {
    const req = await db.dreamRequest.findUniqueOrThrow({ where: { id: payment.requestId } });
    await notify.adminPaymentVerified(req, formatMoney(payment.amountCents, payment.currency));
  }
  return updated;
}

export async function cancelPayment(paymentId: string) {
  await db.$transaction(async (tx) => {
    const payment = await tx.payment.findUnique({
      where: { id: paymentId },
      select: { requestId: true, status: true },
    });

    if (!payment || payment.status !== "PENDING") return;

    const cancelled = await tx.payment.updateMany({
      where: { id: paymentId, status: "PENDING" },
      data: { status: "CANCELLED" },
    });

    if (cancelled.count !== 1) return;

    const remaining = await tx.payment.count({
      where: {
        requestId: payment.requestId,
        status: { in: ["PENDING", "PAID"] },
      },
    });

    if (remaining > 0) return;

    const updated = await tx.dreamRequest.updateMany({
      where: {
        id: payment.requestId,
        status: "AWAITING_PAYMENT",
      },
      data: { status: "IN_REVIEW" },
    });

    if (updated.count === 1) {
      await tx.requestEvent.create({
        data: {
          requestId: payment.requestId,
          status: "IN_REVIEW",
        },
      });
    }
  });
}

/**
 * يعالج رد Paymob بعد التحقق من التوقيع (يتم التحقق في مسار الـ webhook).
 * يتأكد من تطابق المبلغ والعملة مع سجل الدفع قبل أي تحديث.
 */
export async function applyPaymobTransaction(obj: Record<string, unknown>) {
  const order = (obj.order ?? {}) as Record<string, unknown>;
  const orderId = order.id != null ? String(order.id) : null;
  const merchantRef = typeof order.merchant_order_id === "string" ? order.merchant_order_id : null;
  const specialRef = typeof obj.special_reference === "string" ? obj.special_reference : null;

  const payment =
    (orderId && (await db.payment.findUnique({ where: { providerOrderId: orderId } }))) ||
    (merchantRef && (await db.payment.findUnique({ where: { id: merchantRef } }))) ||
    (specialRef && (await db.payment.findUnique({ where: { id: specialRef } }))) ||
    null;

  if (!payment || payment.provider !== "PAYMOB") return { ok: false as const, reason: "payment_not_found" };
  if (Number(obj.amount_cents) !== payment.amountCents) return { ok: false as const, reason: "amount_mismatch" };
  if (String(obj.currency ?? "").toUpperCase() !== payment.currency.toUpperCase())
    return { ok: false as const, reason: "currency_mismatch" };

  const outcome = paymobOutcome(obj);
  if (outcome === "PAID") {
    await markPaymentPaid(payment, "paymob-webhook", obj.id != null ? String(obj.id) : undefined);
  } else if (outcome === "FAILED") {
    await db.payment.updateMany({ where: { id: payment.id, status: "PENDING" }, data: { status: "FAILED" } });
  }
  return { ok: true as const, outcome };
}
