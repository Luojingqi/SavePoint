"use client";

import type { StaticImageData } from "next/image";
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  type CarouselApi,
} from "@/components/ui/carousel";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  ImageZoomPreview,
  MIN_IMAGE_ZOOM,
} from "@/components/image-zoom-preview";
import { ProgressiveImage } from "@/components/progressive-image";
import { cn } from "@/lib/utils";

export interface ContentGalleryImage {
  src: string | StaticImageData;
  alt: string;
  caption?: ReactNode;
}

export interface ContentImageGalleryProps {
  images: readonly ContentGalleryImage[];
  ariaLabel?: string;
  aspectRatio?: CSSProperties["aspectRatio"];
  imageFit?: "contain" | "cover";
  maxIndicators?: number;
  startIndex?: number;
  priorityFirstImage?: boolean;
  className?: string;
}

interface IndicatorWindow {
  start: number;
  end: number;
}

const PREVIEW_HISTORY_STATE_KEY = "__contentImageGalleryPreview";

function getIndicatorWindow(
  total: number,
  current: number,
  requestedMaximum: number,
): IndicatorWindow {
  const maximum = Number.isFinite(requestedMaximum)
    ? Math.max(3, Math.floor(requestedMaximum))
    : 7;

  if (total <= maximum) {
    return { start: 0, end: total };
  }

  const centeredStart = current - Math.floor(maximum / 2);
  const start = Math.min(Math.max(centeredStart, 0), total - maximum);

  return { start, end: start + maximum };
}

function getImageKey(image: ContentGalleryImage, index: number) {
  const source = typeof image.src === "string" ? image.src : image.src.src;
  return `${source}-${index}`;
}

