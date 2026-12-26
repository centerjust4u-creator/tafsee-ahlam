"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { RequestStatus } from "@prisma/client";
import { db } from "@/lib/db";
import { paymobConfigured } from "@/lib/env";
import { parsePounds } from "@/lib/money";
import { REQUEST_STATUS_ORDER } from "@/lib/status";
import { emailSchema, fieldErrors, formToObject, serviceUpdateSchema } from "@/lib/validation";
import {
  createAdminSession,
  destroyAdminSession,
  requireAdmin,
  verifyAdminCredentials,
} from "@/server/auth/admin";
import { rememberPasswordStep, twoFactorStatus } from "@/server/auth/two-factor";
import { issueAccessToken } from "@/server/auth/visitor";
import { rateLimit, rateLimitByIp } from "@/server/ratelimit";
import { deleteRequestPermanently, deliverInterpretation, saveInterpretationDraft, setRequestStatus } from "@/server/requests";
import { cancelPayment, createPaymentRequest, markPaymentPaid } from "@/server/payments/service";
import { getSettings, saveSettingsSection, settingsSchema } from "@/server/settings";

export type AdminState = {
  ok?: boolean;
  error?: string;
  message?: string;
  fields?: Record<string, string>;
  /** رابط يُعرض مرة واحدة فقط (رابط دفع أو وصول) */
  link?: string;
  /** قيم يُعاد ملؤها في النموذج بعد الخطأ */
  values?: Record<string, string>;
};

// ---------------- الدخول ----------------

export async function adminLogin(_prev: AdminState, fd: FormData): Promise<AdminState> {
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const password = String(fd.get("password") ?? "");
  const generic = "البريد أو كلمة المرور غير صحيحة.";
  const values = { email: email.slice(0, 254) };

  const ipOk = await rateLimitByIp("admin-login", 10, 900);
  const emailOk = email ? await rateLimit("admin-login-email", email, 8, 900) : true;
  if (!ipOk || !emailOk) return { error: "محاولات كثيرة. انتظر ١٥ دقيقة ثم حاول مرة أخرى.", values };

  if (!emailSchema.safeParse(email).success || password.length < 1 || password.length > 200) return { error: generic, values };
  const admin = await verifyAdminCredentials(email, password);
  if (!admin) return { error: generic, values };

  if ((await twoFactorStatus(admin.id)).enabled) {
    await rememberPasswordStep(admin);
    redirect("/admin/login");
  }
  await createAdminSession(admin.id);
  redirect("/admin");
}

export async function adminLogout() {
  await destroyAdminSession();
  redirect("/admin/login");
}

// ---------------- الطلبات ----------------

const idSchema = z.string().min(10).max(40).regex(/^[a-z0-9]+$/);

export async function updateRequestStatus(fd: FormData) {
  await requireAdmin();
  const id = idSchema.parse(fd.get("id"));
  const status = z.enum(REQUEST_STATUS_ORDER as [RequestStatus, ...RequestStatus[]]).parse(fd.get("status"));
  await setRequestStatus(id, status);
  revalidatePath(`/admin/requests/${id}`);
}

export async function saveAdminNote(fd: FormData) {
  await requireAdmin();
  const id = idSchema.parse(fd.get("id"));
  const note = String(fd.get("note") ?? "").slice(0, 4000);
  await db.dreamRequest.update({ where: { id }, data: { adminNote: note || null } });
  revalidatePath(`/admin/requests/${id}`);
}

export async function saveInterpretationAction(_prev: AdminState, fd: FormData): Promise<AdminState> {
  await requireAdmin();
  const id = idSchema.parse(fd.get("id"));
  const text = String(fd.get("interpretation") ?? "").trim();
  const deliver = fd.get("intent") === "deliver";
  if (text.length > 20000) return { error: "التفسير طويل جدًا (٢٠٠٠٠ حرف كحد أقصى)." };
  if (deliver && text.length < 20) return { error: "اكتب التفسير قبل تسليمه (٢٠ حرفًا على الأقل)." };

  if (!deliver) {
    const saved = await saveInterpretationDraft(id, text);
    if (!saved) {
      return { error: "لم تُحفظ المسودة: التفسير سُلّم بالفعل، وأي حفظ سيظهر للزائر فورًا. استخدم «تحديث التفسير المُسلَّم» عندما يصبح النص جاهزًا." };
    }
    revalidatePath(`/admin/requests/${id}`);
    return { ok: true, message: "حُفظت المسودة. لن يراها الزائر قبل التسليم." };
  }

  const res = await deliverInterpretation(id, text);
  revalidatePath(`/admin/requests/${id}`);
  return {
    ok: true,
    message: res.request.email
      ? "سُلّم التفسير وأُرسل إشعار بالبريد للزائر. للمتابعة عبر واتساب، أرسل له الرابط الخاص أدناه."
      : "سُلّم التفسير. الزائر تواصل عبر واتساب فقط، فأرسل له الرابط الخاص أدناه.",
    link: res.accessUrl,
  };
}

