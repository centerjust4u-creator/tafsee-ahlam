"use server";

import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import {
  contactSchema,
  dreamSubmissionSchema,
  emailSchema,
  fieldErrors,
  formToObject,
} from "@/lib/validation";
import { rateLimitByIp, rateLimit } from "@/server/ratelimit";
import { createDreamRequest } from "@/server/requests";
import {
  consumeMagicLink,
  createMagicLink,
  endVisitorSession,
  ensureVisitorSession,
  grantRequestToSession,
  startVerifiedSession,
} from "@/server/auth/visitor";
import { notify } from "@/server/notify";

export type FormState = {
  ok?: boolean;
  error?: string;
  fields?: Record<string, string>;
  values?: Record<string, string>;
};

export type SubmitState = FormState & {
  result?: { reference: string; accessUrl: string; accessDays: number; serviceName: string; hasEmail: boolean };
};

/** فخ الروبوتات: حقل مخفي يجب أن يبقى فارغًا. */
function isBot(fd: FormData) {
  const trap = fd.get("website");
  return typeof trap === "string" && trap.length > 0;
}

/** إرجاع القيم المُدخلة (بدون حقول مخفية) لإعادة تعبئة النموذج عند الخطأ. */
function echo(raw: Record<string, string>) {
  const { website: _w, ...rest } = raw;
  return rest;
}

export async function submitDream(_prev: SubmitState, fd: FormData): Promise<SubmitState> {
  const raw = formToObject(fd);
  if (isBot(fd)) return { ok: false, error: "تعذّر إرسال الطلب." };

  const parsed = dreamSubmissionSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: "راجع الحقول المظللة بالأحمر.", fields: fieldErrors(parsed.error), values: echo(raw) };
  }

  // بعد فحص الحقول: أخطاء الكتابة لا تُحسب من الحد، فلا يُمنع زائر يصحّح نموذجه
  if (!(await rateLimitByIp("submit", 5, 3600))) {
    return { ok: false, error: "أرسلت عددًا كبيرًا من الطلبات خلال وقت قصير. حاول مرة أخرى بعد ساعة.", values: echo(raw) };
  }

  const res = await createDreamRequest(parsed.data);
  if (!res.ok) return { ok: false, error: res.error, fields: { serviceSlug: res.error }, values: echo(raw) };

  // نمنح هذا المتصفح الوصول إلى الطلب مباشرة
  const session = await ensureVisitorSession();
  await grantRequestToSession(session.id, res.request.id);

  return {
    ok: true,
    result: {
      reference: res.request.reference,
      accessUrl: res.accessUrl,
      accessDays: res.accessDays,
      serviceName: res.serviceName,
      hasEmail: Boolean(res.request.email),
    },
  };
}

export async function sendContactMessage(_prev: FormState, fd: FormData): Promise<FormState> {
  const raw = formToObject(fd);
  if (isBot(fd)) return { ok: true };
  const parsed = contactSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: "راجع الحقول المظللة بالأحمر.", fields: fieldErrors(parsed.error), values: echo(raw) };
  }
  if (!(await rateLimitByIp("contact", 5, 3600))) {
    return { ok: false, error: "أرسلت رسائل كثيرة خلال وقت قصير. حاول مرة أخرى لاحقًا.", values: echo(raw) };
  }
  await db.contactMessage.create({
    data: {
      kind: parsed.data.kind,
      name: parsed.data.name,
      contact: parsed.data.contact,
      message: parsed.data.message,
      reference: parsed.data.reference?.toUpperCase() ?? null,
    },
  });
  await notify.adminSupportMessage(parsed.data.kind);
  return { ok: true };
}

/**
 * طلب رابط دخول بالبريد. الرد واحد دائمًا سواء وُجد البريد أم لا،
 * حتى لا يكشف الموقع من أرسل رؤيا ومن لم يرسل.
 */
export async function requestLoginLink(_prev: FormState, fd: FormData): Promise<FormState> {
  const raw = formToObject(fd);
  if (isBot(fd)) return { ok: true };
  const parsed = emailSchema.safeParse(raw.email ?? "");
  if (!parsed.success) return { ok: false, fields: { email: "اكتب بريدًا إلكترونيًا صحيحًا." }, values: echo(raw) };
  const email = parsed.data;

  const allowed =
    (await rateLimitByIp("magic-ip", 10, 3600)) && (await rateLimit("magic-email", email, 3, 3600));
  if (!allowed) return { ok: true }; // نفس الرد، بدون إرسال

  const hasRequests = await db.dreamRequest.count({ where: { email } });
  if (hasRequests > 0) {
    const url = await createMagicLink(email);
    await notify.magicLink(email, url);
  }
  return { ok: true };
}

/** تأكيد رابط الدخول (زر في الصفحة، حتى لا تستهلكه برامج فحص الروابط في البريد). */
export async function confirmMagicLink(fd: FormData) {
  const token = String(fd.get("token") ?? "");
  const email = await consumeMagicLink(token);
  if (!email) redirect("/track?expired=1");
  await startVerifiedSession(email);
  redirect("/my");
}

export async function signOutVisitor() {
  await endVisitorSession();
  redirect("/");
}
