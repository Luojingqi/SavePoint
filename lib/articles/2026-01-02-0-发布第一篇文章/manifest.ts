import cover from "./cover.webp";
import { defineArticle } from "@/lib/articles/article";
import { ContentStatus } from "@/lib/content-status";

export const manifest = defineArticle({
  excerpt: "从复制模板到让文章出现在首页。",
  imageUrl: cover,
  imageAlt: "月光下的山谷与悬浮的蓝绿存档水晶",
  tags: ["入门", "开发"],
  status: ContentStatus.Enabled,
});
