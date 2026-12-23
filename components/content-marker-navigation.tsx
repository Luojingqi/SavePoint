"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  ListTreeIcon,
} from "lucide-react";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

interface ContentMarkerNavigationProps {
  children: ReactNode;
  className?: string;
  defaultExpanded?: boolean;
}

interface DiscoveredMarker {
  key: string;
  title: string;
  id?: string;
  element: HTMLElement;
}

const markerSelector = "[data-content-marker]";
const expandedPreferenceKey = "savepoint-content-markers-expanded";

function isMarkerVisible(element: HTMLElement): boolean {
  return (
    element.getClientRects().length > 0 &&
    window.getComputedStyle(element).visibility !== "hidden"
  );
}

const collapsedMarkerBaseWidth = 16;
const collapsedMarkerPeakWidth = 32;
const collapsedMarkerInfluenceRadius = 3;
const collapsedMarkerSigma = 1.35;

function getCollapsedMarkerWidth(
  markerIndex: number,
  activeMarkerIndex: number,
  hoveredMarkerIndex: number,
): number {
  const emphasizedIndexes = Array.from(
    new Set([activeMarkerIndex, hoveredMarkerIndex].filter((index) => index >= 0)),
  );

  const influence = emphasizedIndexes.reduce((strongestInfluence, index) => {
    const distance = Math.abs(markerIndex - index);
    if (distance > collapsedMarkerInfluenceRadius) {
      return strongestInfluence;
    }

    const gaussianInfluence = Math.exp(
      -(distance * distance) /
        (2 * collapsedMarkerSigma * collapsedMarkerSigma),
    );

    return Math.max(strongestInfluence, gaussianInfluence);
  }, 0);

  return (
    collapsedMarkerBaseWidth +
    (collapsedMarkerPeakWidth - collapsedMarkerBaseWidth) * influence
  );
}

/**
 * 自动发现正文中的 ContentMarker，并在视口左侧提供可折叠的节点导航。
 */