export async function newAccessLink(_prev: AdminState, fd: FormData): Promise<AdminState> {
  await requireAdmin();
  const id = idSchema.parse(fd.get("id"));
  const s = await getSettings();
  const { url } = await issueAccessToken(id, s.links.accessLinkDays);
  return { ok: true, message: `رابط وصول جديد صالح لمدة ${s.links.accessLinkDays} يومًا. انسخه الآن، فلن يظهر مرة أخرى.`, link: url };
}

export async function revokeAccessLinks(fd: FormData) {
  await requireAdmin();
  const id = idSchema.parse(fd.get("id"));
  await db.accessToken.updateMany({ where: { requestId: id, revokedAt: null }, data: { revokedAt: new Date() } });
  // إزالة الطلب من كل جلسات الزوار التي فُتحت بروابط
  await db.$executeRaw`UPDATE "VisitorSession" SET "grantedRequestIds" = array_remove("grantedRequestIds", ${id})`;
  revalidatePath(`/admin/requests/${id}`);
}

export async function deleteRequestAction(_prev: AdminState, fd: FormData): Promise<AdminState> {
  await requireAdmin();
  const id = idSchema.parse(fd.get("id"));
  const confirm = String(fd.get("confirm") ?? "").trim().toUpperCase();
  const r = await db.dreamRequest.findUnique({ where: { id }, select: { reference: true } });
  if (!r) return { error: "الطلب غير موجود." };
  if (confirm !== r.reference) return { error: "اكتب الرقم المرجعي كما هو لتأكيد الحذف." };
  try {
    await deleteRequestPermanently(id);
  } catch (e) {
    console.error("[delete-request]", e instanceof Error ? e.message : "");
    return { error: "لم يكتمل الحذف، والطلب ما زال موجودًا. حاول مرة أخرى بعد قليل." };
  }
  await db.$executeRaw`UPDATE "VisitorSession" SET "grantedRequestIds" = array_remove("grantedRequestIds", ${id})`;
  redirect("/admin/requests?deleted=1");
}

// ---------------- الدفع ----------------

export async function createPaymentAction(_prev: AdminState, fd: FormData): Promise<AdminState> {
  await requireAdmin();
  const id = idSchema.parse(fd.get("id"));
  const provider = fd.get("provider") === "MANUAL" ? "MANUAL" : "EXTERNAL";
  const amountCents = parsePounds(String(fd.get("amount") ?? ""));
  const values = { amount: String(fd.get("amount") ?? ""), externalUrl: String(fd.get("externalUrl") ?? "") };
  if (!amountCents || amountCents <= 0) return { error: "اكتب مبلغًا صحيحًا بالجنيه (مثال: 150).", values };
 
  try {
    const { url } = await createPaymentRequest({
      requestId: id,
      provider,
      amountCents,
     externalUrl: provider === "EXTERNAL" ? String(fd.get("externalUrl") ?? "").trim() || undefined : undefined,
    });
    revalidatePath(`/admin/requests/${id}`);
    return {
      ok: true,
      message: "أُنشئ رابط الدفع وأُلغي أي رابط سابق قيد الانتظار. أُرسل إشعار بالبريد إن وُجد. انسخ الرابط الآن لإرساله عبر واتساب، فلن يظهر مرة أخرى.",
      link: url,
    };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "تعذّر إنشاء رابط الدفع.", values };
  }
}

export async function cancelPaymentAction(fd: FormData) {
  await requireAdmin();
  const pid = idSchema.parse(fd.get("paymentId"));
  const p = await db.payment.findUnique({ where: { id: pid }, select: { requestId: true } });
  await cancelPayment(pid);
  if (p) revalidatePath(`/admin/requests/${p.requestId}`);
  revalidatePath("/admin/payments");
}

/** تأكيد يدوي — فقط لروابط الدفع الخارجية، بعد أن يتحقق المشرف بنفسه من وصول المبلغ لدى المزوّد. */
export async function markExternalPaidAction(_prev: AdminState, fd: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  const pid = idSchema.parse(fd.get("paymentId"));
  if (fd.get("verified") !== "on") return { error: "أكّد أنك تحققت من وصول المبلغ في حسابك لدى مزوّد الدفع." };
  const p = await db.payment.findUnique({ where: { id: pid } });
  if (!p) return { error: "عملية الدفع غير موجودة." };
  if (p.provider !== "EXTERNAL" && p.provider !== "MANUAL") {
  return { error: "طريقة الدفع دي لا تسمح بالتأكيد اليدوي." };
}
  if (p.status !== "PENDING") {
  return { error: "لا يمكن تأكيد دفعة ليست قيد الانتظار." };
}

// إيصال مرفوع يعني أن الزائر حوّل في الموعد، فلا يمنع انتهاء الرابط تأكيد دفعته
if (p.expiresAt < new Date() && !(p.provider === "MANUAL" && p.receiptUploadedAt)) {
  return { error: "انتهت صلاحية رابط الدفع. أنشئ رابطًا جديدًا." };
}
  if (p.provider === "MANUAL" && (!p.receiptUrl || !p.receiptUploadedAt)) {
  return { error: "لا يمكن تأكيد الدفع اليدوي قبل رفع إيصال التحويل." };
}
  const done = await markPaymentPaid(p, `admin:${admin.id}`);
  revalidatePath(`/admin/requests/${p.requestId}`);
  revalidatePath("/admin/payments");
  return done ? { ok: true, message: "سُجّل الدفع كمدفوع، وانتقل الطلب إلى «جاري إعداد التفسير»." } : { error: "لا يمكن تأكيد هذه العملية (قد تكون ملغاة أو مدفوعة مسبقًا)." };
}

