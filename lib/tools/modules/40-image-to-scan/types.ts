export type Point = { x: number; y: number };

export type ScanMode = "color" | "grayscale" | "black-white";

export interface SourceInfo {
  fileName: string;
  fileSize: number;
  width: number;
  height: number;
}

export interface ResultInfo {
  url: string;
  width: number;
  height: number;
  fileName: string;
}

export interface ScanHistoryItem extends ResultInfo {
  id: string;
  createdAt: number;
  mode: ScanMode;
  enhancement: number;
  fileSize: number;
  blob: Blob;
}

export interface DetectionResult {
  corners: Point[];
  detected: boolean;
}

export interface ScanOutputDimensions {
  sourceCorners: Point[];
  width: number;
  height: number;
}
