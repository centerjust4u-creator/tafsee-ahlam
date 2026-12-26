import { describe, expect, it } from "vitest";
import { base32, currentStep, matchTotp, newBackupCodes, normalizeCode, totpAt } from "@/lib/totp";

const secret = Buffer.from("12345678901234567890");

describe("totp", () => {
  it("matches the RFC 6238 SHA-1 vectors (last six digits)", () => {
    const vectors: [number, string][] = [
      [59, "287082"],
      [1111111109, "081804"],
      [1111111111, "050471"],
      [1234567890, "005924"],
      [2000000000, "279037"],
      [20000000000, "353130"],
    ];
    for (const [t, code] of vectors) expect(totpAt(secret, currentStep(t * 1000))).toBe(code);
  });

  it("encodes base32 as in RFC 4648", () => {
    expect(base32(Buffer.from("foobar"))).toBe("MZXW6YTBOI");
    expect(base32(secret)).toBe("GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ");
  });

  it("allows one step of clock drift and refuses reuse", () => {
    const now = 1_800_000_000_000;
    const step = currentStep(now);
    expect(matchTotp(secret, totpAt(secret, step + 1), 0, now)).toBe(step + 1);
    expect(matchTotp(secret, totpAt(secret, step - 1), 0, now)).toBe(step - 1);
    expect(matchTotp(secret, totpAt(secret, step - 2), 0, now)).toBeNull();
    expect(matchTotp(secret, totpAt(secret, step), step, now)).toBeNull();
  });

  it("normalizes typed codes", () => {
    expect(normalizeCode(" ١٢٣ ٤٥٦ ")).toBe("123456");
    expect(normalizeCode("7k3m-9p2x-hd4t")).toBe("7K3M9P2XHD4T");
    const codes = newBackupCodes();
    expect(new Set(codes).size).toBe(10);
    for (const c of codes) expect(normalizeCode(c)).toHaveLength(12);
  });
});
