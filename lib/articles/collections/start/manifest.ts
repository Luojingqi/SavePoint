import { defineArticleCollection } from "@/lib/articles/collection";
import { ContentStatus } from "@/lib/content-status";

export const manifest = defineArticleCollection({
  title: "SavePoint 入门",
  description: "从修改站点资料到写下第一篇文章。",
  status: ContentStatus.Enabled,
  order: 0,
  // 使用文章最终的 slug；未显式指定 slug 时格式为 YYYYMMDD-同日序号。
  // 同一篇文章可以列入多个合集，列表顺序即合集内阅读顺序。
  articleSlugs: ["20260101-0", "20260102-0", "20260103-0"],
});

