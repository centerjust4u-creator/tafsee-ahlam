import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * ترتيب الحقول الرسمي لحساب HMAC في Paymob لرد "Transaction Processed Callback".
 * المرجع: developers.paymob.com → Webhook Callbacks and HMAC → HMAC Transaction Callback
 */
export const PAYMOB_TXN_HMAC_FIELDS = [
  "amount_cents",
  "created_at",
  "currency",
  "error_occured",
  "has_parent_transaction",
  "id",
  "integration_id",
  "is_3d_secure",
  "is_auth",
  "is_capture",
  "is_refunded",
  "is_standalone_payment",
  "is_voided",
  "order.id",
  "owner",
  "pending",
  "source_data.pan",
  "source_data.sub_type",
  "source_data.type",
  "success",
] as const;

function pick(obj: unknown, path: string): unknown {
  return path.split(".").reduce<unknown>((acc, k) => (acc && typeof acc === "object" ? (acc as Record<string, unknown>)[k] : undefined), obj);
}

function str(v: unknown): string {
  if (v === undefined || v === null) return "";
  if (typeof v === "boolean") return v ? "true" : "false";
  return String(v);
}

export function computePaymobTransactionHmac(obj: unknown, secret: string): string {
  const concatenated = PAYMOB_TXN_HMAC_FIELDS.map((f) => str(pick(obj, f))).join("");
  return createHmac("sha512", secret).update(concatenated, "utf8").digest("hex");
}

export function verifyPaymobTransactionHmac(obj: unknown, receivedHmac: string | null, secret: string): boolean {
  if (!receivedHmac || !secret) return false;
  const expected = computePaymobTransactionHmac(obj, secret);
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(receivedHmac.trim().toLowerCase(), "utf8");
  return a.length === b.length && timingSafeEqual(a, b);
}

/** يحدد نتيجة المعاملة من بيانات Paymob بعد التحقق من التوقيع. */
export function paymobOutcome(obj: Record<string, unknown>): "PAID" | "FAILED" | "IGNORE" {
  const pending = obj.pending === true;
  if (pending) return "IGNORE";
  if (obj.is_voided === true || obj.is_refunded === true) return "IGNORE";
  if (obj.success === true) return "PAID";
  if (obj.success === false) return "FAILED";
  return "IGNORE";
}
