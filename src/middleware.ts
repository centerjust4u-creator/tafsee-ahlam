import { NextResponse, type NextRequest } from "next/server";

/**
 * 1) سياسة أمان المحتوى (CSP) مع nonce لكل طلب.
 * 2) حاجز أولي للوحة الإدارة (التحقق الفعلي من الجلسة يتم على الخادم في كل صفحة وإجراء).
 */
export function middleware(req: NextRequest) {
  const nonce = btoa(crypto.randomUUID());
  const isDev = process.env.NODE_ENV !== "production";
  const isHttps = (process.env.APP_URL ?? "").startsWith("https://");

  const csp = [
    `default-src 'self'`,
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ""}`,
    `style-src 'self' 'unsafe-inline' https://fonts.googleapis.com`,
    `font-src 'self' https://fonts.gstatic.com data:`,
    `img-src 'self' data: blob:`,
    `connect-src 'self'${isDev ? " ws:" : ""}`,
    `frame-ancestors 'none'`,
    `form-action 'self'`,
    `base-uri 'self'`,
    `object-src 'none'`,
    ...(isHttps ? ["upgrade-insecure-requests"] : []),
  ].join("; ");

  const { pathname } = req.nextUrl;
  if (pathname.startsWith("/admin") && pathname !== "/admin/login") {
    const has =
      req.cookies.has("__Host-tafseer_admin") || req.cookies.has("tafseer_admin");
    if (!has) {
      const url = req.nextUrl.clone();
      url.pathname = "/admin/login";
      url.search = "";
      return NextResponse.redirect(url);
    }
  }

  const requestHeaders = new Headers(req.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);

  const res = NextResponse.next({ request: { headers: requestHeaders } });
  res.headers.set("Content-Security-Policy", csp);
  return res;
}

export const config = {
  matcher: [
    // كل المسارات ما عدا الملفات الثابتة وواجهة الـ webhook
    { source: "/((?!_next/static|_next/image|favicon.ico|icon.svg|robots.txt|sitemap.xml|api/payments).*)" },
  ],
};
