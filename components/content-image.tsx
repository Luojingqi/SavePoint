"use client";

import type { StaticImageData } from "next/image";
import type { ReactNode } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { ImageZoomPreview } from "@/components/image-zoom-preview";
import { ProgressiveImage } from "@/components/progressive-image";
import { cn } from "@/lib/utils";

export interface ContentImageProps {
  src: string | StaticImageData;
  alt: string;
  /** 各屏幕下的展示宽度，例如 "70%"、"36rem"，最多占满正文。 */
  width?: string;
  caption?: ReactNode;
  priority?: boolean;
  className?: string;
}

/** 可调整正文占比、点击后全屏预览的单张内容图片。 */
export function ContentImage({
  src,
  alt,
  width = "100%",
  caption,
  priority = false,
  className,
}: ContentImageProps) {
  return (
    <Dialog>
      <figure
        className={cn("content-image mx-auto my-8", className)}
        style={{ width, maxWidth: "100%" }}
      >
        <DialogTrigger asChild>
          <button
            type="button"
            aria-label={`全屏查看：${alt}`}
            className="group/content-image block w-full cursor-zoom-in overflow-hidden border-2 border-accent/60 bg-muted shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            <ProgressiveImage
              src={src}
              alt={alt}
              sizes="(max-width: 639px) 100vw, 896px"
              priority={priority}
              draggable={false}
              containerClassName="w-full"
              className="!m-0 h-auto w-full select-none !border-0 !bg-transparent !shadow-none transition-transform duration-200 group-hover/content-image:scale-[1.01] motion-reduce:transform-none"
            />
          </button>
        </DialogTrigger>

        {caption !== undefined && (
          <figcaption className="border-x-2 border-b-2 border-border bg-card/95 px-4 py-3 text-center text-sm leading-6 text-muted-foreground">
            {caption}
          </figcaption>
        )}
      </figure>

      <DialogContent className="h-[100dvh] w-screen max-w-none gap-0 overflow-hidden border-0 bg-black/95 p-0 text-white shadow-none sm:rounded-none [&>button]:right-4 [&>button]:top-4 [&>button]:z-20 [&>button]:border [&>button]:border-white/30 [&>button]:bg-black/60 [&>button]:p-2 [&>button]:text-white [&>button]:opacity-100 [&>button>svg]:h-5 [&>button>svg]:w-5">
        <DialogTitle className="sr-only">{alt}</DialogTitle>
        <DialogDescription className="sr-only">
          全屏图片预览。使用滚轮或缩放按钮调整大小，放大后可拖拽图片，双击可切换缩放；按 Esc 或点击关闭按钮退出。
        </DialogDescription>

        <ImageZoomPreview src={src} alt={alt} />

        {caption !== undefined && (
          <div className="pointer-events-none absolute inset-x-4 bottom-4 z-10 mx-auto max-w-3xl bg-black/65 px-4 py-3 text-center text-sm leading-6 text-white/85 backdrop-blur-sm">
            {caption}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
