"use client";

import {
  useEffect,
  useRef,
  type DragEvent,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { ImagePlus } from "lucide-react";
import { ToolEditorPanel } from "@/components/tools/tool-primitives";
import { CORNER_LABELS, MAX_PREVIEW_EDGE } from "../constants";
import type { Point, SourceInfo } from "../types";
import { SCAN_PANEL_SURFACE_CLASS_NAME } from "./panel-styles";

interface DocumentCornerEditorProps {
  image: HTMLImageElement | null;
  sourceInfo: SourceInfo | null;
  corners: Point[];
  disabled: boolean;
  onCornerChange: (index: number, x: number, y: number) => void;
  onFileSelected: (file: File) => void;
  onOpenFilePicker: () => void;
}

function drawCornerOverlay(
  canvas: HTMLCanvasElement,
  image: HTMLImageElement,
  corners: Point[],
) {
  const scale = Math.min(
    1,
    MAX_PREVIEW_EDGE / Math.max(image.naturalWidth, image.naturalHeight),
  );
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
  const context = canvas.getContext("2d");
  if (!context) return;

  context.clearRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);

  const previewCorners = corners.map((point) => ({
    x: point.x * canvas.width,
    y: point.y * canvas.height,
  }));
  context.beginPath();
  context.rect(0, 0, canvas.width, canvas.height);
  context.moveTo(previewCorners[0].x, previewCorners[0].y);
  previewCorners.slice(1).forEach((point) => context.lineTo(point.x, point.y));
  context.closePath();
  context.fillStyle = "rgba(0, 0, 0, 0.48)";
  context.fill("evenodd");

  context.beginPath();
  context.moveTo(previewCorners[0].x, previewCorners[0].y);
  previewCorners.slice(1).forEach((point) => context.lineTo(point.x, point.y));
  context.closePath();
  context.lineWidth = Math.max(2, canvas.width / 450);
  context.strokeStyle = "#a3e635";
  context.stroke();
}

export function DocumentCornerEditor({
  image,
  sourceInfo,
  corners,
  disabled,
  onCornerChange,
  onFileSelected,
  onOpenFilePicker,
}: DocumentCornerEditorProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (canvasRef.current && image) {
      drawCornerOverlay(canvasRef.current, image, corners);
    }
  }, [corners, image]);

  const moveCornerFromPointer = (
    index: number,
    event: PointerEvent<HTMLButtonElement>,
  ) => {
    const container = event.currentTarget.parentElement;
    if (!container) return;
    const bounds = container.getBoundingClientRect();
    onCornerChange(
      index,
      (event.clientX - bounds.left) / bounds.width,
      (event.clientY - bounds.top) / bounds.height,
    );
  };

  const handleCornerKeyDown = (
    index: number,
    event: KeyboardEvent<HTMLButtonElement>,
  ) => {
    const amount = event.shiftKey ? 0.01 : 0.0025;
    const offsets: Record<string, Point> = {
      ArrowLeft: { x: -amount, y: 0 },
      ArrowRight: { x: amount, y: 0 },
      ArrowUp: { x: 0, y: -amount },
      ArrowDown: { x: 0, y: amount },
    };
    const offset = offsets[event.key];
    if (!offset) return;
    event.preventDefault();
    onCornerChange(
      index,
      corners[index].x + offset.x,
      corners[index].y + offset.y,
    );
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (disabled) return;
    const file = event.dataTransfer.files?.[0];
    if (file) onFileSelected(file);
  };

  return (
    <ToolEditorPanel
      label="Source / Corners"
      tone="primary"
      meta={sourceInfo ? `${sourceInfo.width} × ${sourceInfo.height}` : "等待图片"}
    >
      <div
        className={SCAN_PANEL_SURFACE_CLASS_NAME}
        onDragOver={(event) => event.preventDefault()}
        onDrop={handleDrop}
      >
        {sourceInfo ? (
          <div
            role="group"
            className="relative w-full overflow-hidden border-2 border-border bg-black shadow-sm"
            aria-label="文档边界编辑器"
          >
            <canvas ref={canvasRef} className="block h-auto w-full" aria-hidden="true" />
            {corners.map((point, index) => (
              <button
                key={CORNER_LABELS[index]}
                type="button"
                aria-label={`${CORNER_LABELS[index]}，拖动或使用方向键调整，按住 Shift 可加速`}
                title={CORNER_LABELS[index]}
                disabled={disabled}
                className="absolute h-6 w-6 touch-none rounded-full border-[3px] border-white bg-lime-400 shadow-[0_0_0_2px_rgba(0,0,0,0.7)] transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-60"
                style={{
                  left: `${point.x * 100}%`,
                  top: `${point.y * 100}%`,
                  transform: "translate(-50%, -50%)",
                }}
                onPointerDown={(event) => {
                  event.currentTarget.setPointerCapture(event.pointerId);
                  moveCornerFromPointer(index, event);
                }}
                onPointerMove={(event) => {
                  if (event.currentTarget.hasPointerCapture(event.pointerId)) {
                    moveCornerFromPointer(index, event);
                  }
                }}
                onKeyDown={(event) => handleCornerKeyDown(index, event)}
              />
            ))}
          </div>
        ) : (
          <button
            type="button"
            className="flex min-h-72 w-full flex-col items-center justify-center border-2 border-dashed border-border bg-card/90 px-6 text-center transition-colors hover:border-accent hover:bg-secondary/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:pointer-events-none disabled:opacity-60"
            onClick={onOpenFilePicker}
            disabled={disabled}
          >
            <ImagePlus className="mb-4 h-10 w-10 text-primary" />
            <span className="font-mono text-sm font-bold text-foreground">
              点击选择或拖入文档照片
            </span>
            <span className="mt-2 max-w-sm text-xs leading-5 text-muted-foreground">
              支持 JPEG、PNG、WebP 和 BMP；文件仅在浏览器本地处理。
            </span>
          </button>
        )}
      </div>
    </ToolEditorPanel>
  );
}
