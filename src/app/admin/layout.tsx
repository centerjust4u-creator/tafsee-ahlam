import type { Metadata } from "next";
import { headers } from "next/headers";

export const metadata: Metadata = {
  title: { default: "لوحة الإدارة", template: "%s | لوحة الإدارة" },
  robots: { index: false, follow: false },
};

export default async function AdminRoot({ children }: { children: React.ReactNode }) {
  await headers(); // عرض ديناميكي دائمًا
  return children;
}
