"use client";

import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";

type PlaybackPhase = "idle" | "intro" | "loop" | "outro";

interface ToolCardVideoBackgroundProps {
  src: string;
  safariSrc?: string;
  loopStartSeconds: number;
  loopEndSeconds: number;
  active: boolean;
  enabled: boolean;
  preload: "auto" | "metadata";
}

export interface ToolCardVideoBackgroundHandle {
  /**
   * 播放退场段，并在结束或播放失败后继续导航。
   * 返回 false 表示视频尚未就绪，调用方应保持链接的默认行为。
   */
  playOutroBeforeNavigation(onComplete: () => void): boolean;
}

type FrameCallbackVideo = HTMLVideoElement & {
  requestVideoFrameCallback?: (
    callback: (now: number, metadata: { mediaTime: number }) => void,
  ) => number;
  cancelVideoFrameCallback?: (callbackId: number) => void;
};

const MARKER_TOLERANCE_SECONDS = 1 / 120;
const MAX_NAVIGATION_WAIT_MS = 8_000;

function shouldUseSafariVideo() {
  const userAgent = navigator.userAgent;
  const isiPadOS =
    navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
  const isiOS = /iPad|iPhone|iPod/.test(userAgent) || isiPadOS;
  const isSafari =
    /Safari/.test(userAgent) &&
    !/Android|Chrome|Chromium|CriOS|Edg|EdgiOS|Firefox|FxiOS|OPR|Opera/.test(
      userAgent,
    );

  return isiOS || isSafari;
}

export const ToolCardVideoBackground = forwardRef<
  ToolCardVideoBackgroundHandle,
  ToolCardVideoBackgroundProps
