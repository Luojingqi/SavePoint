import coverImage from "./cover.webp";
import { defineArticle } from "@/lib/articles/article";
import { ContentStatus } from "@/lib/content-status";

export const manifest = defineArticle({
  excerpt: "填写用于文章卡片和搜索结果的简短摘要",
  imageUrl: coverImage,
  imageAlt: "描述封面图中展示的内容",
  tags: ["标签一", "标签二"],
  status: ContentStatus.Disabled,
});
