"use client";

import type { StaticImageData } from "next/image";
import {
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type TouchEvent as ReactTouchEvent,
  type WheelEvent as ReactWheelEvent,
} from "react";
import { RotateCcw, ZoomIn, ZoomOut } from "lucide-react";
import { ProgressiveImage } from "@/components/progressive-image";
import { cn } from "@/lib/utils";

interface Point {
  x: number;
  y: number;
}

interface DragState {
  pointerId: number;
  pointerX: number;
  pointerY: number;
  offsetX: number;
  offsetY: number;
}

interface PinchState {
  distance: number;
  zoom: number;
}

export const MIN_IMAGE_ZOOM = 1;
export const MAX_IMAGE_ZOOM = 5;
const IMAGE_ZOOM_STEP = 0.25;

function clamp(value: number, minimum: number, maximum: number) {
  return Math.min(Math.max(value, minimum), maximum);
}

function getTouchDistance(touches: ReactTouchEvent<HTMLDivElement>["touches"]) {
  const firstTouch = touches[0];
  const secondTouch = touches[1];

  if (!firstTouch || !secondTouch) return 0;

  return Math.hypot(
    secondTouch.clientX - firstTouch.clientX,
    secondTouch.clientY - firstTouch.clientY,
  );
}

export interface ImageZoomPreviewProps {
  src: string | StaticImageData;
  alt: string;
  resetKey?: string | number | boolean;
  onZoomChange?: (zoom: number) => void;
  className?: string;
}

