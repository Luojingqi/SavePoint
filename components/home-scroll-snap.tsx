"use client";

import { useEffect, useRef, type ReactNode } from "react";

const HEADER_OFFSET = 96;
const DEFAULT_SNAP_DELAY = 180;
const DEFAULT_SNAP_DURATION = 850;
const DEFAULT_SNAP_DOWN_DETECTION_RANGE = 300;
const DEFAULT_SNAP_UP_DETECTION_RANGE = 300;

type ScrollDirection = "up" | "down";

interface HomeScrollSnapProps {
  children: ReactNode;
}

export function HomeScrollSnap({ children }: HomeScrollSnapProps) {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let snapTimer: number | undefined;
    let animationFrame: number | undefined;
    let isAnimating = false;
    let lastScrollPosition = window.scrollY;
    let scrollDirection: ScrollDirection | null = null;
    const globalStyles = window.getComputedStyle(document.documentElement);
    // 从全局 CSS 变量读取吸附参数，缺失或无效时使用默认值。
    const snapDelay =
      Number.parseFloat(
        globalStyles.getPropertyValue("--home-scroll-snap-delay")
      ) || DEFAULT_SNAP_DELAY;
    const snapDuration =
      Number.parseFloat(
        globalStyles.getPropertyValue("--home-scroll-snap-duration")
      ) || DEFAULT_SNAP_DURATION;
    const snapDownDetectionRange =
      Number.parseFloat(
        globalStyles.getPropertyValue(
          "--home-scroll-snap-down-detection-range"
        )
      ) || DEFAULT_SNAP_DOWN_DETECTION_RANGE;
    const snapUpDetectionRange =
      Number.parseFloat(
        globalStyles.getPropertyValue("--home-scroll-snap-up-detection-range")
      ) || DEFAULT_SNAP_UP_DETECTION_RANGE;

    const cancelAnimation = () => {
      if (animationFrame !== undefined) {
        window.cancelAnimationFrame(animationFrame);
        animationFrame = undefined;
      }

      isAnimating = false;
      lastScrollPosition = window.scrollY;
    };

    const animateTo = (target: number) => {
      const start = window.scrollY;
      const distance = target - start;

      if (Math.abs(distance) < 2) {
        scrollDirection = null;
        return;
      }

      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        lastScrollPosition = target;
        scrollDirection = null;
        window.scrollTo(0, target);
        return;
      }

      const startedAt = performance.now();
      isAnimating = true;

      const step = (now: number) => {
        const progress = Math.min((now - startedAt) / snapDuration, 1);
        const eased =
          progress < 0.5
            ? 4 * progress * progress * progress
            : 1 - Math.pow(-2 * progress + 2, 3) / 2;

        window.scrollTo(0, start + distance * eased);

        if (progress < 1) {
          animationFrame = window.requestAnimationFrame(step);
          return;
        }

        animationFrame = undefined;
        isAnimating = false;
        lastScrollPosition = target;
        scrollDirection = null;
      };

      animationFrame = window.requestAnimationFrame(step);
    };

    const snapInScrollDirection = () => {
      const root = rootRef.current;

      if (!root || isAnimating || !scrollDirection) {
        return;
      }

      const sections = Array.from(
        root.querySelectorAll<HTMLElement>(".home-scroll-snap-section")
      );
      const maxScroll = Math.max(
        0,
        document.documentElement.scrollHeight - window.innerHeight
      );
      const currentScroll = Math.min(window.scrollY, maxScroll);

      if (currentScroll >= maxScroll - 2) {
        return;
      }

      const sectionTargets = sections.map((section, index) => {
        const top = section.getBoundingClientRect().top + window.scrollY;
        return index === 0
          ? 0
          : Math.min(maxScroll, Math.max(0, top - HEADER_OFFSET));
      });

      const targets = [...sectionTargets, maxScroll]
        .sort((a, b) => a - b)
        .filter(
          (target, index, values) =>
            index === 0 || Math.abs(target - values[index - 1]) > 2
        );
      // 先根据最后一次滚动方向，选择该方向上最近的吸附点。
      const directionalTarget =
        scrollDirection === "down"
          ? targets.find((target) => target > currentScroll + 2)
          : [...targets]
              .reverse()
              .find((target) => target < currentScroll - 2);

      // 再判断目标距离，只有进入对应方向的检测范围才执行吸附。
      if (
        directionalTarget !== undefined &&
        Math.abs(directionalTarget - currentScroll) <=
          (scrollDirection === "down"
            ? snapDownDetectionRange
            : snapUpDetectionRange)
      ) {
        animateTo(directionalTarget);
      }
    };

    const handleScroll = () => {
      if (isAnimating) {
        return;
      }

      const currentScroll = window.scrollY;
      const scrollDelta = currentScroll - lastScrollPosition;

      if (Math.abs(scrollDelta) > 0.5) {
        scrollDirection = scrollDelta > 0 ? "down" : "up";
      }

      lastScrollPosition = currentScroll;

      window.clearTimeout(snapTimer);
      snapTimer = window.setTimeout(snapInScrollDirection, snapDelay);
    };

    const handleUserInput = () => {
      window.clearTimeout(snapTimer);
      cancelAnimation();
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("wheel", handleUserInput, { passive: true });
    window.addEventListener("touchstart", handleUserInput, { passive: true });
    window.addEventListener("pointerdown", handleUserInput, { passive: true });
    window.addEventListener("keydown", handleUserInput);

    return () => {
      window.clearTimeout(snapTimer);
      cancelAnimation();
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("wheel", handleUserInput);
      window.removeEventListener("touchstart", handleUserInput);
      window.removeEventListener("pointerdown", handleUserInput);
      window.removeEventListener("keydown", handleUserInput);
    };
  }, []);

  return (
    <div ref={rootRef} className="home-scroll-snap pixel-grid min-h-screen">
      {children}
    </div>
  );
}
