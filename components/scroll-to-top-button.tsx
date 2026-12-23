"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUpIcon } from "lucide-react";
import { cn } from "@/lib/utils";

const visibilityThreshold = 240;

/** Global floating action shown after the page has been scrolled down. */
export function ScrollToTopButton() {
  const [visible, setVisible] = useState(false);
  const previousScrollYRef = useRef(0);

  useEffect(() => {
    let frameId = 0;

    const updateVisibility = () => {
      const currentScrollY = Math.max(0, window.scrollY);
      const scrollingDown = currentScrollY > previousScrollYRef.current;

      if (currentScrollY <= visibilityThreshold) {
        setVisible(false);
      } else if (scrollingDown) {
        setVisible(true);
      } else if (currentScrollY < previousScrollYRef.current) {
        setVisible(false);
      }

      previousScrollYRef.current = currentScrollY;
    };

    const handleScroll = () => {
      if (frameId) return;
      frameId = window.requestAnimationFrame(() => {
        frameId = 0;
        updateVisibility();
      });
    };

    previousScrollYRef.current = Math.max(0, window.scrollY);
    setVisible(false);
    window.addEventListener("scroll", handleScroll, { passive: true });

    return () => {
      window.removeEventListener("scroll", handleScroll);
      if (frameId) window.cancelAnimationFrame(frameId);
    };
  }, []);

  const scrollToTop = () => {
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    window.scrollTo({
      top: 0,
      behavior: reduceMotion ? "auto" : "smooth",
    });
  };

  return (
    <button
      type="button"
      aria-label="回到页面顶部"
      aria-hidden={!visible}
      tabIndex={visible ? 0 : -1}
      onClick={scrollToTop}
      className={cn(
        "fixed bottom-4 right-4 z-40 flex h-10 w-10 items-center justify-center border-2 border-accent/60 bg-background/90 text-primary shadow-[3px_3px_0_hsl(var(--shadow-color)/0.3),0_0_12px_hsl(var(--shadow-highlight-color)/0.16)] backdrop-blur-sm transition-[opacity,color,background-color,border-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:border-accent hover:bg-accent/15 hover:text-foreground hover:shadow-[2px_3px_0_hsl(var(--shadow-color)/0.25),0_0_16px_hsl(var(--shadow-highlight-color)/0.24)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:bottom-6 sm:right-6",
        visible
          ? "pointer-events-auto translate-y-0 opacity-100"
          : "pointer-events-none translate-y-3 opacity-0",
      )}
    >
      <ArrowUpIcon className="h-5 w-5" aria-hidden="true" />
    </button>
  );
}
