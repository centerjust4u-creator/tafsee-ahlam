"use server";

import { redirect } from "next/navigation";
import qrcode from "qrcode-generator";
import { db } from "@/lib/db";
import { base32, otpauthUrl } from "@/lib/totp";
import { createAdminSession, endOtherAdminSessions, requireAdmin, verifyAdminCredentials } from "@/server/auth/admin";
import {
  adminAwaitingCode,
  beginTwoFactor,
  confirmTwoFactor,
  consumeTwoFactorCode,
  disableTwoFactor,
  forgetPasswordStep,
  replaceBackupCodes,
} from "@/server/auth/two-factor";
import { rateLimit } from "@/server/ratelimit";

export type TwoFactorState = {
  error?: string;
  /** رمز QR كمسار SVG، والمفتاح للكتابة اليدوية. يظهران أثناء الإعداد فقط. */
  setup?: { path: string; size: number; key: string; url: string };
  /** تُعرض مرة واحدة فقط */
  codes?: string[];
  disabled?: boolean;
};

const TOO_MANY = "محاولات كثيرة. انتظر ١٥ دقيقة ثم حاول مرة أخرى.";
const WRONG = "الرمز غير صحيح أو استُخدم من قبل. انتظر رمزًا جديدًا في التطبيق ثم حاول.";
const text = (fd: FormData, name: string) => String(fd.get(name) ?? "").slice(0, 200);

// ---------------- الدخول ----------------

export async function submitLoginCode(_prev: TwoFactorState, fd: FormData): Promise<TwoFactorState> {
  const adminId = await adminAwaitingCode();
  if (!adminId) {
    await forgetPasswordStep();
    redirect("/admin/login?expired=1");
  }
  if (!(await rateLimit("admin-code", adminId, 8, 900))) return { error: TOO_MANY };
  if (!(await consumeTwoFactorCode(adminId, text(fd, "code")))) return { error: WRONG };
  await forgetPasswordStep();
  await createAdminSession(adminId);
  redirect("/admin");
}

export async function restartLogin() {
  await forgetPasswordStep();
  redirect("/admin/login");
}

// ---------------- الإعداد من لوحة الإدارة ----------------

/** كلمة المرور مطلوبة لكل تغيير، حتى لا تكفي جلسة مفتوحة على جهاز متروك. */
async function confirmPassword(fd: FormData) {
  const admin = await requireAdmin();
  if (!(await rateLimit("admin-security", admin.id, 10, 900))) return { admin, error: TOO_MANY };
  const ok = await verifyAdminCredentials(admin.email, text(fd, "password"));
  return { admin, error: ok ? undefined : "كلمة المرور غير صحيحة." };
}

export async function startTwoFactorAction(_prev: TwoFactorState, fd: FormData): Promise<TwoFactorState> {
  const { admin, error } = await confirmPassword(fd);
  if (error) return { error };
  const secret = await beginTwoFactor(admin.id);
  if (!secret) return { error: "الدخول بخطوتين مفعّل بالفعل. حدّث الصفحة." };

  const url = otpauthUrl(secret, admin.email);
  const qr = qrcode(0, "M");
  qr.addData(url);
  qr.make();
  const size = qr.getModuleCount();
  let path = "";
  for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) if (qr.isDark(r, c)) path += `M${c} ${r}h1v1h-1z`;
  return { setup: { path, size, url, key: base32(secret).replace(/(.{4})(?=.)/g, "$1 ") } };
}

export async function confirmTwoFactorAction(_prev: TwoFactorState, fd: FormData): Promise<TwoFactorState> {
  const admin = await requireAdmin();
  if (!(await rateLimit("admin-security", admin.id, 10, 900))) return { error: TOO_MANY };
  const result = await confirmTwoFactor(admin.id, text(fd, "code"));
  if (result === "expired") return { error: "انتهت مهلة الإعداد. حدّث الصفحة وابدأ من جديد." };
  if (result === "wrong") return { error: "الرمز غير صحيح. تأكد أن ساعة هاتفك مضبوطة تلقائيًا، ثم اكتب الرمز الظاهر الآن." };
  await endOtherAdminSessions(admin.id);
  return { codes: result.codes };
}

export async function newBackupCodesAction(_prev: TwoFactorState, fd: FormData): Promise<TwoFactorState> {
  const { admin, error } = await confirmPassword(fd);
  if (error) return { error };
  const codes = await replaceBackupCodes(admin.id, text(fd, "code"));
  return codes ? { codes } : { error: WRONG };
}

export async function disableTwoFactorAction(_prev: TwoFactorState, fd: FormData): Promise<TwoFactorState> {
  const { admin, error } = await confirmPassword(fd);
  if (error) return { error };
  return (await disableTwoFactor(admin.id, text(fd, "code"))) ? { disabled: true } : { error: WRONG };
}
