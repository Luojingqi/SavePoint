"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createDefaultCorners, SUPPORTED_IMAGE_TYPES } from "../constants";
import { createStoredZip } from "../downloads/create-stored-zip";
import {
  triggerBlobDownload,
  triggerUrlDownload,
} from "../downloads/trigger-download";
import { getScanModeLabel } from "../formatters";
import {
  clamp,
  getOutputDimensions,
  isValidQuad,
} from "../processing/geometry";
import {
  browserImageScanEngine,
  type ImageScanEngine,
} from "../processing/image-scan-engine";
import type {
  Point,
  ResultInfo,
  ScanHistoryItem,
  ScanMode,
  SourceInfo,
} from "../types";
import { useToolFeedback } from "@/hooks/tools/use-tool-feedback";

function waitForNextFrame() {
  return new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
}

function createHistoryId() {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function useImageScanTool(
  engine: ImageScanEngine = browserImageScanEngine,
) {
  const sourceUrlRef = useRef<string | null>(null);
  const historyUrlsRef = useRef(new Set<string>());
  const [sourceImage, setSourceImage] = useState<HTMLImageElement | null>(null);
  const [sourceInfo, setSourceInfo] = useState<SourceInfo | null>(null);
  const [resultInfo, setResultInfo] = useState<ResultInfo | null>(null);
  const [history, setHistory] = useState<ScanHistoryItem[]>([]);
  const [corners, setCorners] = useState<Point[]>(createDefaultCorners);
  const [mode, setModeState] = useState<ScanMode>("color");
  const [enhancement, setEnhancementState] = useState(55);
  const [isProcessing, setIsProcessing] = useState(false);
  const { feedback, showSuccess, showError, clearFeedback } = useToolFeedback();

  useEffect(() => {
    return () => {
      if (sourceUrlRef.current) URL.revokeObjectURL(sourceUrlRef.current);
      historyUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
      historyUrlsRef.current.clear();
    };
  }, []);

  const clearResult = useCallback(() => {
    setResultInfo(null);
  }, []);

  const applyAutomaticDetection = useCallback(() => {
    if (!sourceImage) {
      showError("请先上传一张文档照片。");
      return;
    }

    clearResult();
    const detection = engine.detectCorners(sourceImage);
    setCorners(detection.corners);
    if (detection.detected) {
      showSuccess("已检测到文档边界；如有偏差，可拖动四个角点微调。");
    } else {
      showError("未可靠识别文档边界，已使用内缩边框，请手动调整四角。");
    }
  }, [clearResult, engine, showError, showSuccess, sourceImage]);

  const loadFile = useCallback(
    async (file: File) => {
      if (!(SUPPORTED_IMAGE_TYPES as readonly string[]).includes(file.type)) {
        showError("请选择 JPEG、PNG、WebP 或 BMP 图片。");
        return;
      }

      setIsProcessing(true);
      clearFeedback();
      const nextUrl = URL.createObjectURL(file);
      const image = new Image();
      image.decoding = "async";
      image.src = nextUrl;

      try {
        await image.decode();
        if (!image.naturalWidth || !image.naturalHeight) {
          throw new Error("图片尺寸无效。");
        }

        await waitForNextFrame();
        const detection = engine.detectCorners(image);

        if (sourceUrlRef.current) URL.revokeObjectURL(sourceUrlRef.current);
        sourceUrlRef.current = nextUrl;
        setSourceImage(image);
        setSourceInfo({
          fileName: file.name,
          fileSize: file.size,
          width: image.naturalWidth,
          height: image.naturalHeight,
        });
        clearResult();
        setCorners(detection.corners);
        if (detection.detected) {
          showSuccess("图片已载入并完成自动边缘检测。");
        } else {
          showError("图片已载入，但未可靠识别边界，请手动调整四个角点。");
        }
      } catch (error) {
        URL.revokeObjectURL(nextUrl);
        showError(error instanceof Error ? error.message : "无法读取这张图片。");
      } finally {
        setIsProcessing(false);
      }
    },
    [clearFeedback, clearResult, engine, showError, showSuccess],
  );

  const updateCorner = useCallback(
    (index: number, x: number, y: number) => {
      setCorners((current) =>
        current.map((point, pointIndex) =>
          pointIndex === index
            ? { x: clamp(x, 0.005, 0.995), y: clamp(y, 0.005, 0.995) }
            : point,
        ),
      );
      clearResult();
    },
    [clearResult],
  );

  const resetCorners = useCallback(() => {
    setCorners(createDefaultCorners());
    clearResult();
    showSuccess("已将四个角点恢复为内缩边框。");
  }, [clearResult, showSuccess]);

  const changeMode = useCallback(
    (nextMode: ScanMode) => {
      setModeState(nextMode);
      clearResult();
    },
    [clearResult],
  );

  const changeEnhancement = useCallback(
    (value: number) => {
      setEnhancementState(value);
      clearResult();
    },
    [clearResult],
  );

  const generateScan = useCallback(async () => {
    if (!sourceImage || !sourceInfo) {
      showError("请先上传一张文档照片。");
      return;
    }
    if (!isValidQuad(corners)) {
      showError("四条边发生交叉或选区过小，请重新调整角点。");
      return;
    }

    setIsProcessing(true);
    clearFeedback();

    try {
      await waitForNextFrame();
      const output = getOutputDimensions(
        sourceImage.naturalWidth,
        sourceImage.naturalHeight,
        corners,
      );
      const blob = await engine.renderScan({
        image: sourceImage,
        sourceCorners: output.sourceCorners,
        outputWidth: output.width,
        outputHeight: output.height,
        mode,
        enhancement: enhancement / 100,
      });
      clearResult();

      const url = URL.createObjectURL(blob);
      const baseName = sourceInfo.fileName.replace(/\.[^.]+$/, "") || "document";
      const fileName = `${baseName}-scan.png`;
      const historyItem: ScanHistoryItem = {
        id: createHistoryId(),
        createdAt: Date.now(),
        mode,
        enhancement,
        fileSize: blob.size,
        blob,
        url,
        width: output.width,
        height: output.height,
        fileName,
      };
      historyUrlsRef.current.add(url);
      setHistory((current) => [historyItem, ...current]);
      setResultInfo(historyItem);
      showSuccess(`扫描件已生成：${output.width} × ${output.height} px。`);
    } catch (error) {
      showError(error instanceof Error ? error.message : "扫描件生成失败。");
    } finally {
      setIsProcessing(false);
    }
  }, [
    clearFeedback,
    clearResult,
    corners,
    enhancement,
    engine,
    mode,
    showError,
    showSuccess,
    sourceImage,
    sourceInfo,
  ]);

  const downloadHistoryItem = useCallback((item: ResultInfo) => {
    triggerUrlDownload(item.url, item.fileName);
    showSuccess("PNG 扫描件已开始下载。");
  }, [showSuccess]);

  const downloadHistoryItemsSeparately = useCallback(
    (items: ScanHistoryItem[]) => {
      if (items.length === 0) {
        showError("请先选择需要下载的转换记录。");
        return;
      }

      items.forEach((item) => triggerUrlDownload(item.url, item.fileName));
      showSuccess(
        items.length === 1
          ? "PNG 扫描件已开始下载。"
          : `已请求下载 ${items.length} 个 PNG 扫描件；若浏览器拦截，请允许多文件下载。`,
      );
    },
    [showError, showSuccess],
  );

  const downloadHistoryItemsAsZip = useCallback(
    async (items: ScanHistoryItem[]) => {
      if (items.length === 0) {
        showError("请先选择需要下载的转换记录。");
        return;
      }

      try {
        const archive = await createStoredZip(
          items.map((item) => ({
            fileName: item.fileName,
            blob: item.blob,
            modifiedAt: item.createdAt,
          })),
        );
        const timestamp = new Date()
          .toISOString()
          .replace(/[:.]/g, "-")
          .slice(0, 19);
        triggerBlobDownload(archive, `scan-history-${timestamp}.zip`);
        showSuccess(`已将 ${items.length} 条扫描记录打包为 ZIP。`);
      } catch (error) {
        showError(error instanceof Error ? error.message : "扫描记录打包失败。");
      }
    },
    [showError, showSuccess],
  );

  const downloadResult = useCallback(() => {
    if (!resultInfo) {
      showError("请先生成扫描件。");
      return;
    }

    downloadHistoryItem(resultInfo);
  }, [downloadHistoryItem, resultInfo, showError]);

  return {
    state: {
      sourceImage,
      sourceInfo,
      resultInfo,
      history,
      corners,
      mode,
      modeLabel: getScanModeLabel(mode),
      enhancement,
      isProcessing,
      feedback,
    },
    actions: {
      loadFile,
      applyAutomaticDetection,
      updateCorner,
      resetCorners,
      changeMode,
      changeEnhancement,
      generateScan,
      downloadResult,
      downloadHistoryItem,
      downloadHistoryItemsSeparately,
      downloadHistoryItemsAsZip,
    },
  };
}
