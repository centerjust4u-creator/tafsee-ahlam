import type { MetadataRoute } from "next";
import { POSTS } from "@/content/blog";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = (process.env.APP_URL || "http://localhost:3000").replace(/\/+$/, "");
  const pages = ["", "/submit", "/track", "/blog", "/privacy", "/terms", "/contact", "/data-deletion"];
  return [
    ...pages.map((p) => ({ url: `${base}${p}`, changeFrequency: "weekly" as const, priority: p === "" ? 1 : 0.6 })),
    ...POSTS.map((p) => ({ url: `${base}/blog/${p.slug}`, lastModified: new Date(p.date), priority: 0.5 })),
  ];
}
