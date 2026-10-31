import { NextResponse, type NextRequest } from "next/server";
import { env } from "@/lib/env";
import { verifyPaymobTransactionHmac } from "@/server/payments/paymob-hmac";
import { applyPaymobTransaction } from "@/server/payments/service";

export const dynamic = "force-dynamic";

/**
 * رد Paymob الموقّع (Transaction Processed Callback).
 * هذا هو المصدر الوحيد الذي يغيّر حالة دفع Paymob إلى "مدفوع" أو "فشل".
 */
export async function POST(req: NextRequest) {
  const secret = env.paymob().hmacSecret;
  if (!secret) return NextResponse.json({ ok: false }, { status: 503 });

  let body: unknown;
  try {
    const raw = await req.text();
    if (raw.length > 100_000) return NextResponse.json({ ok: false }, { status: 413 });
    body = JSON.parse(raw);
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const obj = (body as { obj?: unknown; type?: unknown })?.obj;
  const type = (body as { type?: unknown })?.type;
  if (!obj || typeof obj !== "object") return NextResponse.json({ ok: false }, { status: 400 });

  const hmac = req.nextUrl.searchParams.get("hmac");
  if (!verifyPaymobTransactionHmac(obj, hmac, secret)) {
    console.warn("[paymob] توقيع HMAC غير صالح — تم تجاهل الرد");
    return NextResponse.json({ ok: false }, { status: 401 });
  }

  if (type && type !== "TRANSACTION") return NextResponse.json({ ok: true, ignored: true });

  const result = await applyPaymobTransaction(obj as Record<string, unknown>);
  if (!result.ok) console.warn(`[paymob] لم يُطبَّق الرد: ${result.reason}`);
  // نُرجع 200 دائمًا بعد التحقق من التوقيع حتى لا يعيد Paymob المحاولة بلا نهاية
  return NextResponse.json({ ok: true });
}
