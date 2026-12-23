"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface CardTitleProps {
  title: string;
}

/** Shared two-line card title that reveals its full value only when clipped. */
export function CardTitle({ title }: CardTitleProps) {
  const titleRef = useRef<HTMLHeadingElement>(null);
  const [clipped, setClipped] = useState(false);

  const measureClipping = useCallback(() => {
    const element = titleRef.current;
    if (!element) return;

    setClipped(
      element.scrollHeight > element.clientHeight + 1 ||
        element.scrollWidth > element.clientWidth + 1,
    );
  }, []);

  useEffect(() => {
    const element = titleRef.current;
    if (!element) return;

    measureClipping();
    const resizeObserver = new ResizeObserver(measureClipping);
    resizeObserver.observe(element);

    let disposed = false;
    void document.fonts?.ready.then(() => {
      if (!disposed) measureClipping();
    });

    return () => {
      disposed = true;
      resizeObserver.disconnect();
    };
  }, [measureClipping, title]);

  return (
    <TooltipProvider delayDuration={180} skipDelayDuration={80}>
      <Tooltip>
        <TooltipTrigger asChild>
          <h3
            ref={titleRef}
            className="mb-1 line-clamp-2 text-lg font-bold leading-snug transition-colors group-hover:text-primary"
          >
            {title}
          </h3>
        </TooltipTrigger>
        {clipped && (
          <TooltipContent
            side="top"
            className="max-w-[min(28rem,calc(100vw-2rem))] rounded-none border-accent/50 bg-popover/95 px-3 py-2 font-pixel text-sm leading-6 shadow-[3px_3px_0_hsl(var(--shadow-color)/0.3)] backdrop-blur-sm"
          >
            {title}
          </TooltipContent>
        )}
      </Tooltip>
    </TooltipProvider>
  );
}
