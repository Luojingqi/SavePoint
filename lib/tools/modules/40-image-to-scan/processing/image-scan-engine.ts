import type { DetectionResult, Point, ScanMode } from "../types";
import { detectDocumentCorners } from "./detect-document";
import { renderPerspectiveScan } from "./render-perspective-scan";

export interface RenderScanRequest {
  image: HTMLImageElement;
  sourceCorners: Point[];
  outputWidth: number;
  outputHeight: number;
  mode: ScanMode;
  enhancement: number;
}

export interface ImageScanEngine {
  detectCorners(image: HTMLImageElement): DetectionResult;
  renderScan(request: RenderScanRequest): Promise<Blob>;
}

export const browserImageScanEngine: ImageScanEngine = {
  detectCorners: detectDocumentCorners,
  renderScan: (request) =>
    renderPerspectiveScan(
      request.image,
      request.sourceCorners,
      request.outputWidth,
      request.outputHeight,
      request.mode,
      request.enhancement,
    ),
};
