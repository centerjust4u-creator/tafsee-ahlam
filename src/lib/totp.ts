import { createHmac, randomBytes, randomInt } from "node:crypto";
import { safeEqual } from "./crypto";

// رموز تطبيقات المصادقة (RFC 6238): SHA-1، ستة أرقام، كل ٣٠ ثانية — الإعداد الذي تدعمه كل التطبيقات.
const STEP_SECONDS = 30;
const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

export function base32(buf: Buffer): string {
  let bits = 0;
  let value = 0;
  let out = "";
  for (const byte of buf) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      out += B32[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
    value &= (1 << bits) - 1;
  }
  if (bits > 0) out += B32[(value << (5 - bits)) & 31];
  return out;
}

export function newTotpSecret(): Buffer {
  return randomBytes(20);
}

export function totpAt(secret: Buffer, step: number): string {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(step));
  const mac = createHmac("sha1", secret).update(counter).digest();
  const offset = mac[mac.length - 1] & 15;
  return String((mac.readUInt32BE(offset) & 0x7fffffff) % 1_000_000).padStart(6, "0");
}

export function currentStep(now = Date.now()): number {
  return Math.floor(now / 1000 / STEP_SECONDS);
}

/**
 * يُرجع رقم الخطوة المطابقة أو null. يسمح بفرق ٣٠ ثانية في ساعة الهاتف،
 * ويرفض أي خطوة استُخدمت من قبل (lastStep) حتى لا يُعاد استخدام رمز شوهد.
 */
export function matchTotp(secret: Buffer, code: string, lastStep: number, now = Date.now()): number | null {
  const step = currentStep(now);
  for (const s of [step, step - 1, step + 1]) {
    if (s > lastStep && safeEqual(totpAt(secret, s), code)) return s;
  }
  return null;
}

export function otpauthUrl(secret: Buffer, account: string): string {
  const issuer = "Tafseer Ahlam";
  return `otpauth://totp/${encodeURIComponent(issuer)}:${encodeURIComponent(account)}?secret=${base32(secret)}&issuer=${encodeURIComponent(issuer)}`;
}

// حروف بدون التباس بصري (لا 0/O ولا 1/I/L)
const BACKUP_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

/** رموز احتياطية، كل رمز يعمل مرة واحدة، مثل 7K3M-9P2X-HD4T. */
export function newBackupCodes(count = 10): string[] {
  const group = () => Array.from({ length: 4 }, () => BACKUP_ALPHABET[randomInt(BACKUP_ALPHABET.length)]).join("");
  return Array.from({ length: count }, () => `${group()}-${group()}-${group()}`);
}

/** يوحّد ما يكتبه المشرف: أرقام عربية، مسافات، شرطات، حروف صغيرة. */
export function normalizeCode(input: string): string {
  return input
    .slice(0, 64)
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x6f0))
    .replace(/[^0-9a-z]/gi, "")
    .toUpperCase();
}
