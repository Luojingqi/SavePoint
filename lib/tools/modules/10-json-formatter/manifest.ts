import { ContentStatus } from "@/lib/content-status";
import { defineTool } from "@/lib/tools/define-tool";

export const manifest = defineTool({
  title: "Json 格式化器",
  description: "快速整理、校验与阅读 JSON 数据，让嵌套结构变得清晰易查。",
  status: ContentStatus.Enabled,
});
