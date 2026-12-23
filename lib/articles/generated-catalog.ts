// 此文件由 scripts/generate-content-registry.mjs 生成，请勿手动编辑。
import Content0 from "@/lib/articles/2026-01-01-0-欢迎来到 SavePoint/content";
import { manifest as manifest0 } from "@/lib/articles/2026-01-01-0-欢迎来到 SavePoint/manifest";
import Content1 from "@/lib/articles/2026-01-02-0-发布第一篇文章/content";
import { manifest as manifest1 } from "@/lib/articles/2026-01-02-0-发布第一篇文章/manifest";
import Content2 from "@/lib/articles/2026-01-03-0-Markdown 排版手册/content";
import { manifest as manifest2 } from "@/lib/articles/2026-01-03-0-Markdown 排版手册/manifest";
import Content3 from "@/lib/articles/2026-01-04-0-代码里的存档点/content";
import { manifest as manifest3 } from "@/lib/articles/2026-01-04-0-代码里的存档点/manifest";
import Content4 from "@/lib/articles/2026-01-05-0-山谷的光/content";
import { manifest as manifest4 } from "@/lib/articles/2026-01-05-0-山谷的光/manifest";
import Content5 from "@/lib/articles/2026-01-06-0-Mdx 交互笔记/content";
import { manifest as manifest5 } from "@/lib/articles/2026-01-06-0-Mdx 交互笔记/manifest";
import Content6 from "@/lib/articles/2026-01-07-0-沿着山路画地图/content";
import { manifest as manifest6 } from "@/lib/articles/2026-01-07-0-沿着山路画地图/manifest";
import Content7 from "@/lib/articles/2026-01-08-0-把一盏灯留在首页/content";
import { manifest as manifest7 } from "@/lib/articles/2026-01-08-0-把一盏灯留在首页/manifest";
import { defineArticleCatalog } from "./article";

export const articleCatalog = defineArticleCatalog([
  { ...manifest0, title: manifest0.title?.trim() || "欢迎来到 SavePoint", slug: manifest0.slug ?? "20260101-0", date: "2026-01-01", sequence: 0, Content: Content0 },
  { ...manifest1, title: manifest1.title?.trim() || "发布第一篇文章", slug: manifest1.slug ?? "20260102-0", date: "2026-01-02", sequence: 0, Content: Content1 },
  { ...manifest2, title: manifest2.title?.trim() || "Markdown 排版手册", slug: manifest2.slug ?? "20260103-0", date: "2026-01-03", sequence: 0, Content: Content2 },
  { ...manifest3, title: manifest3.title?.trim() || "代码里的存档点", slug: manifest3.slug ?? "20260104-0", date: "2026-01-04", sequence: 0, Content: Content3 },
  { ...manifest4, title: manifest4.title?.trim() || "山谷的光", slug: manifest4.slug ?? "20260105-0", date: "2026-01-05", sequence: 0, Content: Content4 },
  { ...manifest5, title: manifest5.title?.trim() || "Mdx 交互笔记", slug: manifest5.slug ?? "20260106-0", date: "2026-01-06", sequence: 0, Content: Content5 },
  { ...manifest6, title: manifest6.title?.trim() || "沿着山路画地图", slug: manifest6.slug ?? "20260107-0", date: "2026-01-07", sequence: 0, Content: Content6 },
  { ...manifest7, title: manifest7.title?.trim() || "把一盏灯留在首页", slug: manifest7.slug ?? "20260108-0", date: "2026-01-08", sequence: 0, Content: Content7 },
] as const);
