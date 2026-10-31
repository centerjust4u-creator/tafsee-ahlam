import type { NextConfig } from "next";

// رؤوس الأمان الثابتة. سياسة CSP تُضاف ديناميكيًا مع nonce في src/middleware.ts
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  // لا نرسل عنوان الصفحة (قد يحتوي رمز وصول) إلى أي موقع خارجي
  { key: "Referrer-Policy", value: "no-referrer" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  ...(process.env.NODE_ENV === "production"
    ? [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" }]
    : []),
];

const nextConfig: NextConfig = {
  outputFileTracingIncludes: {
    "/*": [
      "./node_modules/@prisma/client/**/*",
      "./node_modules/.prisma/client/**/*",
      "./node_modules/@prisma/client-runtime-utils/**/*",
      "./node_modules/@prisma/engines/**/*",
      "./node_modules/prisma/**/*",
    ],
  },
  poweredByHeader: false,
  reactStrictMode: true,
  experimental: {
    serverActions: { bodySizeLimit: "200kb" },
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // صفحات خاصة: لا تخزين مؤقت ولا فهرسة
      {
        source: "/(admin|my|access|pay|login)(.*)",
        headers: [
          { key: "Cache-Control", value: "no-store, max-age=0" },
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
        ],
      },
    ];
  },
};

export default nextConfig;
