import cover from "./cover.webp";
import { defineArticle } from "@/lib/articles/article";
import { ContentStatus } from "@/lib/content-status";

export const manifest = defineArticle({
  excerpt: "用三个导航节点串起一条回家的路。",
  imageUrl: cover,
  imageAlt: "月光下的山谷与悬浮的蓝绿存档水晶",
  tags: ["创作", "设计"],
  status: ContentStatus.Enabled,
});
