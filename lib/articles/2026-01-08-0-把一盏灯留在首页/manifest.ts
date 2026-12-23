import cover from "./cover.webp";
import { defineArticle } from "@/lib/articles/article";
import { ContentStatus } from "@/lib/content-status";

export const manifest = defineArticle({
  excerpt: "关于个人网站的一则设计笔记。",
  imageUrl: cover,
  imageAlt: "月光下的山谷与悬浮的蓝绿存档水晶",
  tags: ["创作", "开发"],
  status: ContentStatus.Enabled,
});
