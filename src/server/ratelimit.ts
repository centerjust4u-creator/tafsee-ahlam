import "server-only";
import { headers } from "next/headers";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { hmacSha256 } from "@/lib/crypto";

/** عنوان IP الزائر كما يمرّره الخادم الوكيل (Vercel / Nginx). لا يُخزَّن أبدًا كنص صريح. */
export async function clientIp(): Promise<string> {
  const h = await headers();
  const fwd = h.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return h.get("x-real-ip")?.trim() || "unknown";
}

/**
 * تحديد معدل بنافذة زمنية ثابتة، مخزَّن في قاعدة البيانات حتى يعمل مع عدة نسخ من الخادم.
 * يُرجع true إذا كان الطلب مسموحًا.
 */
export async function rateLimit(bucket: string, identifier: string, limit: number, windowSec: number) {
  const key = hmacSha256(env.appSecret(), `${bucket}:${identifier}`);
  const now = new Date();
  const windowStartCutoff = new Date(now.getTime() - windowSec * 1000);

  // عملية ذرّية: إنشاء أو زيادة أو إعادة ضبط النافذة المنتهية
  const rows = await db.$queryRaw<{ count: number }[]>`
    INSERT INTO "RateLimit" ("key", "count", "windowStart")
    VALUES (${key}, 1, ${now})
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE WHEN "RateLimit"."windowStart" < ${windowStartCutoff} THEN 1 ELSE "RateLimit"."count" + 1 END,
      "windowStart" = CASE WHEN "RateLimit"."windowStart" < ${windowStartCutoff} THEN ${now} ELSE "RateLimit"."windowStart" END
    RETURNING "count"
  `;
  return (rows[0]?.count ?? 1) <= limit;
}

export async function rateLimitByIp(bucket: string, limit: number, windowSec: number) {
  return rateLimit(bucket, await clientIp(), limit, windowSec);
}
