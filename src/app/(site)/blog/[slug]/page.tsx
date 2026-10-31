import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPost } from "@/content/blog";
import { formatDate } from "@/lib/dates";

// عرض ديناميكي حتى تحصل السكربتات على nonce سياسة CSP
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = getPost((await params).slug);
  if (!p) return {};
  return { title: p.title, description: p.excerpt, openGraph: { type: "article", title: p.title, description: p.excerpt } };
}

export default async function PostPage({ params }: { params: Promise<{ slug: string }> }) {
  const post = getPost((await params).slug);
  if (!post) notFound();
  return (
    <article className="container-x py-14">
      <div className="prose-ar mx-auto max-w-3xl">
        <Link href="/blog" className="text-sm text-mist-400 no-underline hover:text-gold-300">→ كل المقالات</Link>
        <p className="mt-6 text-sm text-mist-400">{formatDate(new Date(post.date))} · {post.readMinutes.toLocaleString("ar-EG")} دقائق قراءة</p>
        <h1 className="mb-6 text-3xl font-extrabold sm:text-4xl">{post.title}</h1>
        {post.body.map((b, i) =>
          b.type === "p" ? <p key={i}>{b.text}</p> : b.type === "h2" ? <h2 key={i}>{b.text}</h2> : (
            <ul key={i}>{b.items.map((it) => <li key={it}>{it}</li>)}</ul>
          ),
        )}
        <div className="glass mt-10 flex flex-wrap items-center justify-between gap-4 p-6 not-prose">
          <p className="mb-0">لديك رؤيا تريد فهمها؟</p>
          <Link href="/submit" className="btn-gold no-underline">أرسل رؤياك</Link>
        </div>
      </div>
    </article>
  );
}
