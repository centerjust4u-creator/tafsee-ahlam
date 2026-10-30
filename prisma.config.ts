import "dotenv/config";
import path from "node:path";
import { defineConfig } from "prisma/config";
import { PrismaPg } from "@prisma/adapter-pg";

/**
 * إعداد Prisma CLI.
 * - الوضع الافتراضي: أوامر الترحيل (migrate) تستخدم محرك المخطط الرسمي من Prisma.
 * - PRISMA_CLI_VIA_ADAPTER=1: تشغيل أوامر CLI عبر محوّل pg (للبيئات التي تمنع تنزيل محركات Prisma).
 * تطبيق Next.js نفسه يتصل دائمًا عبر محوّل pg (انظر src/lib/db.ts).
 */
const viaAdapter = process.env.PRISMA_CLI_VIA_ADAPTER === "1";

export default defineConfig({
  schema: path.join("prisma", "schema.prisma"),
  migrations: {
    path: path.join("prisma", "migrations"),
    seed: "tsx prisma/seed.ts",
  },
  ...(viaAdapter
    ? {
        experimental: { adapter: true },
        async adapter() {
          return new PrismaPg({ connectionString: process.env.DATABASE_URL });
        },
      }
    : {}),
});
