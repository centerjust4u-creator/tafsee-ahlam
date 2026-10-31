import type { Metadata } from "next";
import Link from "next/link";
import { POSTS } from "@/content/blog";
import { formatDate } from "@/lib/dates";

export const metadata: Metadata = {
  title: "مقالات عن النوم والأحلام",
  description: "مقالات تثقيفية عن مراحل النوم، والكوابيس، وآداب الرؤيا.",
};

export default function BlogIndex() {
  const posts = [...POSTS].sort((a, b) => b.date.localeCompare(a.date));
  return (
    <div className="container-x py-14">
      <div className="mx-auto grid max-w-4xl gap-8">
        <div className="grid gap-3">
          <p className="eyebrow">مقالات</p>
          <h1 className="text-3xl font-extrabold sm:text-4xl">عن النوم والأحلام</h1>
          <p className="lede">معلومات عامة للتثقيف. لا نستخدم أي رؤيا مرسلة من الزوار في هذه المقالات.</p>
        </div>
        <ul className="grid gap-5 md:grid-cols-2">
          {posts.map((p) => (
            <li key={p.slug} className="min-w-0">
              <Link href={`/blog/${p.slug}`} className="glass flex h-full flex-col gap-3 p-6 transition hover:border-gold-400/40">
                <p className="text-xs text-mist-400">{formatDate(new Date(p.date))} · {p.readMinutes.toLocaleString("ar-EG")} دقائق قراءة</p>
                <h2 className="text-xl font-bold">{p.title}</h2>
                <p className="flex-1 text-[15px] text-mist-300">{p.excerpt}</p>
                <span className="font-display text-sm font-semibold text-gold-300">اقرأ المقال ←</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
