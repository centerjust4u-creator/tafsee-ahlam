import "server-only";
import { Prisma, type RequestStatus } from "@prisma/client";
import { del, list, type ListBlobResult } from "@vercel/blob";
import { db } from "@/lib/db";
import { newReference } from "@/lib/crypto";
import type { DreamSubmission } from "@/lib/validation";
import { getSettings } from "@/server/settings";
import { issueAccessToken } from "@/server/auth/visitor";
import { notify } from "@/server/notify";
import { env } from "@/lib/env";

export async function createDreamRequest(data: DreamSubmission) {
  const service = await db.service.findUnique({ where: { slug: data.serviceSlug } });
  if (!service || !service.enabled || !service.accepting) {
    return { ok: false as const, error: "الخدمة المختارة غير متاحة حاليًا. اختر خدمة أخرى." };
  }

  // محاولة توليد رقم مرجعي فريد
  let created = null;
  for (let attempt = 0; attempt < 5 && !created; attempt++) {
    try {
      created = await db.dreamRequest.create({
        data: {
          reference: newReference(),
          name: data.name,
          contactMethod: data.contactMethod,
          email: data.email ?? null,
          whatsapp: data.whatsapp ?? null,
          title: data.title,
          description: data.description,
          context: data.context ?? null,
          serviceId: service.id,
          events: { create: { status: "RECEIVED" } },
        },
      });
    } catch (e) {
      if (!(e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002")) throw e;
    }
  }
  if (!created) throw new Error("تعذّر توليد رقم مرجعي");

  const settings = await getSettings();
  const access = await issueAccessToken(created.id, settings.links.accessLinkDays);

  await Promise.all([
    notify.visitorReceived(created, access.url),
    notify.adminNewDream(created, service.name),
  ]);

  return {
    ok: true as const,
    request: created,
    accessUrl: access.url,
    accessDays: settings.links.accessLinkDays,
    serviceName: service.name,
  };
}

/** تغيير الحالة مع تسجيل الحدث في الخط الزمني. */
export async function setRequestStatus(requestId: string, status: RequestStatus) {
  const current = await db.dreamRequest.findUniqueOrThrow({ where: { id: requestId } });
  if (current.status === status) return current;
  return db.$transaction(async (tx) => {
    const r = await tx.dreamRequest.update({ where: { id: requestId }, data: { status } });
    await tx.requestEvent.create({ data: { requestId, status } });
    return r;
  });
}

/**
 * حفظ مسودة لا يراها الزائر. يُرجع false إذا سُلّم التفسير من قبل:
 * النص المحفوظ هو نفسه ما يراه الزائر، فحفظ مسودة فوقه ينشرها فورًا.
 */
export async function saveInterpretationDraft(requestId: string, text: string) {
  const res = await db.dreamRequest.updateMany({
    where: { id: requestId, interpretationAt: null },
    data: { interpretation: text },
  });
  return res.count === 1;
}

/** حفظ التفسير وتسليمه للزائر (تحويل الحالة إلى "تم إرسال التفسير" وإشعاره). */
export async function deliverInterpretation(requestId: string, text: string) {
  const r = await db.dreamRequest.update({
    where: { id: requestId },
    data: { interpretation: text, interpretationAt: new Date() },
  });
  await setRequestStatus(requestId, "SENT");
  const settings = await getSettings();
  // رابط وصول جديد في البريد، حتى لو انتهت صلاحية الرابط الأول
  const access = await issueAccessToken(requestId, settings.links.accessLinkDays);
  await notify.visitorInterpretationReady(r, access.url);
  return { request: r, accessUrl: access.url };
}

/** يحذف كل صور الإيصالات المخزنة لدفعة واحدة، ومنها ما استُبدل بإيصال أحدث. */
async function deleteReceiptImages(paymentId: string) {
  let cursor: string | undefined;
  do {
    const page: ListBlobResult = await list({ prefix: `payment-receipts/${paymentId}/`, cursor });
    if (page.blobs.length) await del(page.blobs.map((b) => b.pathname));
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
}

/**
 * حذف نهائي للطلب وكل ما يرتبط به (روابط، مدفوعات، أحداث، صور الإيصالات).
 * الصور أولًا: إن فشل حذفها يبقى الطلب، فيمكن إعادة المحاولة بدل ترك صورة لا يشير إليها شيء.
 */
export async function deleteRequestPermanently(requestId: string) {
  const withReceipts = await db.payment.findMany({
    where: { requestId, receiptUrl: { not: null } },
    select: { id: true },
  });
  for (const p of withReceipts) await deleteReceiptImages(p.id);
  await db.dreamRequest.delete({ where: { id: requestId } });
}

export const appLink = (path: string) => `${env.appUrl()}${path}`;
