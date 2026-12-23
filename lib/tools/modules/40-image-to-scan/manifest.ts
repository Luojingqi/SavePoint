import { ContentStatus } from "@/lib/content-status";
import { defineTool } from "@/lib/tools/define-tool";
import imageToScanIcon from "./image-to-scan-icon.png";

export const manifest = defineTool({
  title: "图片转扫描件",
  description:
    "在浏览器本地检测文档边缘、调整四角并校正透视，导出彩色、灰度或黑白 PNG 扫描件。",
  iconUrl: imageToScanIcon,
  status: ContentStatus.Enabled,
});
