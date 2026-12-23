import type { Point } from "./types";

export const MAX_DETECTION_EDGE = 760;
export const MAX_PREVIEW_EDGE = 1200;
export const MAX_OUTPUT_EDGE = 4096;

export const DEFAULT_CORNERS: readonly Point[] = [
  { x: 0.06, y: 0.06 },
  { x: 0.94, y: 0.06 },
  { x: 0.94, y: 0.94 },
  { x: 0.06, y: 0.94 },
];

export function createDefaultCorners() {
  return DEFAULT_CORNERS.map((point) => ({ ...point }));
}

export const CORNER_LABELS = ["左上角", "右上角", "右下角", "左下角"] as const;

export const SUPPORTED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/bmp",
] as const;

export const IMAGE_ACCEPT = SUPPORTED_IMAGE_TYPES.join(",");
