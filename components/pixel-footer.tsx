"use client";

import { useEffect, useRef, useState } from "react";

import {
  AlertTriangleIcon,
  CheckIcon,
  GithubIcon,
  MailIcon,
} from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { siteConfig } from "@/lib/site-config";

type CopyFeedback = {
  type: "success" | "error";
  title: string;
  description: string;
} | null;

async function copyText(text: string) {
  if (window.isSecureContext && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return;
    } catch {
      // 部分移动端浏览器即使提供 Clipboard API，也可能因权限策略拒绝调用。
    }
  }

  const textarea = document.createElement("textarea");
  const activeElement =
    document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null;
  const selection = window.getSelection();
  const selectedRange =
    selection && selection.rangeCount > 0 ? selection.getRangeAt(0) : null;

  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.cssText =
    "position:fixed;top:0;left:-9999px;width:1px;height:1px;opacity:0;font-size:16px;";
  document.body.appendChild(textarea);

  let copied = false;

  try {
    textarea.focus();
    textarea.select();
    textarea.setSelectionRange(0, text.length);
    copied = document.execCommand("copy");
  } finally {
    textarea.remove();
    activeElement?.focus({ preventScroll: true });

    if (selection && selectedRange) {
      selection.removeAllRanges();
      selection.addRange(selectedRange);
    }
  }

  if (!copied) {
    throw new Error("Unable to copy text");
  }
}

export function PixelFooter() {
  const [copyFeedback, setCopyFeedback] = useState<CopyFeedback>(null);
  const feedbackTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (feedbackTimer.current) {
        clearTimeout(feedbackTimer.current);
      }
    };
  }, []);

  function showCopyFeedback(
    feedback: Exclude<CopyFeedback, null>,
    duration: number
  ) {
    if (feedbackTimer.current) {
      clearTimeout(feedbackTimer.current);
    }

    setCopyFeedback(feedback);
    feedbackTimer.current = setTimeout(() => {
      setCopyFeedback(null);
      feedbackTimer.current = null;
    }, duration);
  }

  async function copyEmail() {
    try {
      await copyText(siteConfig.social.email);
      showCopyFeedback(
        {
          type: "success",
          title: "邮箱已复制",
          description: siteConfig.social.email,
        },
        1200
      );
    } catch {
      showCopyFeedback(
        {
          type: "error",
          title: "复制失败",
          description: `请手动复制邮箱：${siteConfig.social.email}`,
        },
        3000
      );
    }
  }

  return (
    <footer className="relative mt-16 border-t border-primary/30 bg-card/60 py-4 pixel-grid shadow-[0_-12px_40px_hsl(var(--shadow-glow-color)/0.08)] backdrop-blur-xl">
      <div className="container relative mx-auto flex flex-col items-center justify-between gap-2 px-4 text-muted-foreground/80 md:flex-row">
        <AnimatePresence>
          {copyFeedback && (
            <motion.div
              role={copyFeedback.type === "error" ? "alert" : "status"}
              aria-live={copyFeedback.type === "error" ? "assertive" : "polite"}
              aria-atomic="true"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 4 }}
              transition={{ duration: 0.14, ease: "easeOut" }}
              className={`pointer-events-none absolute bottom-[calc(100%+1rem+1px)] left-1/2 z-50 flex w-[calc(100%-2rem)] max-w-[30rem] -translate-x-1/2 items-center gap-3 border-2 bg-card/95 px-3 py-2.5 text-card-foreground backdrop-blur-xl md:left-auto md:right-4 md:w-auto md:min-w-[20rem] md:translate-x-0 md:px-4 ${
                copyFeedback.type === "success"
                  ? "border-accent/80 shadow-[4px_-4px_0_hsl(var(--accent)/0.16),0_-8px_24px_hsl(var(--shadow-highlight-color)/0.16)]"
                  : "border-destructive/80 shadow-[4px_-4px_0_hsl(var(--destructive)/0.14),0_-8px_24px_hsl(var(--destructive)/0.12)]"
              }`}
            >
              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center border ${
                  copyFeedback.type === "success"
                    ? "border-accent/60 bg-accent/15 text-accent"
                    : "border-destructive/60 bg-destructive/15 text-destructive"
                }`}
              >
                {copyFeedback.type === "success" ? (
                  <CheckIcon className="h-5 w-5" aria-hidden="true" />
                ) : (
                  <AlertTriangleIcon className="h-5 w-5" aria-hidden="true" />
                )}
              </span>
              <div className="min-w-0">
                <p className="!text-[13px] !font-bold !leading-4 text-foreground">
                  {copyFeedback.title}
                </p>
                <p className="mt-0.5 break-all !text-[11px] !leading-4 text-muted-foreground">
                  {copyFeedback.description}
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        <div className="flex flex-col items-center gap-2 md:items-start">
          
          <span className="!text-[10.5px] !leading-3">© 2026-现在 {siteConfig.social.main_url} 保留所有权利</span>
        </div>

        <div className="flex shrink-0 items-center gap-3">
          <span className="!text-[15px] !leading-3">联系我们：</span>
          <div className="flex gap-3">
            <motion.a
              href={siteConfig.social.github}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="GitHub"
              className="border border-pixel-outline bg-secondary p-1 text-secondary-foreground transition-colors hover:bg-primary hover:text-primary-foreground"
              whileHover={{ scale: 1.1 }}
            >
              <GithubIcon size={24} />
            </motion.a>
            <motion.button
              type="button"
              onClick={copyEmail}
              aria-label="复制邮箱地址"
              title="复制邮箱地址"
              className="border border-pixel-outline bg-secondary p-1 text-secondary-foreground transition-colors hover:bg-primary hover:text-primary-foreground"
              whileHover={{ scale: 1.1 }}
            >
              <MailIcon size={24} />
            </motion.button>
          </div>
        </div>
      </div>
    </footer>
  );
}
