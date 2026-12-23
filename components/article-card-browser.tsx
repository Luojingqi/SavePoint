"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { StaticImageData } from "next/image";
import { ArticleCard } from "@/components/article-card";
import { CardReveal } from "@/components/card-reveal";
import { cn } from "@/lib/utils";

export interface ArticleCardData {
  readonly title: string;
  readonly excerpt: string;
  readonly slug: string;
  readonly date: string;
  readonly sequence: number;
  readonly imageUrl: string | StaticImageData;
  readonly imageAlt: string;
  readonly cardImageScale?: number;
  readonly tags: readonly string[];
}

type SortMode = "default" | "chronological" | "reverse-chronological";
type TimeScale = "day" | "week" | "month" | "year";

interface ArticleCardBrowserProps {
  articles: readonly ArticleCardData[];
  showDefaultSequence?: boolean;
}

interface ArticleGroup {
  key: string;
  label: string;
  code: string;
  articles: ArticleCardData[];
}

const sortOptions: ReadonlyArray<{ value: SortMode; label: string }> = [
  { value: "default", label: "默认" },
  { value: "chronological", label: "时间顺序" },
  { value: "reverse-chronological", label: "时间倒序" },
];

const timeScaleOptions: ReadonlyArray<{ value: TimeScale; label: string }> = [
  { value: "day", label: "天" },
  { value: "week", label: "周" },
  { value: "month", label: "月" },
  { value: "year", label: "年" },
];

