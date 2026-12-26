"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { del, put } from "@vercel/blob";
import { randomUUID } from "node:crypto";
import { db } from "@/lib/db";
import { paymobConfigured } from "@/lib/env";
import { canAccessRequest } from "@/lib/access";
import { getVisitorSession } from "@/server/auth/visitor";
import { findPaymentByToken } from "@/server/payments/service";
import { createPaymobCheckout } from "@/server/payments/paymob";
import { rateLimitByIp } from "@/server/ratelimit";
import { notify } from "@/server/notify";
import { formatMoney } from "@/lib/money";
import { MAX_RECEIPT_BYTES } from "@/lib/receipt";

export type ReceiptState = { error?: string; success?: string };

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
/**
 * رفع إيصال التحويل اليدوي.
 * رفع الصورة لا يعني تأكيد وصول المبلغ.
 */
export async function uploadManualPaymentReceipt(fd: FormData): Promise<ReceiptState> {
  const token = String(fd.get("token") ?? "");
  const paymentId = String(fd.get("paymentId") ?? "");
  const file = fd.get("receipt");

  if (!(file instanceof File) || file.size === 0) {
    return { error: "اختار صورة إيصال الدفع أولًا." };
  }

  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    return { error: "مسموح بصور JPG أو PNG أو WEBP فقط." };
  }

  if (file.size > MAX_RECEIPT_BYTES) {
    return { error: "حجم الصورة لازم يكون أقل من 4 ميجابايت. جرّب لقطة شاشة للإيصال." };
  }

  if (!(await rateLimitByIp("payment-receipt", 5, 600))) {
    return { error: "محاولات كثيرة. حاول مرة أخرى بعد قليل." };
  }

  let payment = null;

  if (token) {
    payment = await findPaymentByToken(token);
  } else if (paymentId) {
    const p = await db.payment.findUnique({
      where: { id: paymentId },
      include: { request: true },
    });

    const session = await getVisitorSession();
    if (p && canAccessRequest(session, p.request)) {
      payment = p;
    }
  }

  if (
    !payment ||
    payment.provider !== "MANUAL" ||
    payment.status !== "PENDING" ||
    // من رفع إيصاله في الموعد يستطيع تصحيحه حتى لو انتهى الرابط أثناء المراجعة
    (payment.expiresAt < new Date() && !payment.receiptUploadedAt)
  ) {
    return { error: "طلب الدفع غير صالح أو انتهت صلاحيته." };
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const signatures = {
    "image/jpeg": bytes.length >= 3 &&
      bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff,
    "image/png": bytes.length >= 8 &&
      [137, 80, 78, 71, 13, 10, 26, 10].every((b, i) => bytes[i] === b),
    "image/webp": bytes.length >= 12 &&
      String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
      String.fromCharCode(...bytes.slice(8, 12)) === "WEBP",
  };

  if (!signatures[file.type as keyof typeof signatures]) {
    return { error: "محتوى الملف لا يطابق صيغة الصورة المسموحة." };
  }

  try {
    const extension =
      file.type === "image/png" ? "png" :
      file.type === "image/webp" ? "webp" : "jpg";

    const blob = await put(
      `payment-receipts/${payment.id}/${randomUUID()}.${extension}`,
      Buffer.from(bytes),
      {
        access: "private",
        contentType: file.type,
        addRandomSuffix: false,
      }
    );

    const updated = await db.payment.updateMany({
      where: {
        id: payment.id,
        provider: "MANUAL",
        status: "PENDING",
      },
      data: {
        receiptUrl: blob.pathname,
        receiptUploadedAt: new Date(),
      },
    });

    if (updated.count !== 1) {
      // لم يُربط الإيصال بأي دفعة، فلا نترك صورته في التخزين
      await del(blob.pathname).catch(() => console.error("[receipt-upload] تعذّر حذف إيصال غير مرتبط"));
      return { error: "تغيرت حالة الدفع. تواصل مع الإدارة." };
    }

    // الإيصال الجديد محفوظ، فنحذف الصورة التي حلّ محلها. إن فشل حذفها الآن فستُحذف مع الطلب
    if (payment.receiptUrl) {
      await del(payment.receiptUrl).catch(() => console.error("[receipt-upload] تعذّر حذف الإيصال المُستبدل"));
    }

    // الإيصال محفوظ الآن؛ فشل الإشعار لا يجب أن يظهر للزائر كفشل في الرفع
    await notify
      .adminReceiptUploaded(payment.request, formatMoney(payment.amountCents, payment.currency))
      .catch(() => console.error("[receipt-upload] تعذّر إشعار المشرف"));

    // تحديث الصفحة المفتوحة حتى تظهر حالة «قيد المراجعة» فورًا
    revalidatePath(token ? `/pay/${token}` : `/my/${payment.request.reference}/pay`);

    return { success: "تم رفع الإيصال، وفي انتظار مراجعة الإدارة." };
  } catch (error) {
    console.error("[receipt-upload]", error);
    return { error: "تعذّر حفظ الإيصال. حاول مرة أخرى." };
  }
}
