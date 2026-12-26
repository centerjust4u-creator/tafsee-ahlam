import "server-only";
import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import type { Prisma } from "@prisma/client";
import { z } from "zod";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { hmacSha256, safeEqual, sha256 } from "@/lib/crypto";
import { matchTotp, newBackupCodes, newTotpSecret, normalizeCode } from "@/lib/totp";
import { twoFactorKey } from "@/lib/two-factor-key";

/**
 * الدخول بخطوتين للمشرف. الحالة محفوظة في جدول Setting الموجود أصلًا،
 * حتى لا يحتاج التفعيل إلى ترحيل قاعدة بيانات (نسيان الترحيل كان سيمنع الدخول كله).
 */
const stateSchema = z.object({
  /** السر المفعّل (مشفّر)، أو null قبل التفعيل */
  secret: z.string().nullable(),
  /** سر جديد لم يُؤكَّد بعد */
  pending: z.string().nullable(),
  pendingUntil: z.number(),
  lastStep: z.number(),
  /** بصمات الرموز الاحتياطية المتبقية */
  backup: z.array(z.string()),
});
type State = z.infer<typeof stateSchema>;

const EMPTY: State = { secret: null, pending: null, pendingUntil: 0, lastStep: 0, backup: [] };
const SETUP_MINUTES = 15;
const LOGIN_MINUTES = 5;

// ---------------- التشفير ----------------

const cipherKey = () => Buffer.from(hkdfSync("sha256", env.appSecret(), "", "admin-two-factor", 32));

function encrypt(plain: Buffer, adminId: string): string {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", cipherKey(), iv);
  c.setAAD(Buffer.from(adminId));
  const body = Buffer.concat([c.update(plain), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), body]).toString("base64url");
}

/** null إذا تغيّر APP_SECRET. عندها تبقى الرموز الاحتياطية صالحة لأنها لا تعتمد عليه. */
function decrypt(value: string, adminId: string): Buffer | null {
  try {
    const raw = Buffer.from(value, "base64url");
    const d = createDecipheriv("aes-256-gcm", cipherKey(), raw.subarray(0, 12), { authTagLength: 16 });
    d.setAAD(Buffer.from(adminId));
    d.setAuthTag(raw.subarray(12, 28));
    return Buffer.concat([d.update(raw.subarray(28)), d.final()]);
  } catch {
    console.error("[two-factor] تعذّر فك تشفير السر. هل تغيّر APP_SECRET؟");
    return null;
  }
}

const backupHash = (adminId: string, code: string) => sha256(`${adminId}:${normalizeCode(code)}`);

// ---------------- الحالة ----------------

/** حالة تالفة تُوقف الدخول بخطأ بدل أن تُعامَل كأن الخطوة الثانية غير مفعّلة. */
const parseState = (value: unknown): State => stateSchema.parse(value);

export async function twoFactorStatus(adminId: string) {
  const row = await db.setting.findUnique({ where: { key: twoFactorKey(adminId) } });
  const s = row ? parseState(row.value) : EMPTY;
  return { enabled: s.secret !== null, backupLeft: s.backup.length };
}

/** تعديل الحالة مع قفل الصف، حتى لا يُستخدم الرمز نفسه مرتين في طلبين متزامنين. */
async function withState<T>(adminId: string, fn: (s: State) => { next?: State; result: T }): Promise<T> {
  const key = twoFactorKey(adminId);
  await db.setting.createMany({ data: [{ key, value: EMPTY as Prisma.InputJsonValue }], skipDuplicates: true });
  return db.$transaction(async (tx) => {
    const rows = await tx.$queryRaw<{ value: unknown }[]>`SELECT "value" FROM "Setting" WHERE "key" = ${key} FOR UPDATE`;
    const { next, result } = fn(parseState(rows[0]?.value));
    if (next) await tx.setting.update({ where: { key }, data: { value: next as Prisma.InputJsonValue } });
    return result;
  });
}