function parseArticleDate(value: string): Date {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function formatDate(date: Date): string {
  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日`;
}

function getGroupMeta(
  dateValue: string,
  scale: TimeScale,
): { key: string; label: string; code: string } {
  const date = parseArticleDate(dateValue);
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const paddedMonth = String(month).padStart(2, "0");

  if (scale === "day") {
    return {
      key: dateValue,
      label: formatDate(date),
      code: `${year}.${paddedMonth}.${String(day).padStart(2, "0")}`,
    };
  }

  if (scale === "week") {
    const firstDay = new Date(year, month - 1, 1);
    const leadingDays = (firstDay.getDay() + 6) % 7;
    const weekNumber = Math.floor((day + leadingDays - 1) / 7) + 1;
    const dayFromMonday = (date.getDay() + 6) % 7;
    const weekStartDay = Math.max(1, day - dayFromMonday);
    const lastDayOfMonth = new Date(year, month, 0).getDate();
    const weekEndDay = Math.min(lastDayOfMonth, day - dayFromMonday + 6);
    return {
      key: `${year}-${paddedMonth}-week-${weekNumber}`,
      label: `${year}年${month}月 · 第${weekNumber}周（${month}月${weekStartDay}日－${month}月${weekEndDay}日）`,
      code: `${year}.${paddedMonth} / W${weekNumber}`,
    };
  }

  if (scale === "year") {
    return { key: String(year), label: `${year}年`, code: String(year) };
  }

  return {
    key: `${year}-${paddedMonth}`,
    label: `${year}年${month}月`,
    code: `${year}.${paddedMonth}`,
  };
}

function ArticleGrid({
  articles,
  showSequence,
}: {
  articles: readonly ArticleCardData[];
  showSequence: boolean;
}) {
  return (
    <ol className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
      {articles.map((article, index) => (
        <li key={article.slug} className="min-w-0">
          <CardReveal index={index}>
            {showSequence && (
              <div className="mb-3 font-mono text-xs font-bold text-primary">
                第 {String(index + 1).padStart(2, "0")} 篇
              </div>
            )}
            <ArticleCard
              title={article.title}
              excerpt={article.excerpt}
              slug={article.slug}
              date={article.date}
              imageUrl={article.imageUrl}
              imageAlt={article.imageAlt}
              cardImageScale={article.cardImageScale}
              tags={article.tags}
              compact
            />
          </CardReveal>
        </li>
      ))}
    </ol>
  );
}

export function ArticleCardBrowser({
  articles,
  showDefaultSequence = false,
}: ArticleCardBrowserProps) {
  const [sortMode, setSortMode] = useState<SortMode>("default");
  const [timeScale, setTimeScale] = useState<TimeScale>("month");
  const [activeGroupKey, setActiveGroupKey] = useState<string>();
  const [timeCodeVisible, setTimeCodeVisible] = useState(false);
  const timelineRef = useRef<HTMLDivElement>(null);
  const groupElementsRef = useRef(new Map<string, HTMLElement>());
  const timeSortingEnabled = sortMode !== "default";

  const sortedArticles = useMemo(() => {
    if (sortMode === "default") return [...articles];

    return [...articles].sort((left, right) => {
      const dateDifference = left.date.localeCompare(right.date);
      const stableDifference = dateDifference || left.sequence - right.sequence;
      return sortMode === "chronological" ? stableDifference : -stableDifference;
    });
  }, [articles, sortMode]);

  const groups = useMemo(() => {
    if (!timeSortingEnabled) return [];

    const groupedArticles = new Map<string, ArticleGroup>();
    for (const article of sortedArticles) {
      const meta = getGroupMeta(article.date, timeScale);
      const group = groupedArticles.get(meta.key);
      if (group) {
        group.articles.push(article);
      } else {
        groupedArticles.set(meta.key, { ...meta, articles: [article] });
      }
    }
    return [...groupedArticles.values()];
  }, [sortedArticles, timeScale, timeSortingEnabled]);

  const activeGroup = groups.find((group) => group.key === activeGroupKey);

  useEffect(() => {
    if (!timeSortingEnabled) {
      setTimeCodeVisible(false);
      setActiveGroupKey(undefined);
      return;
    }

    let animationFrame: number | undefined;
    let hideTimer: number | undefined;

    const hideTimeCode = () => {
      setTimeCodeVisible(false);
      if (hideTimer !== undefined) {
        window.clearTimeout(hideTimer);
        hideTimer = undefined;
      }
    };

    const updateTimeCode = () => {
      animationFrame = undefined;
      const timeline = timelineRef.current;
      if (!timeline) {
        hideTimeCode();
        return;
      }

      const timelineRect = timeline.getBoundingClientRect();
      const viewportHeight = window.innerHeight;
      if (timelineRect.bottom <= 0 || timelineRect.top >= viewportHeight) {
        hideTimeCode();
        return;
      }

      const viewportAnchor = viewportHeight * 0.5;
      let nextGroupKey: string | undefined;
      let largestVisibleArea = -1;

      for (const group of groups) {
        const element = groupElementsRef.current.get(group.key);
        if (!element) continue;

        const rect = element.getBoundingClientRect();
        if (rect.top <= viewportAnchor && rect.bottom > viewportAnchor) {
          nextGroupKey = group.key;
          break;
        }

        const visibleArea = Math.max(
          0,
          Math.min(rect.bottom, viewportHeight) - Math.max(rect.top, 0),
        );
        if (visibleArea > largestVisibleArea) {
          largestVisibleArea = visibleArea;
          nextGroupKey = group.key;
        }
      }

      if (!nextGroupKey || largestVisibleArea === 0) {
        hideTimeCode();
        return;
      }

      setActiveGroupKey(nextGroupKey);
      setTimeCodeVisible(true);
      if (hideTimer !== undefined) window.clearTimeout(hideTimer);
      hideTimer = window.setTimeout(() => {
        setTimeCodeVisible(false);
        hideTimer = undefined;
      }, 800);
    };

    const handleScroll = () => {
      if (animationFrame !== undefined) return;
      animationFrame = window.requestAnimationFrame(updateTimeCode);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });

    return () => {
      window.removeEventListener("scroll", handleScroll);
      if (animationFrame !== undefined) window.cancelAnimationFrame(animationFrame);
      if (hideTimer !== undefined) window.clearTimeout(hideTimer);
    };
  }, [groups, timeSortingEnabled]);

  return (
    <div>
      <div className="mb-8 border-y border-border/80 bg-card/55 px-3 py-3 backdrop-blur-sm sm:px-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <span className="mr-1 text-sm font-semibold text-muted-foreground">排序</span>
            {sortOptions.map((option) => {
              const selected = sortMode === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setSortMode(option.value)}
                  className={cn(
                    "min-h-10 border px-3 py-1.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                    selected
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-background/70 text-muted-foreground hover:border-primary/60 hover:text-foreground",
                  )}
                >
                  {option.label}
                </button>
              );
            })}
          </div>

          {timeSortingEnabled && (
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <span className="mr-1 text-sm font-semibold text-muted-foreground">按时间划分</span>
              {timeScaleOptions.map((option) => {
                const selected = timeScale === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setTimeScale(option.value)}
                    className={cn(
                      "flex h-9 min-w-10 items-center justify-center border px-3 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                      selected
                        ? "border-accent bg-accent/15 text-foreground"
                        : "border-border bg-transparent text-muted-foreground hover:border-accent/60 hover:text-foreground",
                    )}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {timeSortingEnabled ? (
        <div ref={timelineRef} className="space-y-14">
          {groups.map((group) => (
            <section
              key={group.key}
              ref={(element) => {
                if (element) groupElementsRef.current.set(group.key, element);
                else groupElementsRef.current.delete(group.key);
              }}
              aria-labelledby={`article-time-group-${group.key}`}
            >
              <div className="mb-6 flex items-end justify-between gap-4 border-b border-border/80 pb-3">
                <h3
                  id={`article-time-group-${group.key}`}
                  className="text-2xl font-bold leading-tight tracking-[0.02em] md:text-3xl"
                >
                  {group.label}
                </h3>
                <span className="shrink-0 font-mono text-xs text-muted-foreground">
                  {group.articles.length} 篇
                </span>
              </div>
              <ArticleGrid articles={group.articles} showSequence={false} />
            </section>
          ))}
        </div>
      ) : (
        <ArticleGrid articles={sortedArticles} showSequence={showDefaultSequence} />
      )}

      {timeSortingEnabled && activeGroup && (
        <div
          aria-hidden="true"
          className={cn(
            "pointer-events-none fixed right-[calc(env(safe-area-inset-right,0px)+0.65rem)] top-1/2 z-40 max-w-[calc(100vw-1.3rem)] -translate-y-1/2 transition-[opacity,transform] duration-200 motion-reduce:transition-none sm:right-[calc(env(safe-area-inset-right,0px)+0.9rem)]",
            timeCodeVisible
              ? "translate-x-0 opacity-100"
              : "translate-x-3 opacity-0",
          )}
        >
          <div className="border-r-2 border-accent bg-gradient-to-l from-background/95 via-background/80 to-transparent py-4 pl-10 pr-3 text-right shadow-[10px_0_24px_hsl(var(--background)/0.9)] sm:pl-16 sm:pr-4">
            <span className="block whitespace-nowrap font-mono text-[clamp(1.75rem,4vw,4rem)] font-black leading-none tracking-[-0.055em] text-foreground/90 [text-shadow:0_0_24px_hsl(var(--primary)/0.22)]">
              {activeGroup.code}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
