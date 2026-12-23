import { defineArticleCollection } from "@/lib/articles/collection";
import { ContentStatus } from "@/lib/content-status";

export const manifest = defineArticleCollection({
  title: "填写合集标题",
  description: "填写合集简介",
  status: ContentStatus.Disabled,
  order: 0,
  // 使用文章最终的 slug；未显式指定 slug 时格式为 YYYYMMDD-同日序号。
  // 同一篇文章可以列入多个合集，列表顺序即合集内阅读顺序。
  articleSlugs: ["20260810-0"],
});
