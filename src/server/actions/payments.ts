"use server";

import { redirect } from "next/navigation";
import { put } from "@vercel/blob";
import { randomUUID } from "node:crypto";
import { db } from "@/lib/db";
import { paymobConfigured } from "@/lib/env";
import { canAccessRequest } from "@/lib/access";
import { getVisitorSession } from "@/server/auth/visitor";
import { findPaymentByToken } from "@/server/payments/service";
import { createPaymobCheckout } from "@/server/payments/paymob";
import { rateLimitByIp } from "@/server/ratelimit";

/**
 * بدء الدفع عبر Paymob. الصلاحية تأتي من أحد مصدرين:
 *  - رمز صفحة الدفع الخاص (token)
 *  - أو جلسة زائر مخوّلة لهذا الطلب (paymentId)
 * لا يتغير أي شيء إلى "مدفوع" هنا — التأكيد يأتي فقط من رد Paymob الموقّع.
 */
export async function startPaymobCheckout(fd: FormData) {
  const token = String(fd.get("token") ?? "");
  const paymentId = String(fd.get("paymentId") ?? "");
  const back = String(fd.get("back") ?? "/");

  if (!(await rateLimitByIp("checkout", 10, 600))) redirect(`${safeBack(back)}?e=limited`);

  let payment = null;
  if (token) {
    payment = await findPaymentByToken(token);
  } else if (paymentId) {
    const p = await db.payment.findUnique({
      where: { id: paymentId },
      include: { request: { select: { id: true, reference: true, name: true, email: true, whatsapp: true } } },
    });
    const session = await getVisitorSession();
    if (p && canAccessRequest(session, p.request)) payment = p;
  }

  if (!payment) redirect("/track?invalid=1");
  const back2 = safeBack(back);
  if (payment.provider !== "PAYMOB" || !paymobConfigured()) redirect(`${back2}?e=unavailable`);
  if (!["PENDING", "FAILED"].includes(payment.status) || payment.expiresAt < new Date()) redirect(back2);

  let url: string;
  try {
    const checkout = await createPaymobCheckout({
      paymentId: payment.id,
      amountCents: payment.amountCents,
      currency: payment.currency,
      itemName: payment.serviceName,
      customer: { name: payment.request.name, email: payment.request.email, phone: payment.request.whatsapp },
    });
    await db.payment.update({
      where: { id: payment.id },
      data: { status: "PENDING", providerOrderId: checkout.providerOrderId ?? undefined },
    });
    url = checkout.url;
  } catch (e) {
    console.error("[payments] تعذّر إنشاء جلسة دفع Paymob", e instanceof Error ? e.message : "");
    redirect(`${back2}?e=provider`);
  }
  redirect(url);
}

/** يمنع إعادة التوجيه المفتوح: نقبل مسارات داخلية فقط. */
function safeBack(p: string) {
  return /^\/(pay|my)\/[A-Za-z0-9_\-/]+$/.test(p) ? p : "/";
}
