import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from "node:crypto";

/** رمز سري عشوائي (٢٥٦ بت) آمن للاستخدام في عنوان URL. */
export function newToken(bytes = 32): string {
  return randomBytes(bytes).toString("base64url");
}

/** بصمة SHA-256 — نخزّن البصمة فقط، لا الرمز نفسه. */
export function sha256(value: string): string {
  return createHash("sha256").update(value, "utf8").digest("hex");
}

export function hmacSha256(secret: string, value: string): string {
  return createHmac("sha256", secret).update(value, "utf8").digest("hex");
}

/** مقارنة ثابتة الزمن لسلاسل hex/نصية. */
export function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a, "utf8");
  const bb = Buffer.from(b, "utf8");
  if (ab.length !== bb.length) return false;
  return timingSafeEqual(ab, bb);
}

// حروف بدون التباس بصري (لا 0/O ولا 1/I/L)
const REF_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

/** رقم مرجعي للعرض فقط، مثل RQ-7K3M-9P2X. لا يمنح أي صلاحية. */
export function newReference(): string {
  const pick = (n: number) =>
    Array.from({ length: n }, () => REF_ALPHABET[randomInt(REF_ALPHABET.length)]).join("");
  return `RQ-${pick(4)}-${pick(4)}`;
}

export const REFERENCE_PATTERN = /^RQ-[2-9A-HJ-NP-Z]{4}-[2-9A-HJ-NP-Z]{4}$/;
