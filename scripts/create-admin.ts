import "dotenv/config";
import bcrypt from "bcryptjs";
import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { db } from "../src/lib/db";

/**
 * إنشاء حساب مشرف أو تغيير كلمة مروره.
 * الاستخدام:  npm run admin:create
 * أو بدون أسئلة:  ADMIN_EMAIL=.. ADMIN_NAME=.. ADMIN_PASSWORD=.. npm run admin:create
 */
async function main() {
  const rl = createInterface({ input: stdin, output: stdout });
  const ask = async (q: string, env?: string) => (env ? env : (await rl.question(q)).trim());

  const email = (await ask("البريد الإلكتروني للمشرف: ", process.env.ADMIN_EMAIL)).toLowerCase();
  const name = await ask("الاسم: ", process.env.ADMIN_NAME);
  const password = await ask("كلمة المرور (١٢ حرفًا على الأقل): ", process.env.ADMIN_PASSWORD);
  rl.close();

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("بريد غير صالح.");
  if (password.length < 12) throw new Error("كلمة المرور قصيرة. استخدم ١٢ حرفًا على الأقل.");

  const passwordHash = await bcrypt.hash(password, 12);
  const admin = await db.admin.upsert({
    where: { email },
    create: { email, name: name || "المشرف", passwordHash },
    update: { passwordHash, ...(name ? { name } : {}) },
  });
  // إنهاء كل الجلسات القديمة عند تغيير كلمة المرور
  await db.adminSession.deleteMany({ where: { adminId: admin.id } });
  console.log(`✓ حساب المشرف جاهز: ${email}`);
}

main()
  .catch((e) => {
    console.error("✗", e instanceof Error ? e.message : e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
