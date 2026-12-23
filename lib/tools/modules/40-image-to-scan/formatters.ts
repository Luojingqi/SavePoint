import type { ScanMode } from "./types";

export function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KiB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MiB`;
}

export function getScanModeLabel(mode: ScanMode) {
  if (mode === "color") return "彩色";
  if (mode === "grayscale") return "灰度";
  return "黑白";
}

export function getEnhancementDescription(mode: ScanMode) {
  if (mode === "color") {
    return "提高彩色图像的明暗对比；数值越高，文字和纸张背景的分离越明显。";
  }

  if (mode === "grayscale") {
    return "拉开灰度图像的黑白层次；数值越高，文字更深、背景更亮。";
  }

  return "调整局部黑白判定强度；数值越高，阴影和纸张纹理越容易变白，但可能丢失浅色笔迹。";
}

export function formatHistoryTime(timestamp: number) {
  return new Intl.DateTimeFormat("zh-CN", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(timestamp);
}
