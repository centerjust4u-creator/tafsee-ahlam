import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { newToken, sha256 } from "@/lib/crypto";

const SESSION_HOURS = 12;
export const BCRYPT_COST = 12;

export function adminCookieName() {
  // __Host- يمنع تعديل الكوكي من نطاقات فرعية، ويتطلب HTTPS
  return env.secureCookies() ? "__Host-tafseer_admin" : "tafseer_admin";
}

// بصمة وهمية لمقارنة كلمة المرور حتى عند عدم وجود الحساب (توحيد زمن الاستجابة)
const DUMMY_HASH = "$2b$12$12KmLOmU/g1px528GYfN3ejJNA7aCDn7bOOQjSdn9qph7KHa1FYi6";

export async function hashPassword(password: string) {
  return bcrypt.hash(password, BCRYPT_COST);
}

export async function verifyAdminCredentials(email: string, password: string) {
  const admin = await db.admin.findUnique({ where: { email: email.trim().toLowerCase() } });
  const ok = await bcrypt.compare(password, admin?.passwordHash ?? DUMMY_HASH);
  return ok && admin ? admin : null;
}

export async function createAdminSession(adminId: string) {
  const token = newToken();
  const expiresAt = new Date(Date.now() + SESSION_HOURS * 3600 * 1000);
  await db.adminSession.create({ data: { adminId, tokenHash: sha256(token), expiresAt } });
  await db.admin.update({ where: { id: adminId }, data: { lastLoginAt: new Date() } });
  const jar = await cookies();
  jar.set(adminCookieName(), token, {
    httpOnly: true,
    secure: env.secureCookies(),
    sameSite: "strict",
    path: "/",
    expires: expiresAt,
  });
}

/** المشرف الحالي أو null. يتحقق من قاعدة البيانات في كل مرة (لا ثقة بالواجهة). */
export async function getAdmin() {
  const jar = await cookies();
  const token = jar.get(adminCookieName())?.value;
  if (!token) return null;
  const session = await db.adminSession.findUnique({
    where: { tokenHash: sha256(token) },
    include: { admin: { select: { id: true, email: true, name: true } } },
  });
  if (!session || session.expiresAt < new Date()) return null;
  return session.admin;
}

/** يُستدعى في بداية كل صفحة وإجراء إداري. */
export async function requireAdmin() {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  return admin;
}

/** يُنهي الجلسات على الأجهزة الأخرى ويُبقي هذه الجلسة. */
export async function endOtherAdminSessions(adminId: string) {
  const token = (await cookies()).get(adminCookieName())?.value ?? "";
  await db.adminSession.deleteMany({ where: { adminId, tokenHash: { not: sha256(token) } } });
}

export async function destroyAdminSession() {
  const jar = await cookies();
  const token = jar.get(adminCookieName())?.value;
  if (token) await db.adminSession.deleteMany({ where: { tokenHash: sha256(token) } });
  jar.delete(adminCookieName());
}