// ---------------- الخدمات ----------------

export async function updateServiceAction(_prev: AdminState, fd: FormData): Promise<AdminState> {
  await requireAdmin();
  const raw = formToObject(fd);
  const parsed = serviceUpdateSchema.safeParse({ ...raw, enabled: raw.enabled === "on", accepting: raw.accepting === "on" });
  if (!parsed.success) return { error: "راجع الحقول.", fields: fieldErrors(parsed.error) };
  const priceCents = parsePounds(parsed.data.price || "0");
  if (priceCents === null) return { error: "السعر غير صحيح.", fields: { price: "اكتب السعر بالجنيه، مثال: 150 أو 0 للمجاني." } };
  await db.service.update({
    where: { id: parsed.data.id },
    data: {
      name: parsed.data.name,
      description: parsed.data.description,
      priceCents,
      responseTime: parsed.data.responseTime,
      sortOrder: parsed.data.sortOrder,
      enabled: parsed.data.enabled,
      accepting: parsed.data.accepting,
    },
  });
  revalidatePath("/admin/services");
  revalidatePath("/");
  return { ok: true, message: "حُفظت الخدمة." };
}

// ---------------- الرسائل ----------------

export async function toggleMessageHandled(fd: FormData) {
  await requireAdmin();
  const id = idSchema.parse(fd.get("id"));
  const m = await db.contactMessage.findUnique({ where: { id }, select: { handled: true } });
  if (m) await db.contactMessage.update({ where: { id }, data: { handled: !m.handled } });
  revalidatePath("/admin/messages");
}

export async function deleteMessage(fd: FormData) {
  await requireAdmin();
  const id = idSchema.parse(fd.get("id"));
  await db.contactMessage.delete({ where: { id } }).catch(() => undefined);
  revalidatePath("/admin/messages");
}

// ---------------- الإعدادات ----------------

export async function saveSettingsAction(_prev: AdminState, fd: FormData): Promise<AdminState> {
  await requireAdmin();
  const section = String(fd.get("section"));
  const raw = formToObject(fd);
  try {
    if (section === "content") {
      await saveSettingsSection("content", settingsSchema.shape.content.parse({
        heroHeadline: raw.heroHeadline?.trim(),
        heroSubtitle: raw.heroSubtitle?.trim(),
        announcement: raw.announcement?.trim() ?? "",
      }));
    } else if (section === "contact") {
      const number = (raw.whatsappNumber ?? "").replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/\D/g, "");
      if (number && !/^\d{8,15}$/.test(number)) return { error: "رقم واتساب بالصيغة الدولية بدون +، مثال: 201012345678" };
      const email = (raw.supportEmail ?? "").trim();
      if (email && !emailSchema.safeParse(email).success) return { error: "بريد الدعم غير صحيح." };
      await saveSettingsSection("contact", { whatsappNumber: number, supportEmail: email });
      } else if (section === "manualPayment") {
      const vodafoneCashNumber = String(raw.vodafoneCashNumber ?? "").trim();
      const instapayNumber = vodafoneCashNumber;

      if (
        (vodafoneCashNumber && !/^01[0125]\d{8}$/.test(vodafoneCashNumber)) ||
        (instapayNumber && !/^01[0125]\d{8}$/.test(instapayNumber))
      ) {
        return { error: "اكتب رقم موبايل مصري صحيح مكوّن من 11 رقمًا." };
      }

      await saveSettingsSection("manualPayment", {
        vodafoneCashNumber,
        instapayNumber,
      });
    } else if (section === "notifications") {
      const adminEmail = (raw.adminEmail ?? "").trim();
      if (adminEmail && !emailSchema.safeParse(adminEmail).success) return { error: "بريد المشرف غير صحيح." };
      await saveSettingsSection("notifications", {
        adminEmail,
        adminNewDream: raw.adminNewDream === "on",
        adminReceiptUploaded: raw.adminReceiptUploaded === "on",
        adminPaymentVerified: raw.adminPaymentVerified === "on",
        adminSupportMessage: raw.adminSupportMessage === "on",
        visitorReceived: raw.visitorReceived === "on",
        visitorPaymentRequired: raw.visitorPaymentRequired === "on",
        visitorInterpretationReady: raw.visitorInterpretationReady === "on",
      });
    } else if (section === "links") {
      await saveSettingsSection("links", settingsSchema.shape.links.parse({
        accessLinkDays: Number(raw.accessLinkDays),
        paymentLinkDays: Number(raw.paymentLinkDays),
      }));
    } else {
      return { error: "قسم غير معروف." };
    }
  } catch {
    return { error: "قيم غير صالحة. راجع الحقول." };
  }
  revalidatePath("/", "layout");
  return { ok: true, message: "حُفظت الإعدادات." };
}
