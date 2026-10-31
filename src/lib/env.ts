import "server-only";

function read(name: string): string {
  return (process.env[name] ?? "").trim();
}

export const env = {
  appUrl: () => (read("APP_URL") || "http://localhost:3000").replace(/\/+$/, ""),
  appSecret: () => {
    const s = read("APP_SECRET");
    if (!s || s.length < 32) {
      if (process.env.NODE_ENV === "production") {
        throw new Error("APP_SECRET مفقود أو قصير جدًا (٣٢ حرفًا على الأقل).");
      }
      return "dev-only-insecure-secret-change-me-0000000000";
    }
    return s;
  },
  isProd: () => process.env.NODE_ENV === "production",
  /** كوكيز آمنة (Secure + بادئة __Host-) عندما يعمل الموقع عبر HTTPS */
  secureCookies: () => (process.env.APP_URL ?? "").trim().startsWith("https://"),
  smtp: () => ({
    host: read("SMTP_HOST"),
    port: Number(read("SMTP_PORT") || 587),
    user: read("SMTP_USER"),
    pass: read("SMTP_PASS"),
    from: read("MAIL_FROM"),
  }),
  paymob: () => ({
    secretKey: read("PAYMOB_SECRET_KEY"),
    publicKey: read("PAYMOB_PUBLIC_KEY"),
    hmacSecret: read("PAYMOB_HMAC_SECRET"),
    integrationIds: read("PAYMOB_INTEGRATION_IDS")
      .split(",")
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isInteger(n) && n > 0),
    baseUrl: (read("PAYMOB_BASE_URL") || "https://accept.paymob.com").replace(/\/+$/, ""),
  }),
};

export function paymobConfigured(): boolean {
  const p = env.paymob();
  return Boolean(p.secretKey && p.publicKey && p.hmacSecret && p.integrationIds.length);
}
