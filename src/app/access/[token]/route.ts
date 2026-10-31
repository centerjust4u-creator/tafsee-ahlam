import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { ensureVisitorSession, grantRequestToSession, resolveAccessToken } from "@/server/auth/visitor";
import { rateLimitByIp } from "@/server/ratelimit";

export const dynamic = "force-dynamic";

/**
 * يفتح رابط الوصول الخاص: يتحقق من الرمز ثم يمنح هذا المتصفح جلسة للطلب،
 * ويحوّل إلى صفحة الطلب بدون الرمز في العنوان.
 */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const base = env.appUrl();

  if (!(await rateLimitByIp("access", 30, 600))) {
    return NextResponse.redirect(`${base}/track?limited=1`, { status: 303 });
  }

  const row = await resolveAccessToken(token);
  if (!row) return NextResponse.redirect(`${base}/track?invalid=1`, { status: 303 });

  const request = await db.dreamRequest.findUnique({ where: { id: row.requestId }, select: { id: true, reference: true } });
  if (!request) return NextResponse.redirect(`${base}/track?invalid=1`, { status: 303 });

  const session = await ensureVisitorSession();
  await grantRequestToSession(session.id, request.id);

  const res = NextResponse.redirect(`${base}/my/${request.reference}`, { status: 303 });
  res.headers.set("Cache-Control", "no-store");
  res.headers.set("Referrer-Policy", "no-referrer");
  return res;
}
