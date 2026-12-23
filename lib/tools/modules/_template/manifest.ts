import { ContentStatus } from "@/lib/content-status";
import { defineTool } from "@/lib/tools/define-tool";

// 可选：使用同目录静态图作为首页卡片背景。
// import backgroundImage from "./background.webp";

// 可选：使用同目录无声视频作为首页卡片背景，完整规格见 lib/tools/README.mdx。
// import backgroundVideo from "./background.webm";
// import backgroundVideoSafari from "./background-safari.mov";

export const manifest = defineTool({
  description: "填写用于工具列表和详情页的简短介绍。",
  // backgroundImageUrl: backgroundImage,
  // backgroundVideoUrl: backgroundVideo,
  // backgroundVideoSafariUrl: backgroundVideoSafari,
  // backgroundVideoLoopStartSeconds: 0.8,
  // backgroundVideoLoopEndSeconds: 1.8,
  status: ContentStatus.Disabled,
});