/** 用于项目与文章正文的响应式图片浏览组件。 */
export function ContentImageGallery({
  images,
  ariaLabel = "图片展示",
  aspectRatio,
  imageFit = "contain",
  maxIndicators = 7,
  startIndex = 0,
  priorityFirstImage = false,
  className,
}: ContentImageGalleryProps) {
  const total = images.length;
  const safeStartIndex = Math.min(
    Math.max(Math.floor(startIndex) || 0, 0),
    Math.max(total - 1, 0),
  );
  const [api, setApi] = useState<CarouselApi>();
  const [currentIndex, setCurrentIndex] = useState(safeStartIndex);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [previewApi, setPreviewApi] = useState<CarouselApi>();
  const [previewStartIndex, setPreviewStartIndex] = useState(safeStartIndex);
  const [previewIndex, setPreviewIndex] = useState(safeStartIndex);
  const previewHistoryId = useId();
  const previewHistoryHash = `image-preview-${previewHistoryId.replaceAll(":", "")}`;
  const ownsPreviewHistoryEntry = useRef(false);
  const previewZoomRef = useRef(MIN_IMAGE_ZOOM);
  const [isPreviewZoomed, setIsPreviewZoomed] = useState(false);
  const handlePreviewZoomChange = useCallback((zoom: number) => {
    previewZoomRef.current = zoom;
    setIsPreviewZoomed(zoom > MIN_IMAGE_ZOOM);
  }, []);

  useEffect(() => {
    if (!api) return;

    const updateCurrentIndex = () => {
      setCurrentIndex(api.selectedScrollSnap());
    };

    updateCurrentIndex();
    api.on("select", updateCurrentIndex);
    api.on("reInit", updateCurrentIndex);

    return () => {
      api.off("select", updateCurrentIndex);
      api.off("reInit", updateCurrentIndex);
    };
  }, [api]);

  useEffect(() => {
    if (!previewApi) return;

    const syncPreviewIndex = () => {
      setPreviewIndex(previewApi.selectedScrollSnap());
    };

    const handlePreviewSelect = () => {
      syncPreviewIndex();
      handlePreviewZoomChange(MIN_IMAGE_ZOOM);
    };

    syncPreviewIndex();
    previewApi.on("select", handlePreviewSelect);
    previewApi.on("reInit", syncPreviewIndex);

    return () => {
      previewApi.off("select", handlePreviewSelect);
      previewApi.off("reInit", syncPreviewIndex);
    };
  }, [handlePreviewZoomChange, previewApi]);

  useEffect(() => {
    if (!isPreviewOpen) return;

    const handlePopState = (event: PopStateEvent) => {
      if (
        ownsPreviewHistoryEntry.current &&
        event.state?.[PREVIEW_HISTORY_STATE_KEY] !== previewHistoryId
      ) {
        ownsPreviewHistoryEntry.current = false;
        setIsPreviewOpen(false);
        api?.scrollTo(previewIndex);
        setPreviewApi(undefined);
        handlePreviewZoomChange(MIN_IMAGE_ZOOM);
      }
    };

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [api, handlePreviewZoomChange, isPreviewOpen, previewHistoryId, previewIndex]);

  const resolvedAspectRatio = useMemo(() => {
    if (aspectRatio) return aspectRatio;

    const firstSource = images[0]?.src;
    if (firstSource && typeof firstSource !== "string") {
      return `${firstSource.width} / ${firstSource.height}`;
    }

    return "16 / 9";
  }, [aspectRatio, images]);

  const indicatorWindow = getIndicatorWindow(
    total,
    currentIndex,
    maxIndicators,
  );
  const activeImage = images[currentIndex] ?? images[0];
  const activePreviewImage = images[previewIndex] ?? images[0];

  const openPreview = (index: number) => {
    handlePreviewZoomChange(MIN_IMAGE_ZOOM);
    setPreviewStartIndex(index);
    setPreviewIndex(index);

    if (!isPreviewOpen) {
      const previewUrl = new URL(window.location.href);
      previewUrl.hash = previewHistoryHash;

      window.history.pushState(
        {
          ...window.history.state,
          [PREVIEW_HISTORY_STATE_KEY]: previewHistoryId,
        },
        "",
        `${previewUrl.pathname}${previewUrl.search}${previewUrl.hash}`,
      );
      ownsPreviewHistoryEntry.current = true;
    }

    setIsPreviewOpen(true);
  };

  const handlePreviewOpenChange = (open: boolean) => {
    if (!open && ownsPreviewHistoryEntry.current) {
      ownsPreviewHistoryEntry.current = false;
      window.history.back();
    }

    setIsPreviewOpen(open);

    if (!open) {
      api?.scrollTo(previewIndex);
      setPreviewApi(undefined);
      handlePreviewZoomChange(MIN_IMAGE_ZOOM);
    }
  };

  if (total === 0) return null;

  return (
    <figure
      className={cn(
        "group/image-gallery pixel-card my-8 overflow-hidden [image-rendering:auto]",
        className,
      )}
    >
      <Carousel
        setApi={setApi}
        opts={{
          align: "start",
          containScroll: "trimSnaps",
          loop: total > 1,
          startIndex: safeStartIndex,
        }}
        aria-label={ariaLabel}
      >
        <CarouselContent className="ml-0">
          {images.map((image, index) => (
            <CarouselItem
              key={getImageKey(image, index)}
              className="pl-0"
              aria-label={`第 ${index + 1} 张，共 ${total} 张`}
            >
              <button
                type="button"
                onClick={() => openPreview(index)}
                aria-label={`全屏查看：${image.alt}`}
                className="relative block w-full cursor-zoom-in overflow-hidden bg-muted/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent"
                style={{ aspectRatio: resolvedAspectRatio }}
              >
                <ProgressiveImage
                  src={image.src}
                  alt={image.alt}
                  fill
                  sizes="(max-width: 768px) 100vw, 960px"
                  priority={priorityFirstImage && index === 0}
                  draggable={false}
                  containerClassName="absolute inset-0"
                  className={cn(
                    "select-none !m-0 !border-0 !bg-transparent !shadow-none",
                    imageFit === "cover" ? "object-cover" : "object-contain",
                  )}
                />
              </button>
            </CarouselItem>
          ))}
        </CarouselContent>

        <span
          aria-live="polite"
          aria-atomic="true"
          className="pointer-events-none absolute right-3 top-3 z-10 border border-white/20 bg-black/65 px-2.5 py-1 font-mono text-xs font-bold tracking-[0.08em] text-white opacity-0 shadow-md backdrop-blur-sm transition-opacity group-hover/image-gallery:opacity-100"
        >
          {currentIndex + 1} / {total}
        </span>

        {total > 1 && (
          <>
            <button
              type="button"
              onClick={() => api?.scrollPrev()}
              aria-label="上一张图片"
              className="pointer-events-none absolute left-3 top-1/2 z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center border-2 border-white/30 bg-black/60 text-white opacity-0 shadow-lg backdrop-blur-sm transition-[opacity,background-color,border-color] hover:border-white/70 hover:bg-black/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent md:flex md:group-hover/image-gallery:pointer-events-auto md:group-hover/image-gallery:opacity-100"
            >
              <ChevronLeft className="h-6 w-6" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => api?.scrollNext()}
              aria-label="下一张图片"
              className="pointer-events-none absolute right-3 top-1/2 z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center border-2 border-white/30 bg-black/60 text-white opacity-0 shadow-lg backdrop-blur-sm transition-[opacity,background-color,border-color] hover:border-white/70 hover:bg-black/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent md:flex md:group-hover/image-gallery:pointer-events-auto md:group-hover/image-gallery:opacity-100"
            >
              <ChevronRight className="h-6 w-6" aria-hidden="true" />
            </button>
          </>
        )}
      </Carousel>

      {activeImage?.caption !== undefined && (
        <figcaption className="border-t-2 border-border bg-card/95 px-4 py-3 text-sm leading-6 text-muted-foreground">
          {activeImage.caption}
        </figcaption>
      )}

      <div
        className="flex min-h-8 items-center justify-center gap-1.5 border-t-2 border-border bg-muted/80 px-3 py-2"
        aria-label={`当前为第 ${currentIndex + 1} 张，共 ${total} 张`}
      >
        {images.map((image, index) => {
          const isCurrent = index === currentIndex;
          const isVisibleOnMobile =
            index >= indicatorWindow.start && index < indicatorWindow.end;
          const isTruncatedEdge =
            (index === indicatorWindow.start && indicatorWindow.start > 0) ||
            (index === indicatorWindow.end - 1 && indicatorWindow.end < total);

          return (
            <button
              key={getImageKey(image, index)}
              type="button"
              onClick={() => api?.scrollTo(index)}
              aria-label={`查看第 ${index + 1} 张图片：${image.alt}`}
              aria-current={isCurrent ? "true" : undefined}
              className={cn(
                "h-2 touch-manipulation border border-muted-foreground/30 transition-[width,transform,background-color,opacity] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-muted",
                isVisibleOnMobile ? "block" : "hidden",
                isCurrent
                  ? "w-6 border-primary bg-primary"
                  : "w-2.5 bg-muted-foreground/35 hover:bg-muted-foreground/60",
                isTruncatedEdge && !isCurrent && "scale-x-75 opacity-60",
              )}
            />
          );
        })}
      </div>

      <Dialog open={isPreviewOpen} onOpenChange={handlePreviewOpenChange}>
        <DialogContent
          onKeyDown={(event) => {
            if (event.defaultPrevented) return;

            if (event.key === "ArrowLeft") {
              event.preventDefault();
              previewApi?.scrollPrev();
            } else if (event.key === "ArrowRight") {
              event.preventDefault();
              previewApi?.scrollNext();
            }
          }}
          className="h-[100dvh] w-screen max-w-none gap-0 overflow-hidden border-0 bg-black/95 p-0 text-white shadow-none sm:rounded-none [&>button]:right-4 [&>button]:top-4 [&>button]:z-30 [&>button]:border [&>button]:border-white/30 [&>button]:bg-black/60 [&>button]:p-2 [&>button]:text-white [&>button]:opacity-100 [&>button>svg]:h-5 [&>button>svg]:w-5"
        >
          <DialogTitle className="sr-only">
            {activePreviewImage?.alt ?? ariaLabel}
          </DialogTitle>
          <DialogDescription className="sr-only">
            全屏图片预览。使用滚轮或缩放按钮调整大小，放大后可拖拽图片，双击可切换缩放；可滑动图片或使用左右方向键切换。
          </DialogDescription>

          <Carousel
            setApi={setPreviewApi}
            opts={{
              align: "start",
              containScroll: "trimSnaps",
              loop: total > 1,
              startIndex: previewStartIndex,
              watchDrag: isPreviewZoomed
                ? false
                : () => previewZoomRef.current <= MIN_IMAGE_ZOOM,
            }}
            className="h-full w-full"
            aria-label={`${ariaLabel}全屏预览`}
          >
            <CarouselContent className="ml-0">
              {images.map((image, index) => (
                <CarouselItem
                  key={`preview-${getImageKey(image, index)}`}
                  className="pl-0"
                  aria-label={`第 ${index + 1} 张，共 ${total} 张`}
                >
                  <div className="relative h-[100dvh] w-full select-none p-4 sm:p-8 md:p-12">
                    <ImageZoomPreview
                      src={image.src}
                      alt={image.alt}
                      resetKey={`${isPreviewOpen}-${index === previewIndex}`}
                      onZoomChange={
                        index === previewIndex
                          ? handlePreviewZoomChange
                          : undefined
                      }
                    />
                  </div>
                </CarouselItem>
              ))}
            </CarouselContent>

            <span
              aria-live="polite"
              aria-atomic="true"
              className="pointer-events-none absolute right-16 top-4 z-20 border border-white/30 bg-black/60 px-3 py-1.5 font-mono text-sm font-bold tracking-[0.08em] text-white backdrop-blur-sm"
            >
              {previewIndex + 1} / {total}
            </span>

            {total > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => previewApi?.scrollPrev()}
                  aria-label="上一张图片"
                  className="absolute left-4 top-1/2 z-20 hidden h-12 w-12 -translate-y-1/2 items-center justify-center border border-white/30 bg-black/60 text-white backdrop-blur-sm transition-colors hover:border-white/70 hover:bg-black/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent md:flex"
                >
                  <ChevronLeft className="h-7 w-7" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => previewApi?.scrollNext()}
                  aria-label="下一张图片"
                  className="absolute right-4 top-1/2 z-20 hidden h-12 w-12 -translate-y-1/2 items-center justify-center border border-white/30 bg-black/60 text-white backdrop-blur-sm transition-colors hover:border-white/70 hover:bg-black/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent md:flex"
                >
                  <ChevronRight className="h-7 w-7" aria-hidden="true" />
                </button>
              </>
            )}

            {activePreviewImage?.caption !== undefined && (
              <div className="pointer-events-none absolute inset-x-4 bottom-4 z-20 mx-auto max-w-3xl bg-black/65 px-4 py-3 text-center text-sm leading-6 text-white/85 backdrop-blur-sm">
                {activePreviewImage.caption}
              </div>
            )}
          </Carousel>
        </DialogContent>
      </Dialog>
    </figure>
  );
}