/** 全屏图片共用的缩放、拖拽和控制栏。 */
export function ImageZoomPreview({
  src,
  alt,
  resetKey,
  onZoomChange,
  className,
}: ImageZoomPreviewProps) {
  const [zoom, setZoom] = useState(MIN_IMAGE_ZOOM);
  const [offset, setOffset] = useState<Point>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const viewportRef = useRef<HTMLDivElement>(null);
  const dragStateRef = useRef<DragState | undefined>(undefined);
  const pinchStateRef = useRef<PinchState | undefined>(undefined);

  const clampOffset = (nextOffset: Point, nextZoom: number): Point => {
    const viewport = viewportRef.current;
    if (!viewport || nextZoom <= MIN_IMAGE_ZOOM) return { x: 0, y: 0 };

    const bounds = viewport.getBoundingClientRect();
    const maximumX = (bounds.width * (nextZoom - 1)) / 2;
    const maximumY = (bounds.height * (nextZoom - 1)) / 2;

    return {
      x: clamp(nextOffset.x, -maximumX, maximumX),
      y: clamp(nextOffset.y, -maximumY, maximumY),
    };
  };

  const changeZoom = (nextZoom: number) => {
    const boundedZoom = clamp(nextZoom, MIN_IMAGE_ZOOM, MAX_IMAGE_ZOOM);
    setZoom(boundedZoom);
    setOffset((currentOffset) => clampOffset(currentOffset, boundedZoom));
    onZoomChange?.(boundedZoom);
  };

  const resetZoom = () => {
    setZoom(MIN_IMAGE_ZOOM);
    setOffset({ x: 0, y: 0 });
    setIsDragging(false);
    dragStateRef.current = undefined;
    pinchStateRef.current = undefined;
    onZoomChange?.(MIN_IMAGE_ZOOM);
  };

  useEffect(() => {
    setZoom(MIN_IMAGE_ZOOM);
    setOffset({ x: 0, y: 0 });
    setIsDragging(false);
    dragStateRef.current = undefined;
    pinchStateRef.current = undefined;
    onZoomChange?.(MIN_IMAGE_ZOOM);
  }, [resetKey, onZoomChange]);

  const handleWheel = (event: ReactWheelEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    changeZoom(zoom + (event.deltaY < 0 ? IMAGE_ZOOM_STEP : -IMAGE_ZOOM_STEP));
  };

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (zoom <= MIN_IMAGE_ZOOM || event.button !== 0) return;

    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    dragStateRef.current = {
      pointerId: event.pointerId,
      pointerX: event.clientX,
      pointerY: event.clientY,
      offsetX: offset.x,
      offsetY: offset.y,
    };
    setIsDragging(true);
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const dragState = dragStateRef.current;
    if (!dragState || dragState.pointerId !== event.pointerId) return;

    event.stopPropagation();
    setOffset(
      clampOffset(
        {
          x: dragState.offsetX + event.clientX - dragState.pointerX,
          y: dragState.offsetY + event.clientY - dragState.pointerY,
        },
        zoom,
      ),
    );
  };

  const handlePointerEnd = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (dragStateRef.current?.pointerId !== event.pointerId) return;

    event.stopPropagation();
    dragStateRef.current = undefined;
    setIsDragging(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const handleTouchStart = (event: ReactTouchEvent<HTMLDivElement>) => {
    if (event.touches.length >= 2) {
      pinchStateRef.current = {
        distance: getTouchDistance(event.touches),
        zoom,
      };
      dragStateRef.current = undefined;
      setIsDragging(false);
    }

    if (zoom > MIN_IMAGE_ZOOM) {
      event.stopPropagation();
    }
  };

  const handleTouchMove = (event: ReactTouchEvent<HTMLDivElement>) => {
    const pinchState = pinchStateRef.current;

    if (pinchState && event.touches.length >= 2) {
      const distance = getTouchDistance(event.touches);

      if (pinchState.distance > 0) {
        changeZoom(pinchState.zoom * (distance / pinchState.distance));
      }
    }

    if (zoom > MIN_IMAGE_ZOOM) {
      event.stopPropagation();
    }
  };

  const handleTouchEnd = (event: ReactTouchEvent<HTMLDivElement>) => {
    if (event.touches.length < 2) {
      pinchStateRef.current = undefined;
    }

    if (zoom > MIN_IMAGE_ZOOM) {
      event.stopPropagation();
    }
  };

  return (
    <div className={cn("absolute inset-0", className)}>
      <div
        ref={viewportRef}
        onWheel={handleWheel}
        onDoubleClick={(event) => {
          event.stopPropagation();
          changeZoom(zoom > MIN_IMAGE_ZOOM ? MIN_IMAGE_ZOOM : 2);
        }}
        onPointerDownCapture={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        onTouchStartCapture={handleTouchStart}
        onTouchMoveCapture={handleTouchMove}
        onTouchEndCapture={handleTouchEnd}
        onTouchCancelCapture={handleTouchEnd}
        className={cn(
          "absolute inset-4 overflow-hidden sm:inset-8 md:inset-12",
          zoom > MIN_IMAGE_ZOOM
            ? isDragging
              ? "cursor-grabbing"
              : "cursor-grab"
            : "cursor-zoom-in",
        )}
        style={{ touchAction: zoom > MIN_IMAGE_ZOOM ? "none" : "pan-y" }}
      >
        <ProgressiveImage
          src={src}
          alt={alt}
          fill
          sizes="100vw"
          draggable={false}
          containerClassName="pointer-events-none absolute inset-0 overflow-visible"
          className="!m-0 select-none object-contain !border-0 !bg-transparent !shadow-none"
          style={{
            transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${zoom})`,
            transition: isDragging
              ? "opacity 450ms ease"
              : "opacity 450ms ease, transform 160ms ease",
          }}
        />
      </div>

      <div className="absolute left-4 top-4 z-20 flex items-center gap-1 border border-white/30 bg-black/60 p-1 text-white backdrop-blur-sm">
        <button
          type="button"
          onClick={() => changeZoom(zoom - IMAGE_ZOOM_STEP)}
          disabled={zoom <= MIN_IMAGE_ZOOM}
          aria-label="缩小图片"
          className="flex h-9 w-9 items-center justify-center transition-colors hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:cursor-not-allowed disabled:opacity-35"
        >
          <ZoomOut className="h-5 w-5" aria-hidden="true" />
        </button>
        <span
          className="min-w-14 text-center font-mono text-xs font-bold"
          aria-live="polite"
        >
          {Math.round(zoom * 100)}%
        </span>
        <button
          type="button"
          onClick={() => changeZoom(zoom + IMAGE_ZOOM_STEP)}
          disabled={zoom >= MAX_IMAGE_ZOOM}
          aria-label="放大图片"
          className="flex h-9 w-9 items-center justify-center transition-colors hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:cursor-not-allowed disabled:opacity-35"
        >
          <ZoomIn className="h-5 w-5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={resetZoom}
          disabled={zoom === MIN_IMAGE_ZOOM && offset.x === 0 && offset.y === 0}
          aria-label="重置图片缩放"
          className="flex h-9 w-9 items-center justify-center border-l border-white/20 transition-colors hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:cursor-not-allowed disabled:opacity-35"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
