import "server-only";
import { Prisma, type RequestStatus } from "@prisma/client";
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

/** حفظ التفسير، واختياريًا تسليمه للزائر (تحويل الحالة إلى "تم إرسال التفسير" وإشعاره). */
export async function saveInterpretation(requestId: string, text: string, deliver: boolean) {
  const r = await db.dreamRequest.update({
    where: { id: requestId },
    data: { interpretation: text, ...(deliver ? { interpretationAt: new Date() } : {}) },
  });
  if (deliver) {
    await setRequestStatus(requestId, "SENT");
    const settings = await getSettings();
    // رابط وصول جديد في البريد، حتى لو انتهت صلاحية الرابط الأول
    const access = await issueAccessToken(requestId, settings.links.accessLinkDays);
    await notify.visitorInterpretationReady(r, access.url);
    return { request: r, accessUrl: access.url };
  }
  return { request: r, accessUrl: null };
}

/** حذف نهائي للطلب وكل ما يرتبط به (روابط، مدفوعات، أحداث). */
export async function deleteRequestPermanently(requestId: string) {
  await db.dreamRequest.delete({ where: { id: requestId } });
}

export const appLink = (path: string) => `${env.appUrl()}${path}`;
