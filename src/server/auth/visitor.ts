import "server-only";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { newToken, sha256 } from "@/lib/crypto";

const SESSION_DAYS = 30;
const MAGIC_LINK_MINUTES = 20;

export function visitorCookieName() {
  return env.secureCookies() ? "__Host-tafseer_visitor" : "tafseer_visitor";
}

export async function getVisitorSession() {
  const jar = await cookies();
  const token = jar.get(visitorCookieName())?.value;
  if (!token) return null;
  const s = await db.visitorSession.findUnique({ where: { tokenHash: sha256(token) } });
  if (!s || s.expiresAt < new Date()) return null;
  return s;
}

/** يُستدعى فقط من Server Action أو Route Handler (لأنه يكتب كوكي). */
export async function ensureVisitorSession() {
  const existing = await getVisitorSession();
  if (existing) return existing;
  const token = newToken();
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86400 * 1000);
  const s = await db.visitorSession.create({ data: { tokenHash: sha256(token), expiresAt } });
  const jar = await cookies();
  jar.set(visitorCookieName(), token, {
    httpOnly: true,
    secure: env.secureCookies(),
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
  return s;
}

export async function endVisitorSession() {
  const jar = await cookies();
  const token = jar.get(visitorCookieName())?.value;
  if (token) await db.visitorSession.deleteMany({ where: { tokenHash: sha256(token) } });
  jar.delete(visitorCookieName());
}

export { canAccessRequest } from "@/lib/access";

// ---------- روابط الوصول الخاصة (لكل طلب) ----------

export async function issueAccessToken(requestId: string, days: number) {
  const token = newToken();
  await db.accessToken.create({
    data: {
      requestId,
      tokenHash: sha256(token),
      expiresAt: new Date(Date.now() + days * 86400 * 1000),
    },
  });
  return { token, url: `${env.appUrl()}/access/${token}` };
}

export async function resolveAccessToken(token: string) {
  if (!/^[A-Za-z0-9_-]{30,100}$/.test(token)) return null;
  const row = await db.accessToken.findUnique({ where: { tokenHash: sha256(token) } });
  if (!row || row.revokedAt || row.expiresAt < new Date()) return null;
  return row;
}

export async function grantRequestToSession(sessionId: string, requestId: string) {
  const s = await db.visitorSession.findUnique({ where: { id: sessionId } });
  if (!s || s.grantedRequestIds.includes(requestId)) return;
  await db.visitorSession.update({
    where: { id: sessionId },
    data: { grantedRequestIds: { push: requestId } },
  });
}

// ---------- الدخول بالبريد (رابط لمرة واحدة) ----------

export async function createMagicLink(email: string) {
  const token = newToken();
  await db.magicLink.create({
    data: {
      email,
      tokenHash: sha256(token),
      expiresAt: new Date(Date.now() + MAGIC_LINK_MINUTES * 60 * 1000),
    },
  });
  return `${env.appUrl()}/login/verify/${token}`;
}

/** يستهلك الرابط مرة واحدة فقط (تحديث ذرّي). */
export async function consumeMagicLink(token: string) {
  if (!/^[A-Za-z0-9_-]{30,100}$/.test(token)) return null;
  const tokenHash = sha256(token);
  const now = new Date();
  const res = await db.magicLink.updateMany({
    where: { tokenHash, usedAt: null, expiresAt: { gt: now } },
    data: { usedAt: now },
  });
  if (res.count !== 1) return null;
  const row = await db.magicLink.findUnique({ where: { tokenHash } });
  return row?.email ?? null;
}

export async function magicLinkIsUsable(token: string) {
  if (!/^[A-Za-z0-9_-]{30,100}$/.test(token)) return false;
  const row = await db.magicLink.findUnique({ where: { tokenHash: sha256(token) } });
  return Boolean(row && !row.usedAt && row.expiresAt > new Date());
}

/** بعد التحقق من البريد: جلسة جديدة (تدوير الرمز) مع الاحتفاظ بالطلبات الممنوحة سابقًا. */
export async function startVerifiedSession(email: string) {
  const old = await getVisitorSession();
  const token = newToken();
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86400 * 1000);
  await db.visitorSession.create({
    data: {
      tokenHash: sha256(token),
      verifiedEmail: email,
      grantedRequestIds: old?.grantedRequestIds ?? [],
      expiresAt,
    },
  });
  if (old) await db.visitorSession.delete({ where: { id: old.id } }).catch(() => undefined);
  const jar = await cookies();
  jar.set(visitorCookieName(), token, {
    httpOnly: true,
    secure: env.secureCookies(),
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}
