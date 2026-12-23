"use client";

import { useCallback } from "react";

interface DownloadFileOptions {
  content: string;
  fileName: string;
  mimeType?: string;
}

export function useDownloadFile() {
  return useCallback(
    ({ content, fileName, mimeType = "text/plain;charset=utf-8" }: DownloadFileOptions) => {
      let url: string | null = null;
      let link: HTMLAnchorElement | null = null;

      try {
        const file = new Blob([content], { type: mimeType });
        url = URL.createObjectURL(file);
        link = document.createElement("a");
        link.href = url;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        return true;
      } catch {
        return false;
      } finally {
        link?.remove();

        if (url) {
          URL.revokeObjectURL(url);
        }
      }
    },
    [],
  );
}
