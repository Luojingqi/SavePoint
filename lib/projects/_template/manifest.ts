import coverImage from "./cover.webp";
import { ContentStatus } from "@/lib/content-status";
import { defineProject } from "@/lib/projects/project";

export const manifest = defineProject({
  description: "填写用于项目卡片的简短介绍",
  imageUrl: coverImage,
  imageAlt: "描述项目封面中展示的内容",
  tags: ["技术标签一", "技术标签二"],
  links: [
    { label: "在线演示", url: "https://example.com" },
    { label: "源代码", url: "https://github.com/example/project" },
  ],
  status: ContentStatus.Disabled,
});