function check(s: State, adminId: string, input: string): State | null {
  if (!s.secret) return null;
  const code = normalizeCode(input);
  if (/^\d{6}$/.test(code)) {
    const secret = decrypt(s.secret, adminId);
    const step = secret && matchTotp(secret, code, s.lastStep);
    return step ? { ...s, lastStep: step } : null;
  }
  if (code.length !== 12) return null;
  const hash = backupHash(adminId, code);
  return s.backup.some((h) => safeEqual(h, hash)) ? { ...s, backup: s.backup.filter((h) => h !== hash) } : null;
}

/** يتحقق من رمز الهاتف أو رمز احتياطي ويستهلكه. */
export async function consumeTwoFactorCode(adminId: string, input: string): Promise<boolean> {
  return withState(adminId, (s) => {
    const next = check(s, adminId, input);
    return { next: next ?? undefined, result: next !== null };
  });
}

/** يبدأ الإعداد. الدخول لا يتغيّر حتى يُؤكَّد رمز صحيح من الهاتف. */
export async function beginTwoFactor(adminId: string): Promise<Buffer | null> {
  const secret = newTotpSecret();
  return withState(adminId, (s) =>
    s.secret
      ? { result: null }
      : { next: { ...s, pending: encrypt(secret, adminId), pendingUntil: Date.now() + SETUP_MINUTES * 60_000 }, result: secret },
  );
}

export async function confirmTwoFactor(adminId: string, input: string): Promise<{ codes: string[] } | "expired" | "wrong"> {
  const codes = newBackupCodes();
  return withState<{ codes: string[] } | "expired" | "wrong">(adminId, (s) => {
    const secret = !s.secret && s.pending && s.pendingUntil > Date.now() ? decrypt(s.pending, adminId) : null;
    if (!secret) return { result: "expired" };
    const step = matchTotp(secret, normalizeCode(input), 0);
    if (!step) return { result: "wrong" };
    return {
      next: { secret: s.pending, pending: null, pendingUntil: 0, lastStep: step, backup: codes.map((c) => backupHash(adminId, c)) },
      result: { codes },
    };
  });
}

export async function replaceBackupCodes(adminId: string, input: string): Promise<string[] | null> {
  const codes = newBackupCodes();
  return withState(adminId, (s) => {
    const next = check(s, adminId, input);
    return next ? { next: { ...next, backup: codes.map((c) => backupHash(adminId, c)) }, result: codes } : { result: null };
  });
}

export async function disableTwoFactor(adminId: string, input: string): Promise<boolean> {
  return withState(adminId, (s) => (check(s, adminId, input) ? { next: EMPTY, result: true } : { result: false }));
}

// ---------------- بين كلمة المرور والرمز ----------------

const loginCookie = () => (env.secureCookies() ? "__Host-tafseer_admin_step" : "tafseer_admin_step");

/** التوقيع يشمل بصمة كلمة المرور، فتغييرها يُبطل أي دخول لم يكتمل. */
const sign = (adminId: string, until: string, passwordHash: string) =>
  hmacSha256(env.appSecret(), `admin-step:${adminId}:${until}:${passwordHash}`);

/** كلمة المرور صحيحة والرمز مطلوب. هذا الكوكي لا يفتح أي صفحة إدارية. */
export async function rememberPasswordStep(admin: { id: string; passwordHash: string }) {
  const until = String(Date.now() + LOGIN_MINUTES * 60_000);
  (await cookies()).set(loginCookie(), `${admin.id}.${until}.${sign(admin.id, until, admin.passwordHash)}`, {
    httpOnly: true,
    secure: env.secureCookies(),
    sameSite: "strict",
    path: "/",
    maxAge: LOGIN_MINUTES * 60,
  });
}

export async function adminAwaitingCode(): Promise<string | null> {
  const [id, until, mac] = ((await cookies()).get(loginCookie())?.value ?? "").split(".");
  if (!id || !until || !mac || !(Number(until) > Date.now())) return null;
  const admin = await db.admin.findUnique({ where: { id }, select: { passwordHash: true } });
  return admin && safeEqual(mac, sign(id, until, admin.passwordHash)) ? id : null;
}

export async function forgetPasswordStep() {
  (await cookies()).delete({ name: loginCookie(), path: "/", secure: env.secureCookies() });
}
