"use client";

import { useId, useRef, type ChangeEvent } from "react";
import {
  ToolFeedback,
  ToolMetrics,
} from "@/components/tools/tool-primitives";
import { ToolMdx } from "@/components/tools/tool-mdx";
import { DocumentCornerEditor } from "./components/document-corner-editor";
import { ScanActions } from "./components/scan-actions";
import { ScanHistory } from "./components/scan-history";
import { ScanResultPanel } from "./components/scan-result-panel";
import { ScanSettings } from "./components/scan-settings";
import { IMAGE_ACCEPT } from "./constants";
import { formatBytes } from "./formatters";
import { useImageScanTool } from "./hooks/use-image-scan-tool";
import Help from "./help.mdx";

export default function ImageToScanContent() {
  const fileInputId = useId();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { state, actions } = useImageScanTool();
  const {
    sourceImage,
    sourceInfo,
    resultInfo,
    history,
    corners,
    mode,
    modeLabel,
    enhancement,
    isProcessing,
    feedback,
  } = state;

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (file) void actions.loadFile(file);
  };

  const openFilePicker = () => fileInputRef.current?.click();

  return (
    <>
      <input
        ref={fileInputRef}
        id={fileInputId}
        type="file"
        accept={IMAGE_ACCEPT}
        className="sr-only"
        onChange={handleFileChange}
      />

      <ScanActions
        hasSource={Boolean(sourceInfo)}
        hasResult={Boolean(resultInfo)}
        isProcessing={isProcessing}
        onUpload={openFilePicker}
        onDetect={actions.applyAutomaticDetection}
        onReset={actions.resetCorners}
        onGenerate={actions.generateScan}
        onDownload={actions.downloadResult}
      />

      <ScanSettings
        mode={mode}
        enhancement={enhancement}
        disabled={isProcessing}
        onModeChange={actions.changeMode}
        onEnhancementChange={actions.changeEnhancement}
      />

      <div className="grid gap-[2px] border-2 border-border bg-border xl:grid-cols-2">
        <DocumentCornerEditor
          image={sourceImage}
          sourceInfo={sourceInfo}
          corners={corners}
          disabled={isProcessing}
          onCornerChange={actions.updateCorner}
          onFileSelected={(file) => void actions.loadFile(file)}
          onOpenFilePicker={openFilePicker}
        />
        <ScanResultPanel resultInfo={resultInfo} modeLabel={modeLabel} />
      </div>

      <ToolFeedback
        feedback={feedback}
        idleText="图片解码、边缘检测、透视校正和导出均在当前浏览器中完成。"
      />

      <ToolMetrics
        metrics={[
          {
            label: "原图尺寸",
            value: sourceInfo ? `${sourceInfo.width}×${sourceInfo.height}` : "—",
          },
          {
            label: "文件大小",
            value: sourceInfo ? formatBytes(sourceInfo.fileSize) : "—",
          },
          { label: "输出模式", value: modeLabel },
          {
            label: "结果尺寸",
            value: resultInfo ? `${resultInfo.width}×${resultInfo.height}` : "—",
          },
        ]}
      />

      <ScanHistory
        items={history}
        onDownload={actions.downloadHistoryItem}
        onDownloadSeparately={actions.downloadHistoryItemsSeparately}
        onDownloadAsZip={actions.downloadHistoryItemsAsZip}
      />

      <ToolMdx>
        <Help />
      </ToolMdx>
    </>
  );
}
