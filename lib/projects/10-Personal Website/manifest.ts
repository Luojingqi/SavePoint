import cover from "./cover.webp";
import { defineProject } from "@/lib/projects/project";
import { ContentStatus } from "@/lib/content-status";

export const manifest = defineProject({
  description: "用目录管理个人站点",
  imageUrl: cover,
  imageAlt: "月光下的山谷与悬浮的蓝绿存档水晶",
  tags: ["概念项目", "设计"],
  links: [],
  status: ContentStatus.Enabled,
});
