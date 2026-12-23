"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent,
} from "react";
import { WrenchIcon } from "lucide-react";
import { ProgressiveImage } from "@/components/progressive-image";
import {
  ToolCardVideoBackground,
  type ToolCardVideoBackgroundHandle,
} from "@/components/tool-card-video-background";
import { useFocusRing } from "@/hooks/use-focus-ring";
import type { Tool } from "@/lib/tools";
import { cn } from "@/lib/utils";

interface ToolCardProps {
  tool: Tool;
  showBackground?: boolean;
}

let latestDeferredNavigationRequest = 0;

function usePrefersReducedMotion(enabled: boolean) {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    if (!enabled) {
      return;
    }

    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updatePreference = () => setPrefersReducedMotion(mediaQuery.matches);

    updatePreference();
    mediaQuery.addEventListener("change", updatePreference);

    return () => mediaQuery.removeEventListener("change", updatePreference);
  }, [enabled]);

  return prefersReducedMotion;
}

export function ToolCard({ tool, showBackground = false }: ToolCardProps) {
  const router = useRouter();
  const href = `/tools/${tool.slug}`;
  const videoBackgroundRef = useRef<ToolCardVideoBackgroundHandle>(null);
  const lastPointerTypeRef = useRef<string | null>(null);
  const hasImageBackground =
    showBackground && Boolean(tool.backgroundImageUrl);
  const hasVideoBackground = Boolean(
    showBackground &&
      tool.backgroundVideoUrl &&
      tool.backgroundVideoLoopStartSeconds !== undefined &&
      tool.backgroundVideoLoopEndSeconds !== undefined,
  );
  const hasBackground = hasImageBackground || hasVideoBackground;
  const prefersReducedMotion = usePrefersReducedMotion(hasVideoBackground);
  const [isPointerActive, setIsPointerActive] = useState(false);
  const [isNavigationPending, setIsNavigationPending] = useState(false);
  const { isFocusVisible, focusProps } = useFocusRing<HTMLAnchorElement>();
  const canPlayVideo = hasVideoBackground && !prefersReducedMotion;
  const shouldPlayVideo =
    canPlayVideo &&
    !isNavigationPending &&
    (isPointerActive || isFocusVisible);
  const number = String(tool.order).padStart(2, "0");

  function handlePointerEnter(event: PointerEvent<HTMLAnchorElement>) {
    lastPointerTypeRef.current = event.pointerType;

    if (event.pointerType === "touch" || !canPlayVideo) {
      return;
    }

    setIsPointerActive(true);
  }

  function handlePointerDown(event: PointerEvent<HTMLAnchorElement>) {
    lastPointerTypeRef.current = event.pointerType;
  }

  function handlePointerLeave() {
    setIsPointerActive(false);
  }

  function handleClick(event: ReactMouseEvent<HTMLAnchorElement>) {
    const isPointerClick = event.detail > 0;

    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      (isPointerClick && lastPointerTypeRef.current === "touch") ||
      !canPlayVideo
    ) {
      return;
    }

    const navigationRequest = latestDeferredNavigationRequest + 1;
    latestDeferredNavigationRequest = navigationRequest;

    const willNavigateAfterOutro =
      videoBackgroundRef.current?.playOutroBeforeNavigation(() => {
        if (navigationRequest === latestDeferredNavigationRequest) {
          router.push(href);
        }
      }) ?? false;

    if (!willNavigateAfterOutro) {
      return;
    }

    event.preventDefault();
    setIsPointerActive(false);
    setIsNavigationPending(true);
  }

  return (
    <Link
      href={href}
      className={cn(
        "modality-focus-target group relative isolate grid h-full min-h-40 grid-cols-[3.75rem_minmax(0,1fr)] items-start gap-x-4 overflow-hidden bg-card/95 p-5 transition-colors duration-200 hover:bg-secondary/45",
        isFocusVisible && "bg-secondary/45 outline-none",
      )}
      onPointerEnter={handlePointerEnter}
      onPointerDown={handlePointerDown}
      onPointerLeave={handlePointerLeave}
      onPointerCancel={handlePointerLeave}
      onFocus={focusProps.onFocus}
      onBlur={focusProps.onBlur}
      onClick={handleClick}
    >
      {hasBackground ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
        >
          {hasImageBackground && tool.backgroundImageUrl ? (
            <ProgressiveImage
              src={tool.backgroundImageUrl}
              alt=""
              fill
              sizes="(min-width: 1024px) 384px, (min-width: 640px) 50vw, 100vw"
              containerClassName="absolute inset-0"
              className="object-cover"
            />
          ) : null}

          {hasVideoBackground &&
          tool.backgroundVideoUrl &&
          tool.backgroundVideoLoopStartSeconds !== undefined &&
          tool.backgroundVideoLoopEndSeconds !== undefined ? (
            <ToolCardVideoBackground
              ref={videoBackgroundRef}
              src={tool.backgroundVideoUrl}
              safariSrc={tool.backgroundVideoSafariUrl}
              loopStartSeconds={tool.backgroundVideoLoopStartSeconds}
              loopEndSeconds={tool.backgroundVideoLoopEndSeconds}
              active={shouldPlayVideo}
              enabled={canPlayVideo}
              preload={hasImageBackground ? "metadata" : "auto"}
            />
          ) : null}

          <span className="absolute inset-0 bg-gradient-to-r from-card/90 via-card/80 to-card/70" />
        </span>
      ) : null}

      <span
        className={cn(
          "pointer-events-none absolute inset-y-0 left-0 z-20 w-1 origin-bottom scale-y-0 bg-accent transition-transform duration-200 group-hover:scale-y-100",
          isFocusVisible && "scale-y-100",
        )}
      />

      <span className="absolute right-4 top-4 z-20 font-mono text-xs font-bold tracking-[0.12em] text-primary">
        {number}
        <span className="absolute -right-1 -top-1 h-1 w-1 bg-accent shadow-[0_0_8px_hsl(var(--shadow-highlight-color)/0.8)]" />
      </span>

      <span
        className={cn(
          "relative z-10 flex h-14 w-14 items-center justify-center overflow-hidden border-2 border-border bg-muted text-muted-foreground transition-colors duration-200 group-hover:border-accent group-hover:text-primary",
          isFocusVisible && "border-accent text-primary",
        )}
      >
        {tool.iconUrl ? (
          <ProgressiveImage
            src={tool.iconUrl}
            alt=""
            width={36}
            height={36}
            containerClassName="h-9 w-9"
            className="h-9 w-9 object-contain [image-rendering:pixelated]"
          />
        ) : (
          <WrenchIcon className="h-7 w-7" />
        )}
      </span>

      <div className="relative z-10 min-w-0 pr-7">
        <h3
          className={cn(
            "text-base font-bold leading-snug transition-colors group-hover:text-primary",
            isFocusVisible && "text-primary",
          )}
        >
          {tool.title}
        </h3>
        <p className="mt-2 text-xs leading-5 text-muted-foreground">
          {tool.description}
        </p>
      </div>

      <span
        className={cn(
          "pointer-events-none absolute inset-0 z-30 ring-accent",
          isFocusVisible && "ring-2 ring-inset",
        )}
      />
    </Link>
  );
}
