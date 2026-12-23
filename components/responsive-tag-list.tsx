"use client";

import { useLayoutEffect, useRef, useState } from "react";

interface ResponsiveTagListProps {
  tags: readonly string[];
}

const tagClassName =
  "shrink-0 whitespace-nowrap border border-border bg-secondary px-2 py-0.5 text-xs font-medium leading-5 text-primary";
const overflowClassName =
  "shrink-0 whitespace-nowrap border border-border bg-muted px-2 py-0.5 text-xs leading-5 text-muted-foreground";

export function ResponsiveTagList({ tags }: ResponsiveTagListProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const rowRef = useRef<HTMLDivElement>(null);
  const tagMeasureRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const overflowMeasureRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const [visibleCount, setVisibleCount] = useState(tags.length);

  useLayoutEffect(() => {
    const container = containerRef.current;
    const row = rowRef.current;

    if (!container || !row) return;

    const calculateVisibleCount = () => {
      const availableWidth = container.clientWidth;
      const gap = Number.parseFloat(window.getComputedStyle(row).columnGap) || 0;
      const tagWidths = tags.map(
        (_, index) => tagMeasureRefs.current[index]?.getBoundingClientRect().width ?? 0,
      );

      if (availableWidth === 0 || tagWidths.some((width) => width === 0)) return;

      const allTagsWidth =
        tagWidths.reduce((total, width) => total + width, 0) +
        gap * Math.max(tags.length - 1, 0);

      if (allTagsWidth <= availableWidth) {
        setVisibleCount(tags.length);
        return;
      }

      for (let count = tags.length - 1; count >= 0; count -= 1) {
        const hiddenCount = tags.length - count;
        const visibleTagsWidth = tagWidths
          .slice(0, count)
          .reduce((total, width) => total + width, 0);
        const overflowWidth =
          overflowMeasureRefs.current[hiddenCount - 1]?.getBoundingClientRect().width ?? 0;
        const requiredWidth = visibleTagsWidth + overflowWidth + gap * count;

        if (requiredWidth <= availableWidth) {
          setVisibleCount(count);
          return;
        }
      }

      setVisibleCount(0);
    };

    calculateVisibleCount();

    const resizeObserver = new ResizeObserver(calculateVisibleCount);
    resizeObserver.observe(container);

    let cancelled = false;
    document.fonts?.ready.then(() => {
      if (!cancelled) calculateVisibleCount();
    });

    return () => {
      cancelled = true;
      resizeObserver.disconnect();
    };
  }, [tags]);

  const hiddenCount = tags.length - visibleCount;

  return (
    <div
      ref={containerRef}
      className="relative mt-auto min-w-0 overflow-hidden"
      aria-label={`标签：${tags.join("、")}`}
    >
      <div ref={rowRef} className="flex flex-nowrap gap-1.5" aria-hidden="true">
        {tags.slice(0, visibleCount).map((tag) => (
          <span key={tag} className={tagClassName}>
            {tag}
          </span>
        ))}
        {hiddenCount > 0 && (
          <span className={overflowClassName} title={tags.slice(visibleCount).join("、")}>
            +{hiddenCount}
          </span>
        )}
      </div>

      <div className="pointer-events-none invisible absolute left-0 top-0 flex w-max" aria-hidden="true">
        {tags.map((tag, index) => (
          <span
            key={`tag-${tag}`}
            ref={(element) => {
              tagMeasureRefs.current[index] = element;
            }}
            className={tagClassName}
          >
            {tag}
          </span>
        ))}
        {tags.map((_, index) => (
          <span
            key={`overflow-${index + 1}`}
            ref={(element) => {
              overflowMeasureRefs.current[index] = element;
            }}
            className={overflowClassName}
          >
            +{index + 1}
          </span>
        ))}
      </div>
    </div>
  );
}
