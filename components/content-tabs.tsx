"use client";

import {
  Children,
  isValidElement,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
} from "react";
import { useFocusVisible } from "@/hooks/use-interaction-modality";
import { cn } from "@/lib/utils";

export interface ContentTabProps {
  value: string;
  label: ReactNode;
  children: ReactNode;
  disabled?: boolean;
}

/** 声明一个选项卡；实际渲染由父级 ContentTabs 负责。 */
export function ContentTab(_props: ContentTabProps) {
  return null;
}

export interface ContentTabsProps {
  children: ReactNode;
  defaultValue?: string;
  ariaLabel?: string;
  className?: string;
}

/** 用于文章和项目正文的像素风内容选项卡。 */
export function ContentTabs({
  children,
  defaultValue,
  ariaLabel = "内容选项卡",
  className,
}: ContentTabsProps) {
  const tabs = Children.toArray(children).filter(
    (child): child is ReactElement<ContentTabProps> =>
      isValidElement<ContentTabProps>(child) &&
      typeof child.props.value === "string" &&
      child.props.label !== undefined,
  );
  const firstEnabledTab = tabs.find((tab) => !tab.props.disabled);
  const [activeValue, setActiveValue] = useState(() => {
    const requestedTab = tabs.find(
      (tab) => tab.props.value === defaultValue && !tab.props.disabled,
    );
    return requestedTab?.props.value ?? firstEnabledTab?.props.value ?? "";
  });
  const activeTab =
    tabs.find(
      (tab) => tab.props.value === activeValue && !tab.props.disabled,
    ) ?? firstEnabledTab;
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const componentId = useId().replace(/:/g, "");
  const focusVisibility = useFocusVisible();

  if (!activeTab) return null;

  const selectTab = (index: number) => {
    const tab = tabs[index];
    if (!tab || tab.props.disabled) return;

    setActiveValue(tab.props.value);
  };

  const focusTab = (index: number) => {
    selectTab(index);
    tabRefs.current[index]?.focus();
  };

  const handleKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    currentIndex: number,
  ) => {
    const enabledIndexes = tabs.flatMap((tab, index) =>
      tab.props.disabled ? [] : [index],
    );
    const currentPosition = enabledIndexes.indexOf(currentIndex);
    let nextIndex: number | undefined;

    if (event.key === "ArrowRight") {
      nextIndex = enabledIndexes[(currentPosition + 1) % enabledIndexes.length];
    } else if (event.key === "ArrowLeft") {
      nextIndex =
        enabledIndexes[
          (currentPosition - 1 + enabledIndexes.length) % enabledIndexes.length
        ];
    } else if (event.key === "Home") {
      nextIndex = enabledIndexes[0];
    } else if (event.key === "End") {
      nextIndex = enabledIndexes[enabledIndexes.length - 1];
    }

    if (nextIndex === undefined) return;

    event.preventDefault();
    focusTab(nextIndex);
  };

  return (
    <section className={cn("pixel-card my-6 overflow-hidden", className)}>
      <div
        role="tablist"
        aria-label={ariaLabel}
        aria-orientation="horizontal"
        className="flex select-none overflow-x-auto border-b-2 border-border bg-muted/80"
      >
        {tabs.map((tab, index) => {
          const isActive = tab === activeTab;
          const tabId = `${componentId}-tab-${index}`;
          const panelId = `${componentId}-panel-${index}`;

          return (
            <button
              key={tab.props.value}
              ref={(element) => {
                tabRefs.current[index] = element;
              }}
              id={tabId}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-controls={panelId}
              tabIndex={isActive ? 0 : -1}
              disabled={tab.props.disabled}
              draggable={false}
              onClick={() => focusTab(index)}
              onKeyDown={(event) => handleKeyDown(event, index)}
              className={cn(
                "relative shrink-0 touch-manipulation select-none border-r-2 border-border px-4 py-3 text-sm font-bold tracking-[0.08em] text-muted-foreground transition-colors last:border-r-0 hover:bg-primary/10 hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40",
                focusVisibility === null
                  ? "focus-visible:z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent"
                  : focusVisibility
                    ? "focus:z-10 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-accent"
                    : "focus:outline-none",
                isActive &&
                  "bg-primary text-primary-foreground shadow-[inset_0_-3px_0_hsl(var(--accent))] hover:bg-primary hover:text-primary-foreground",
              )}
            >
              {tab.props.label}
            </button>
          );
        })}
      </div>

      {tabs.map((tab, index) => {
        const isActive = tab === activeTab;

        return (
          <div
            key={tab.props.value}
            id={`${componentId}-panel-${index}`}
            role="tabpanel"
            aria-labelledby={`${componentId}-tab-${index}`}
            tabIndex={isActive ? 0 : -1}
            hidden={!isActive}
            className={cn(
              "p-5 sm:p-6 [&>:first-child]:!mt-0 [&>:last-child]:!mb-0",
              focusVisibility === null
                ? "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent"
                : focusVisibility
                  ? "focus:outline-none focus:ring-2 focus:ring-inset focus:ring-accent"
                  : "focus:outline-none",
              isActive &&
                "animate-in fade-in-0 slide-in-from-bottom-1 duration-200 motion-reduce:animate-none",
            )}
          >
            {tab.props.children}
          </div>
        );
      })}
    </section>
  );
}
