"use client";

import { useState } from "react";
import { Download, FileArchive, History, Maximize2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import {
  formatBytes,
  formatHistoryTime,
  getScanModeLabel,
} from "../formatters";
import type { ScanHistoryItem } from "../types";

interface ScanHistoryProps {
  items: ScanHistoryItem[];
  onDownload: (item: ScanHistoryItem) => void;
  onDownloadSeparately: (items: ScanHistoryItem[]) => void;
  onDownloadAsZip: (items: ScanHistoryItem[]) => Promise<void>;
}

export function ScanHistory({
  items,
  onDownload,
  onDownloadSeparately,
  onDownloadAsZip,
}: ScanHistoryProps) {
  const [selectedItem, setSelectedItem] = useState<ScanHistoryItem | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [isPacking, setIsPacking] = useState(false);
  const selectedItems = items.filter((item) => selectedIds.has(item.id));
  const allSelected = items.length > 0 && selectedItems.length === items.length;

  const toggleSelection = (id: string) => {
    setSelectedIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleAll = () => {
    setSelectedIds(
      allSelected ? new Set<string>() : new Set(items.map((item) => item.id)),
    );
  };

  const downloadSelectedAsZip = async () => {
    if (selectedItems.length === 0 || isPacking) return;
    setIsPacking(true);
    try {
      await onDownloadAsZip(selectedItems);
    } finally {
      setIsPacking(false);
    }
  };

  return (
    <>
      <section className="mt-6 border-2 border-border bg-card">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-muted/55 px-4 py-3">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-primary" aria-hidden="true" />
            <h2 className="font-mono text-sm font-bold text-foreground">
              转换记录
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs text-muted-foreground">
              已选 {selectedItems.length} / {items.length}
            </span>
            {items.length > 0 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 rounded-none border-2 border-border bg-card px-2.5 text-xs hover:border-accent hover:bg-secondary"
                onClick={toggleAll}
                disabled={isPacking}
              >
                {allSelected ? "取消全选" : "全选"}
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 rounded-none border-2 border-border bg-card px-2.5 text-xs hover:border-accent hover:bg-secondary"
              onClick={() => onDownloadSeparately(selectedItems)}
              disabled={selectedItems.length === 0 || isPacking}
              title="将已选记录作为多个独立 PNG 一次下载"
            >
              <Download className="mr-1.5 h-3.5 w-3.5" />
              分别下载
              {selectedItems.length ? ` (${selectedItems.length})` : ""}
            </Button>
            <Button
              type="button"
              size="sm"
              className="pixel-button h-8 rounded-none px-2.5 text-xs"
              onClick={() => void downloadSelectedAsZip()}
              disabled={selectedItems.length === 0 || isPacking}
              title="将已选记录合并为一个 ZIP 文件下载"
            >
              <FileArchive className="mr-1.5 h-3.5 w-3.5" />
              {isPacking
                ? "正在打包…"
                : `打包下载${selectedItems.length ? ` (${selectedItems.length})` : ""}`}
            </Button>
          </div>
        </div>

        {items.length === 0 ? (
          <div className="px-4 py-8 text-center text-xs leading-5 text-muted-foreground">
            生成扫描件后，结果会作为缩略图保留在当前页面中。
          </div>
        ) : (
          <div className="flex gap-3 overflow-x-auto p-4">
            {items.map((item, index) => (
              <article
                key={item.id}
                className={cn(
                  "relative w-40 shrink-0 border-2 bg-muted/30 transition-colors",
                  selectedIds.has(item.id)
                    ? "border-primary shadow-[0_0_0_1px_hsl(var(--primary))]"
                    : "border-border",
                )}
              >
                <input
                  type="checkbox"
                  checked={selectedIds.has(item.id)}
                  onChange={() => toggleSelection(item.id)}
                  disabled={isPacking}
                  aria-label={`选择 ${item.fileName}`}
                  className="absolute left-2 top-2 z-10 h-4 w-4 cursor-pointer accent-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-60"
                />
                <button
                  type="button"
                  className="group relative flex h-36 w-full items-center justify-center overflow-hidden border-b border-border bg-[linear-gradient(45deg,hsl(var(--muted))_25%,transparent_25%),linear-gradient(-45deg,hsl(var(--muted))_25%,transparent_25%),linear-gradient(45deg,transparent_75%,hsl(var(--muted))_75%),linear-gradient(-45deg,transparent_75%,hsl(var(--muted))_75%)] bg-[length:18px_18px] bg-[position:0_0,0_9px,9px_-9px,-9px_0] p-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent"
                  onClick={() => setSelectedItem(item)}
                  aria-label={`查看第 ${items.length - index} 次转换的大图`}
                >
                  <img
                    src={item.url}
                    alt=""
                    loading="lazy"
                    draggable={false}
                    className="max-h-full max-w-full object-contain transition-transform group-hover:scale-[1.03]"
                  />
                  <span className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center border border-white/40 bg-black/65 text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                    <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </button>

                <div className="space-y-1 p-2.5">
                  <p className="truncate text-xs font-medium text-foreground">
                    {item.fileName}
                  </p>
                  <p className="font-mono text-[0.65rem] text-muted-foreground">
                    {item.width}×{item.height} · {getScanModeLabel(item.mode)}
                  </p>
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate font-mono text-[0.65rem] text-muted-foreground">
                      {formatHistoryTime(item.createdAt)}
                    </span>
                    <button
                      type="button"
                      className="flex h-7 w-7 shrink-0 items-center justify-center border border-transparent text-muted-foreground transition-colors hover:border-accent hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                      onClick={() => onDownload(item)}
                      aria-label={`下载 ${item.fileName}`}
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <Dialog
        open={selectedItem !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedItem(null);
        }}
      >
        {selectedItem && (
          <DialogContent className="grid h-[min(92dvh,56rem)] w-[min(94vw,72rem)] max-w-none grid-rows-[auto_minmax(0,1fr)_auto] gap-3 overflow-hidden rounded-none border-2 border-border bg-background p-4 sm:rounded-none">
            <div className="min-w-0 pr-10">
              <DialogTitle className="truncate font-mono text-base">
                {selectedItem.fileName}
              </DialogTitle>
              <DialogDescription className="mt-1 font-mono text-xs">
                {selectedItem.width} × {selectedItem.height} ·{" "}
                {getScanModeLabel(selectedItem.mode)} · 增强 {selectedItem.enhancement}% ·{" "}
                {formatBytes(selectedItem.fileSize)}
              </DialogDescription>
            </div>

            <div className="flex min-h-0 items-center justify-center overflow-auto border-2 border-border bg-[linear-gradient(45deg,hsl(var(--muted))_25%,transparent_25%),linear-gradient(-45deg,hsl(var(--muted))_25%,transparent_25%),linear-gradient(45deg,transparent_75%,hsl(var(--muted))_75%),linear-gradient(-45deg,transparent_75%,hsl(var(--muted))_75%)] bg-[length:24px_24px] bg-[position:0_0,0_12px,12px_-12px,-12px_0] p-4">
              <img
                src={selectedItem.url}
                alt={`${getScanModeLabel(selectedItem.mode)}扫描记录大图`}
                className="max-h-full max-w-full bg-white object-contain shadow-sm"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="font-mono text-xs text-muted-foreground">
                生成于 {formatHistoryTime(selectedItem.createdAt)}
              </span>
              <Button
                type="button"
                size="sm"
                className="pixel-button rounded-none px-3 text-xs"
                onClick={() => onDownload(selectedItem)}
              >
                <Download className="mr-2 h-4 w-4" />下载当前记录
              </Button>
            </div>
          </DialogContent>
        )}
      </Dialog>
    </>
  );
}
