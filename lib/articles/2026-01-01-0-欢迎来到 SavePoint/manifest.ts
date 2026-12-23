import cover from "./cover.webp";
import { defineArticle } from "@/lib/articles/article";
import { ContentStatus } from "@/lib/content-status";

export const manifest = defineArticle({
  excerpt: "从一颗水晶开始，给自己的作品留一块地方。",
  imageUrl: cover,
  imageAlt: "月光下的山谷与悬浮的蓝绿存档水晶",
  tags: ["入门", "设计"],
  status: ContentStatus.Enabled,
});
