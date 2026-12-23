"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { ChevronDownIcon, ChevronUpIcon } from "lucide-react";
import { PixelWindowIndicator } from "@/components/pixel-window-indicator";
import { useFocusRing } from "@/hooks/use-focus-ring";
import { cn } from "@/lib/utils";

const collapsedCodeBlockHeight = 384;

interface CodeBlockProps extends ComponentPropsWithoutRef<"pre"> {
  "data-code-name"?: string;
}

/** 为构建期高亮后的 MDX 代码提供标题、折叠和局部全选交互。 */
export function CodeBlock({
  children,
  className,
  onBlur,
  onFocus,
  onKeyDown,
  onPointerDown,
  "data-code-name": codeNameProperty,
  ...props
}: CodeBlockProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const preRef = useRef<HTMLPreElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [hasOverflow, setHasOverflow] = useState(false);
  const { isFocusVisible, focusProps } = useFocusRing<HTMLPreElement>({
    onFocus,
    onBlur,
  });
  const codeName = codeNameProperty?.trim() || "CODE";

  const measureOverflow = useCallback(() => {
    const pre = preRef.current;
    if (!pre) return;

    const nextHasOverflow = pre.scrollHeight > collapsedCodeBlockHeight + 1;
    setHasOverflow(nextHasOverflow);

    if (!nextHasOverflow) setExpanded(false);
  }, []);

  useEffect(() => {
    const pre = preRef.current;
    if (!pre) return;

    measureOverflow();

    const resizeObserver = new ResizeObserver(measureOverflow);
    resizeObserver.observe(pre);
    let disposed = false;
    void document.fonts?.ready.then(() => {
      if (!disposed) measureOverflow();
    });

    return () => {
      disposed = true;
      resizeObserver.disconnect();
    };
  }, [measureOverflow]);

  const handleKeyDown = (event: KeyboardEvent<HTMLPreElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented) return;

    const selectAllCode =
      (event.ctrlKey || event.metaKey) &&
      !event.altKey &&
      event.key.toLowerCase() === "a";

    if (!selectAllCode || !preRef.current) return;

    const selectionTarget =
      preRef.current.querySelector("code") ?? preRef.current;
    const selection = window.getSelection();
    if (!selection) return;

    const range = document.createRange();
    range.selectNodeContents(selectionTarget);
    selection.removeAllRanges();
    selection.addRange(range);
    event.preventDefault();
  };

  const handlePointerDown = (event: PointerEvent<HTMLPreElement>) => {
    onPointerDown?.(event);
    if (event.defaultPrevented || event.button !== 0) return;

    preRef.current?.focus({ preventScroll: true });
  };

  const collapseCodeBlock = useCallback(() => {
    const section = sectionRef.current;
    if (!section) {
      setExpanded(false);
      return;
    }

    const previousRect = section.getBoundingClientRect();
    const previousHeight = previousRect.height;
    const previousScrollY = window.scrollY;
    const sectionTop = previousScrollY + previousRect.top;
    const headerOffset = window.matchMedia("(min-width: 640px)").matches
      ? 72
      : 64;

    setExpanded(false);

    window.requestAnimationFrame(() => {
      const nextSection = sectionRef.current;
      if (!nextSection) return;

      const removedHeight = Math.max(
        0,
        previousHeight - nextSection.getBoundingClientRect().height,
      );
      const adjustedScrollY = Math.max(
        sectionTop - headerOffset,
        previousScrollY - removedHeight,
      );

      window.scrollTo({ top: adjustedScrollY, behavior: "auto" });
    });
  }, []);

  return (
    <section
      ref={sectionRef}
      role="group"
      aria-label={`${codeName} 代码块`}
      className="code-block my-6 overflow-hidden border-2 border-border bg-muted/90 shadow-[5px_5px_0_0_hsl(var(--shadow-color)/0.24),0_0_20px_hsl(var(--shadow-glow-color)/0.08)]"
    >
      <div className="flex min-h-11 items-center gap-3 border-b-2 border-border bg-gradient-to-r from-primary/[0.12] via-card/95 to-accent/10 px-3 py-2">
        <PixelWindowIndicator />
        <span className="font-mono text-[0.65rem] font-bold tracking-[0.16em] text-muted-foreground">
          Code
        </span>

        <div className="ml-auto flex min-w-0 items-center gap-2">
          {hasOverflow && (
            <button
              type="button"
              aria-expanded={expanded}
              onClick={() =>
                expanded ? collapseCodeBlock() : setExpanded(true)
              }
              className="flex h-7 shrink-0 items-center gap-1 border border-border bg-background/75 px-2 font-pixel text-[0.65rem] font-bold tracking-[0.06em] text-muted-foreground shadow-[2px_2px_0_hsl(var(--shadow-color)/0.25)] transition-[color,background-color,border-color,box-shadow] hover:border-accent hover:bg-accent/10 hover:text-foreground hover:shadow-[1px_1px_0_hsl(var(--shadow-color)/0.2),0_0_10px_hsl(var(--shadow-highlight-color)/0.14)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              {expanded ? (
                <ChevronUpIcon className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <ChevronDownIcon className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {expanded ? "收起" : "展开"}
            </button>
          )}

          <span className="min-w-0 break-all border border-primary/40 bg-primary/10 px-2 py-1 text-right font-mono text-[0.65rem] font-bold tracking-[0.1em] text-primary">
            {codeName}
          </span>
        </div>
      </div>

      <div
        className={cn(
          "code-block-viewport overflow-auto bg-muted/70",
          expanded ? "max-h-none" : "max-h-96",
        )}
      >
        <pre
          {...props}
          ref={preRef}
          tabIndex={0}
          onFocus={focusProps.onFocus}
          onBlur={focusProps.onBlur}
          onKeyDown={handleKeyDown}
          onPointerDown={handlePointerDown}
          className={cn(
            "modality-focus-target !m-0 !w-max !min-w-full !overflow-visible !border-0 !bg-transparent !p-0 text-sm leading-6",
            isFocusVisible && "outline-none ring-2 ring-inset ring-accent",
            className,
          )}
        >
          {children}
        </pre>
      </div>
    </section>
  );
}
