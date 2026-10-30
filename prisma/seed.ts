import "dotenv/config";
import { db } from "../src/lib/db";

/**
 * بيانات أولية: الخدمات الثلاث. الأسعار ومدد الرد افتراضية ويجب أن يراجعها المشرف
 * من لوحة الإدارة ← الخدمات قبل الإطلاق. لا يُكتب فوق خدمة موجودة.
 */
const SERVICES = [
  {
    slug: "free",
    name: "الخدمة المجانية",
    description: "أرسل رؤياك للمراجعة مجانًا. يُرد على الطلبات المجانية حسب التوفر وعدد الطلبات، وقد لا يتسع الوقت للرد على جميعها.",
    priceCents: 0,
    responseTime: "حسب التوفر",
    sortOrder: 1,
  },
  {
    slug: "private",
    name: "التفسير الخاص",
    description: "تفسير شخصي مفصّل لرؤياك مع مراعاة حالك وسياقك، يُكتب لك وحدك ويظهر في صفحتك الخاصة.",
    priceCents: 15000,
    responseTime: "خلال ٣ أيام",
    sortOrder: 2,
  },
  {
    slug: "priority",
    name: "التفسير ذو الأولوية",
    description: "تفسير شخصي مفصّل مع أولوية في المراجعة والرد، لمن يحتاج الجواب في وقت أقرب.",
    priceCents: 25000,
    responseTime: "خلال ٢٤ ساعة",
    sortOrder: 3,
  },
];

async function main() {
  for (const s of SERVICES) {
    await db.service.upsert({ where: { slug: s.slug }, create: s, update: {} });
  }
  console.log(`✓ تمت تهيئة ${SERVICES.length} خدمات (لم يُعدَّل ما كان موجودًا).`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