>(function ToolCardVideoBackground(
  {
    src,
    safariSrc,
    loopStartSeconds,
    loopEndSeconds,
    active,
    enabled,
    preload,
  },
  forwardedRef,
) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const activeRef = useRef(active);
  const enabledRef = useRef(enabled);
  const readyRef = useRef(false);
  const timelineValidRef = useRef(false);
  const phaseRef = useRef<PlaybackPhase>("idle");
  const playbackRequestRef = useRef(0);
  const navigationCallbackRef = useRef<(() => void) | null>(null);
  const navigationTimeoutRef = useRef<number | null>(null);
  const [resolvedSrc, setResolvedSrc] = useState<string | null>(() =>
    safariSrc ? null : src,
  );
  const [shouldLoad, setShouldLoad] = useState(false);
  const [phase, setPhase] = useState<PlaybackPhase>("idle");
  const [ready, setReady] = useState(false);
  const loadedSrc = shouldLoad ? resolvedSrc : null;

  activeRef.current = active && enabled;
  enabledRef.current = enabled;

  const updatePhase = useCallback((nextPhase: PlaybackPhase) => {
    phaseRef.current = nextPhase;
    setPhase(nextPhase);
  }, []);

  const finishPendingNavigation = useCallback(() => {
    if (navigationTimeoutRef.current !== null) {
      window.clearTimeout(navigationTimeoutRef.current);
      navigationTimeoutRef.current = null;
    }

    const onComplete = navigationCallbackRef.current;
    navigationCallbackRef.current = null;
    onComplete?.();
  }, []);

  const resetToFirstFrame = useCallback(
    (finishNavigation: boolean) => {
      const video = videoRef.current;

      playbackRequestRef.current += 1;
      video?.pause();

      if (video && video.readyState >= HTMLMediaElement.HAVE_METADATA) {
        try {
          video.currentTime = 0;
        } catch {
          // 媒体错误时仍需恢复状态并允许链接继续导航。
        }
      }

      updatePhase("idle");

      if (finishNavigation) {
        finishPendingNavigation();
      }
    },
    [finishPendingNavigation, updatePhase],
  );

  const playSegment = useCallback(
    (nextPhase: Exclude<PlaybackPhase, "idle">, startTime?: number) => {
      const video = videoRef.current;

      if (!video || !timelineValidRef.current) {
        resetToFirstFrame(true);
        return;
      }

      const requestId = playbackRequestRef.current + 1;
      playbackRequestRef.current = requestId;

      if (
        startTime !== undefined &&
        Math.abs(video.currentTime - startTime) > MARKER_TOLERANCE_SECONDS
      ) {
        video.currentTime = startTime;
      }

      updatePhase(nextPhase);

      void video.play().catch((error: unknown) => {
        if (
          requestId !== playbackRequestRef.current ||
          (error instanceof DOMException && error.name === "AbortError")
        ) {
          return;
        }

        resetToFirstFrame(true);
      });
    },
    [resetToFirstFrame, updatePhase],
  );

  const handlePlaybackPosition = useCallback(
    (mediaTime: number) => {
      const currentPhase = phaseRef.current;

      if (
        currentPhase === "intro" &&
        mediaTime + MARKER_TOLERANCE_SECONDS >= loopStartSeconds
      ) {
        if (activeRef.current) {
          playSegment("loop", loopStartSeconds);
        } else {
          playSegment("outro", loopEndSeconds);
        }

        return;
      }

      if (
        currentPhase === "loop" &&
        mediaTime + MARKER_TOLERANCE_SECONDS >= loopEndSeconds
      ) {
        if (activeRef.current) {
          playSegment("loop", loopStartSeconds);
        } else {
          playSegment("outro", loopEndSeconds);
        }
      }
    },
    [loopEndSeconds, loopStartSeconds, playSegment],
  );

  useEffect(() => {
    setResolvedSrc(safariSrc && shouldUseSafariVideo() ? safariSrc : src);
  }, [safariSrc, src]);

  useEffect(() => {
    timelineValidRef.current = false;
    readyRef.current = false;
    setReady(false);
    resetToFirstFrame(false);
  }, [loadedSrc, resetToFirstFrame]);

  useEffect(() => {
    const video = videoRef.current;

    if (!video || shouldLoad) {
      return;
    }

    if (!("IntersectionObserver" in window)) {
      setShouldLoad(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShouldLoad(true);
          observer.disconnect();
        }
      },
      { rootMargin: "320px 0px" },
    );

    observer.observe(video);

    return () => observer.disconnect();
  }, [shouldLoad]);

  useEffect(() => {
    if (!ready || !active || !enabled || phaseRef.current !== "idle") {
      return;
    }

    playSegment("intro", 0);
  }, [active, enabled, playSegment, ready]);

  useEffect(() => {
    if (!enabled && phaseRef.current !== "idle") {
      resetToFirstFrame(false);
    }
  }, [enabled, resetToFirstFrame]);

  useEffect(() => {
    if (phase === "idle") {
      return;
    }

    const video = videoRef.current as FrameCallbackVideo | null;

    if (!video) {
      return;
    }

    let cancelled = false;
    let frameCallbackId: number | null = null;
    let animationFrameId: number | null = null;

    if (video.requestVideoFrameCallback) {
      const inspectFrame = (
        _now: number,
        metadata: { mediaTime: number },
      ) => {
        if (cancelled) {
          return;
        }

        handlePlaybackPosition(metadata.mediaTime);

        if (!cancelled && phaseRef.current !== "idle") {
          frameCallbackId = video.requestVideoFrameCallback?.(inspectFrame) ?? null;
        }
      };

      frameCallbackId = video.requestVideoFrameCallback(inspectFrame);
    } else {
      const inspectFrame = () => {
        if (cancelled) {
          return;
        }

        handlePlaybackPosition(video.currentTime);

        if (!cancelled && phaseRef.current !== "idle") {
          animationFrameId = window.requestAnimationFrame(inspectFrame);
        }
      };

      animationFrameId = window.requestAnimationFrame(inspectFrame);
    }

    return () => {
      cancelled = true;

      if (frameCallbackId !== null) {
        video.cancelVideoFrameCallback?.(frameCallbackId);
      }

      if (animationFrameId !== null) {
        window.cancelAnimationFrame(animationFrameId);
      }
    };
  }, [handlePlaybackPosition, phase]);

  useEffect(() => {
    return () => {
      playbackRequestRef.current += 1;

      if (navigationTimeoutRef.current !== null) {
        window.clearTimeout(navigationTimeoutRef.current);
      }
    };
  }, []);

  useImperativeHandle(
    forwardedRef,
    () => ({
      playOutroBeforeNavigation(onComplete) {
        const video = videoRef.current;

        if (
          !video ||
          !enabledRef.current ||
          !readyRef.current ||
          !timelineValidRef.current
        ) {
          return false;
        }

        activeRef.current = false;
        navigationCallbackRef.current = onComplete;

        if (navigationTimeoutRef.current !== null) {
          window.clearTimeout(navigationTimeoutRef.current);
        }

        const waitMs = Math.min(
          Math.max(video.duration * 1_000 + 1_000, 1_000),
          MAX_NAVIGATION_WAIT_MS,
        );
        navigationTimeoutRef.current = window.setTimeout(() => {
          resetToFirstFrame(true);
        }, waitMs);

        if (phaseRef.current === "idle") {
          playSegment("outro", loopEndSeconds);
        }

        return true;
      },
    }),
    [loopEndSeconds, playSegment, resetToFirstFrame],
  );

  function handleLoadedMetadata() {
    const video = videoRef.current;
    const isValid = Boolean(
      video &&
        Number.isFinite(video.duration) &&
        loopStartSeconds > 0 &&
        loopEndSeconds > loopStartSeconds &&
        loopEndSeconds < video.duration,
    );

    timelineValidRef.current = isValid;
    readyRef.current = isValid;
    setReady(isValid);

    if (video && isValid && phaseRef.current === "idle") {
      video.pause();
      video.currentTime = 0;
    }
  }

  function handleEnded() {
    const hasPendingNavigation = navigationCallbackRef.current !== null;
    resetToFirstFrame(false);

    if (hasPendingNavigation) {
      finishPendingNavigation();
      return;
    }

    if (activeRef.current && enabledRef.current) {
      playSegment("intro", 0);
    }
  }

  function handleError() {
    timelineValidRef.current = false;
    readyRef.current = false;
    setReady(false);
    resetToFirstFrame(true);
  }

  return (
    <video
      ref={videoRef}
      src={loadedSrc ?? undefined}
      aria-hidden="true"
      className="absolute inset-0 h-full w-full object-cover"
      muted
      playsInline
      preload={preload}
      disablePictureInPicture
      disableRemotePlayback
      onLoadedMetadata={handleLoadedMetadata}
      onEnded={handleEnded}
      onError={handleError}
    />
  );
});
