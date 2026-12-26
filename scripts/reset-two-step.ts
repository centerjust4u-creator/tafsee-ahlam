import "dotenv/config";
import { db } from "../src/lib/db";
import { twoFactorKey } from "../src/lib/two-factor-key";

/**
 * للطوارئ: يوقف الدخول بخطوتين إذا ضاع الهاتف والرموز الاحتياطية معًا.
 * كلمة المرور لا تتغيّر، وتنتهي كل الجلسات المفتوحة.
 * الاستخدام:  ADMIN_EMAIL=.. npm run admin:reset-two-step
 */
async function main() {
  const email = (process.env.ADMIN_EMAIL ?? "").trim().toLowerCase();
  if (!email) throw new Error("ADMIN_EMAIL مطلوب.");
  const admin = await db.admin.findUnique({ where: { email } });
  if (!admin) throw new Error("لا يوجد مشرف بهذا البريد.");
  const { count } = await db.setting.deleteMany({ where: { key: twoFactorKey(admin.id) } });
  await db.adminSession.deleteMany({ where: { adminId: admin.id } });
  // بدون البريد: سجل GitHub Actions قد يكون عامًا
  console.log(count ? "✓ أُوقف الدخول بخطوتين. ادخل بكلمة المرور ثم فعّله من جديد." : "الدخول بخطوتين لم يكن مفعّلًا لهذا الحساب.");
}

main()
  .catch((e) => {
    console.error("✗", e instanceof Error ? e.message : e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
