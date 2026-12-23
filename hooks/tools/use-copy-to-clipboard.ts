"use client";

import { useCallback } from "react";

export function useCopyToClipboard() {
  return useCallback(async (content: string) => {
    if (window.isSecureContext && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(content);
        return true;
      } catch {
        // 某些浏览器会在异步请求后拒绝 Clipboard API，继续尝试兼容方案。
      }
    }

    const textarea = document.createElement("textarea");
    const activeElement =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    textarea.value = content;
    textarea.setAttribute("readonly", "");
    textarea.style.cssText =
      "position:fixed;top:0;left:-9999px;width:1px;height:1px;opacity:0;font-size:16px;";
    document.body.appendChild(textarea);

    try {
      textarea.focus();
      textarea.select();
      textarea.setSelectionRange(0, content.length);
      return document.execCommand("copy");
    } catch {
      return false;
    } finally {
      textarea.remove();
      activeElement?.focus({ preventScroll: true });
    }
  }, []);
}
