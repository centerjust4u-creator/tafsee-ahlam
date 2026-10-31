import "dotenv/config";
import { db } from "../src/lib/db";

/** تنظيف دوري للسجلات المنتهية. يُفضَّل تشغيله يوميًا (cron). */
async function main() {
  const now = new Date();
  const dayAgo = new Date(now.getTime() - 86400 * 1000);
  const [a, b, c, d, e] = await Promise.all([
    db.adminSession.deleteMany({ where: { expiresAt: { lt: now } } }),
    db.visitorSession.deleteMany({ where: { expiresAt: { lt: now } } }),
    db.magicLink.deleteMany({ where: { OR: [{ expiresAt: { lt: dayAgo } }, { usedAt: { lt: dayAgo } }] } }),
    db.rateLimit.deleteMany({ where: { windowStart: { lt: dayAgo } } }),
    db.accessToken.deleteMany({ where: { OR: [{ expiresAt: { lt: dayAgo } }, { revokedAt: { lt: dayAgo } }] } }),
  ]);
  console.log(`✓ حُذف: ${a.count} جلسة إدارة، ${b.count} جلسة زائر، ${c.count} رابط دخول، ${d.count} سجل معدل، ${e.count} رابط وصول.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
