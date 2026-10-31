import type { Metadata, Viewport } from "next";
import "./globals.css";

const APP_URL = (process.env.APP_URL || "http://localhost:3000").replace(/\/+$/, "");

export const metadata: Metadata = {
  metadataBase: new URL(APP_URL),
  title: { default: "تفسير الأحلام والرؤى", template: "%s | تفسير الأحلام والرؤى" },
  description:
    "شارك رؤياك في خصوصية تامة، واطلب تفسيرًا شخصيًا يساعدك على فهم معانيها المحتملة. إرسال خاص، متابعة آمنة، ودفع موثّق.",
  applicationName: "تفسير الأحلام والرؤى",
  keywords: ["تفسير الأحلام", "تفسير الرؤى", "تفسير المنام", "الرؤيا", "تفسير حلم"],
  openGraph: {
    type: "website",
    locale: "ar_EG",
    siteName: "تفسير الأحلام والرؤى",
    title: "تفسير الأحلام والرؤى — رؤياك تستحق أن تُفهم",
    description: "شارك رؤياك في خصوصية تامة، واطلب تفسيرًا يساعدك على فهم معانيها المحتملة.",
    url: "/",
  },
  twitter: {
    card: "summary_large_image",
    title: "تفسير الأحلام والرؤى",
    description: "شارك رؤياك في خصوصية تامة، واطلب تفسيرًا يساعدك على فهم معانيها المحتملة.",
  },
  icons: { icon: "/icon.svg" },
  formatDetection: { telephone: false, email: false },
};

export const viewport: Viewport = {
  themeColor: "#0a1128",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Cairo:wght@500;600;700;800&family=Tajawal:wght@400;500;700&display=swap"
        />
      </head>
      <body>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:right-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-gold-400 focus:px-4 focus:py-2 focus:text-night-900"
        >
          تخطَّ إلى المحتوى
        </a>
        {children}
      </body>
    </html>
  );
}