export function ContentMarkerNavigation({
  children,
  className,
  defaultExpanded = false,
}: ContentMarkerNavigationProps) {
  const scopeRef = useRef<HTMLDivElement>(null);
  const markerKeysRef = useRef(new WeakMap<HTMLElement, string>());
  const markerSequenceRef = useRef(0);
  const animationFrameRef = useRef<number | undefined>(undefined);
  const [markers, setMarkers] = useState<DiscoveredMarker[]>([]);
  const [activeMarkerKey, setActiveMarkerKey] = useState<string>();
  const [hoveredMarkerKey, setHoveredMarkerKey] = useState<string>();
  const [expanded, setExpanded] = useState(defaultExpanded);
  const [mobileNavigationOpen, setMobileNavigationOpen] = useState(false);

  const scanMarkers = useCallback(() => {
    const scope = scopeRef.current;
    if (!scope) return;

    const nextMarkers = Array.from(
      scope.querySelectorAll<HTMLElement>(markerSelector),
    )
      .filter(
        (element) =>
          element.closest<HTMLElement>("[data-content-marker-scope]") ===
            scope && isMarkerVisible(element),
      )
      .flatMap((element) => {
        const title = element.dataset.contentMarkerTitle?.trim();
        if (!title) return [];

        let key = markerKeysRef.current.get(element);

        if (!key) {
          markerSequenceRef.current += 1;
          key = `content-marker-${markerSequenceRef.current}`;
          markerKeysRef.current.set(element, key);
        }

        return [
          {
            key,
            title,
            id: element.id || undefined,
            element,
          },
        ];
      })
      .sort((left, right) => {
        const leftRect = left.element.getBoundingClientRect();
        const rightRect = right.element.getBoundingClientRect();
        return leftRect.top - rightRect.top || leftRect.left - rightRect.left;
      });

    setMarkers((currentMarkers) => {
      const unchanged =
        currentMarkers.length === nextMarkers.length &&
        currentMarkers.every((marker, index) => {
          const nextMarker = nextMarkers[index];
          return (
            marker.element === nextMarker.element &&
            marker.title === nextMarker.title &&
            marker.id === nextMarker.id
          );
        });

      return unchanged ? currentMarkers : nextMarkers;
    });
  }, []);

  useEffect(() => {
    try {
      const storedPreference = window.localStorage.getItem(
        expandedPreferenceKey,
      );

      if (storedPreference !== null) {
        setExpanded(storedPreference === "true");
      }
    } catch {
      // 隐私模式或受限环境下继续使用 defaultExpanded。
    }
  }, []);

  useEffect(() => {
    const desktopMediaQuery = window.matchMedia("(min-width: 768px)");
    const closeMobileNavigation = (event: MediaQueryListEvent) => {
      if (event.matches) setMobileNavigationOpen(false);
    };

    desktopMediaQuery.addEventListener("change", closeMobileNavigation);

    return () => {
      desktopMediaQuery.removeEventListener("change", closeMobileNavigation);
    };
  }, []);

  useEffect(() => {
    const scope = scopeRef.current;
    if (!scope) return;

    scanMarkers();

    const mutationObserver = new MutationObserver(scanMarkers);
    mutationObserver.observe(scope, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: [
        "class",
        "hidden",
        "id",
        "style",
        "data-content-marker",
        "data-content-marker-title",
      ],
    });

    window.addEventListener("resize", scanMarkers);

    return () => {
      mutationObserver.disconnect();
      window.removeEventListener("resize", scanMarkers);
    };
  }, [scanMarkers]);

  useEffect(() => {
    const updateActiveMarker = () => {
      animationFrameRef.current = undefined;

      const visibleMarkers = markers
        .filter((marker) => isMarkerVisible(marker.element))
        .map((marker) => ({
          marker,
          rect: marker.element.getBoundingClientRect(),
        }))
        .sort(
          (left, right) =>
            left.rect.top - right.rect.top ||
            left.rect.left - right.rect.left,
        );
      const activationLine = Math.min(
        Math.max(window.innerHeight * 0.22, 112),
        192,
      );
      let nextActiveKey: string | undefined;

      for (const { marker, rect } of visibleMarkers) {
        if (rect.top > activationLine) break;
        nextActiveKey = marker.key;
      }

      const pageBottom = window.scrollY + window.innerHeight;
      const documentBottom = document.documentElement.scrollHeight;

      if (
        visibleMarkers.length > 0 &&
        pageBottom >= documentBottom - 2
      ) {
        nextActiveKey = visibleMarkers[visibleMarkers.length - 1].marker.key;
      }

      setActiveMarkerKey((currentKey) =>
        currentKey === nextActiveKey ? currentKey : nextActiveKey,
      );
    };

    const scheduleActiveMarkerUpdate = () => {
      if (animationFrameRef.current !== undefined) return;
      animationFrameRef.current = window.requestAnimationFrame(
        updateActiveMarker,
      );
    };

    scheduleActiveMarkerUpdate();
    window.addEventListener("scroll", scheduleActiveMarkerUpdate, {
      passive: true,
    });
    window.addEventListener("resize", scheduleActiveMarkerUpdate);

    const resizeObserver = new ResizeObserver(scheduleActiveMarkerUpdate);
    if (scopeRef.current) resizeObserver.observe(scopeRef.current);

    return () => {
      window.removeEventListener("scroll", scheduleActiveMarkerUpdate);
      window.removeEventListener("resize", scheduleActiveMarkerUpdate);
      resizeObserver.disconnect();

      if (animationFrameRef.current !== undefined) {
        window.cancelAnimationFrame(animationFrameRef.current);
        animationFrameRef.current = undefined;
      }
    };
  }, [markers]);

  const toggleExpanded = () => {
    setHoveredMarkerKey(undefined);
    setExpanded((currentExpanded) => {
      const nextExpanded = !currentExpanded;

      try {
        window.localStorage.setItem(
          expandedPreferenceKey,
          String(nextExpanded),
        );
      } catch {
        // 无法使用 localStorage 时，本次页面内的折叠状态仍然有效。
      }

      return nextExpanded;
    });
  };

  const navigateToMarker = (marker: DiscoveredMarker) => {
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    marker.element.scrollIntoView({
      behavior: reduceMotion ? "auto" : "smooth",
      block: "start",
    });

    if (marker.id) {
      const url = new URL(window.location.href);
      url.hash = marker.id;
      window.history.replaceState(
        window.history.state,
        "",
        `${url.pathname}${url.search}${url.hash}`,
      );
    }

    if (window.innerWidth < 768) {
      setMobileNavigationOpen(false);
    }
  };

  const activeMarkerIndex = markers.findIndex(
    (marker) => marker.key === activeMarkerKey,
  );
  const hoveredMarkerIndex = markers.findIndex(
    (marker) => marker.key === hoveredMarkerKey,
  );

  return (
    <div className={className}>
      <div ref={scopeRef} data-content-marker-scope="">
        {children}
      </div>

      {markers.length > 0 && (
        <nav
          aria-label="页面关键节点"
          className={cn(
            "fixed left-4 top-1/2 z-40 hidden max-h-[calc(100svh-7rem)] max-w-[calc(100vw-2rem)] -translate-y-1/2 flex-col overflow-hidden transition-[width,background-color,border-color,box-shadow] duration-200 motion-reduce:transition-none md:flex",
            expanded
              ? "w-[17rem] border-2 border-primary/[0.45] bg-card/95 shadow-[7px_7px_0_0_hsl(var(--shadow-color)/0.3),0_0_28px_hsl(var(--shadow-glow-color)/0.14)] ring-1 ring-accent/10 backdrop-blur-xl"
              : "w-12 border-0 bg-transparent shadow-none backdrop-blur-none",
          )}
        >
          <div
            className={cn(
              "flex shrink-0 items-center",
              expanded
                ? "h-12 justify-between border-b-2 border-border bg-gradient-to-r from-primary/[0.15] via-muted/90 to-accent/10 px-2"
                : "h-11 justify-center border-0 bg-transparent",
            )}
          >
            {expanded && (
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center border border-accent/50 bg-background/75 shadow-[2px_2px_0_hsl(var(--shadow-color)/0.3)]">
                  <span className="h-2 w-2 bg-accent shadow-[0_0_8px_hsl(var(--shadow-highlight-color)/0.75)]" />
                </span>
                <span className="min-w-0">
                  <span className="block truncate font-mono text-[0.6rem] font-bold leading-none tracking-[0.18em] text-primary">
                    CONTENT MAP
                  </span>
                  <span className="mt-1 block truncate text-xs font-bold leading-none tracking-[0.08em] text-foreground">
                    节点 = {markers.length}
                  </span>
                </span>
              </div>
            )}
            <button
              type="button"
              aria-expanded={expanded}
              aria-label={expanded ? "收起关键节点导航" : "展开关键节点导航"}
              onClick={toggleExpanded}
              className={cn(
                "group/toggle relative flex shrink-0 items-center justify-center text-muted-foreground transition-[color,background-color,border-color,box-shadow,transform] duration-150 after:pointer-events-none after:absolute after:inset-x-1 after:top-1 after:h-px after:bg-white/35 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent motion-reduce:transition-none",
                expanded
                  ? "h-8 w-8 border border-border bg-background/75 shadow-[2px_2px_0_hsl(var(--shadow-color)/0.3)] hover:border-accent hover:bg-accent/10 hover:shadow-[1px_1px_0_hsl(var(--shadow-color)/0.25),0_0_10px_hsl(var(--shadow-highlight-color)/0.15)]"
                  : "h-7 w-7 border-2 border-accent/[0.55] bg-card/90 shadow-[3px_3px_0_hsl(var(--shadow-color)/0.32),0_0_14px_hsl(var(--shadow-highlight-color)/0.16)] backdrop-blur-md hover:-translate-y-px hover:border-accent hover:bg-primary/10 hover:shadow-[2px_3px_0_hsl(var(--shadow-color)/0.28),0_0_18px_hsl(var(--shadow-highlight-color)/0.25)]",
              )}
            >
              {expanded ? (
                <ChevronLeftIcon
                  className="h-4 w-4 transition-transform group-hover/toggle:-translate-x-0.5 motion-reduce:transition-none"
                  aria-hidden="true"
                />
              ) : (
                <ChevronRightIcon
                  className="h-4 w-4 text-primary transition-transform group-hover/toggle:translate-x-0.5 motion-reduce:transition-none"
                  aria-hidden="true"
                />
              )}
            </button>
          </div>

          <TooltipProvider delayDuration={120} skipDelayDuration={80}>
            <ul
              className={cn(
                "min-h-0 overflow-y-auto",
                expanded ? "space-y-0.5 px-1.5 py-2" : "py-2",
              )}
            >
              {markers.map((marker, markerIndex) => {
                const isActive = marker.key === activeMarkerKey;
                const collapsedMarkerWidth = getCollapsedMarkerWidth(
                  markerIndex,
                  activeMarkerIndex,
                  hoveredMarkerIndex,
                );
                const markerButton = (
                  <button
                    type="button"
                    aria-current={isActive ? "location" : undefined}
                    aria-label={marker.title}
                    onClick={() => navigateToMarker(marker)}
                    onMouseEnter={() => {
                      if (!expanded) setHoveredMarkerKey(marker.key);
                    }}
                    onMouseLeave={() => {
                      if (!expanded) setHoveredMarkerKey(undefined);
                    }}
                    className={cn(
                      "group flex w-full items-center gap-3 text-left text-sm transition-[color,background-color,box-shadow] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent motion-reduce:transition-none",
                      expanded
                        ? "h-10 justify-start border-l-2 px-2.5 hover:bg-primary/10"
                        : "h-4 justify-start px-2",
                      isActive
                        ? cn(
                            "text-foreground",
                            expanded &&
                              "border-accent bg-primary/10 shadow-[inset_3px_0_0_hsl(var(--accent)/0.18)]",
                          )
                        : cn(
                            "text-muted-foreground",
                            expanded && "border-transparent",
                          ),
                    )}
                  >
                    <span
                      aria-hidden="true"
                      style={
                        expanded
                          ? undefined
                          : { width: `${collapsedMarkerWidth}px` }
                      }
                      className={cn(
                        "block h-[2px] shrink-0 transition-[width,background-color,box-shadow] duration-150 motion-reduce:transition-none",
                        isActive
                          ? cn(
                              "bg-accent shadow-[0_0_10px_hsl(var(--shadow-highlight-color)/0.75)]",
                              expanded && "w-7",
                            )
                          : cn(
                              "bg-gray-300 group-hover:bg-primary dark:bg-gray-500",
                              expanded && "w-4 group-hover:w-6",
                            ),
                      )}
                    />
                    {expanded && (
                      <span className="min-w-0 flex-1 truncate text-xs font-bold tracking-[0.04em]">
                        {marker.title}
                      </span>
                    )}
                  </button>
                );

                return (
                  <li key={marker.key}>
                    {expanded ? (
                      markerButton
                    ) : (
                      <Tooltip>
                        <TooltipTrigger asChild>
                          {markerButton}
                        </TooltipTrigger>
                        <TooltipContent
                          side="right"
                          align="center"
                          sideOffset={10}
                          className="z-[60] flex max-w-[min(20rem,calc(100vw-5rem))] items-center gap-2 rounded-none border-2 border-accent/60 bg-card/95 px-3 py-2 font-pixel text-xs font-bold tracking-[0.06em] text-foreground shadow-[4px_4px_0_0_hsl(var(--shadow-color)/0.35),0_0_16px_hsl(var(--shadow-highlight-color)/0.18)] backdrop-blur-md"
                        >
                          <span
                            aria-hidden="true"
                            className="h-2 w-2 shrink-0 bg-accent shadow-[0_0_8px_hsl(var(--shadow-highlight-color)/0.75)]"
                          />
                          <span className="font-mono text-[0.65rem] tracking-[0.14em] text-primary">
                            {String(markerIndex + 1).padStart(2, "0")}
                          </span>
                          <span className="min-w-0 break-words">
                            {marker.title}
                          </span>
                        </TooltipContent>
                      </Tooltip>
                    )}
                  </li>
                );
              })}
            </ul>
          </TooltipProvider>
        </nav>
      )}

      {markers.length > 0 && (
        <Drawer
          open={mobileNavigationOpen}
          onOpenChange={setMobileNavigationOpen}
          shouldScaleBackground={false}
        >
          <DrawerTrigger asChild>
            <button
              type="button"
              aria-label={`打开页面关键节点，共 ${markers.length} 个`}
              className="fixed right-4 z-40 flex h-11 w-11 items-center justify-center border-2 border-accent/60 bg-card/95 text-primary shadow-[4px_4px_0_hsl(var(--shadow-color)/0.32),0_0_18px_hsl(var(--shadow-highlight-color)/0.18)] backdrop-blur-md transition-[color,background-color,border-color,box-shadow,transform] duration-150 hover:-translate-y-px hover:border-accent hover:bg-primary/10 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent motion-reduce:transition-none md:hidden"
              style={{
                bottom: "calc(4.5rem + env(safe-area-inset-bottom, 0px))",
              }}
            >
              <ListTreeIcon className="h-5 w-5" aria-hidden="true" />
            </button>
          </DrawerTrigger>

          <DrawerContent className="max-h-[75svh] rounded-none border-x-0 border-b-0 border-t-2 border-primary/45 bg-card/[0.98] shadow-[0_-8px_32px_hsl(var(--shadow-color)/0.28)] md:hidden">
            <DrawerHeader className="border-b-2 border-border px-4 pb-3 pt-2 text-left">
              <DrawerTitle className="font-mono text-sm font-bold tracking-[0.12em]">
                页面关键节点 · {markers.length}
              </DrawerTitle>
              <DrawerDescription className="text-xs">
                选择一个节点，快速跳转到正文中的对应位置。
              </DrawerDescription>
            </DrawerHeader>

            <ol className="min-h-0 overflow-y-auto overscroll-contain px-3 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] pt-2">
              {markers.map((marker, markerIndex) => {
                const isActive = marker.key === activeMarkerKey;

                return (
                  <li key={marker.key}>
                    <button
                      type="button"
                      aria-current={isActive ? "location" : undefined}
                      onClick={() => navigateToMarker(marker)}
                      className={cn(
                        "flex min-h-11 w-full items-center gap-3 border-l-2 px-3 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent motion-reduce:transition-none",
                        isActive
                          ? "border-accent bg-primary/10 text-foreground"
                          : "border-transparent text-muted-foreground hover:bg-primary/10 hover:text-foreground",
                      )}
                    >
                      <span className="font-mono text-[0.65rem] font-bold tracking-[0.12em] text-primary">
                        {String(markerIndex + 1).padStart(2, "0")}
                      </span>
                      <span className="min-w-0 flex-1 text-sm font-bold tracking-[0.03em]">
                        {marker.title}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </DrawerContent>
        </Drawer>
      )}
    </div>
  );
}
