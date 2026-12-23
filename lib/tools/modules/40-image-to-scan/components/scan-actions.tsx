import { Download, RotateCcw, ScanLine, Sparkles, Upload } from "lucide-react";
import { ToolActions } from "@/components/tools/tool-primitives";
import { Button } from "@/components/ui/button";

interface ScanActionsProps {
  hasSource: boolean;
  hasResult: boolean;
  isProcessing: boolean;
  onUpload: () => void;
  onDetect: () => void;
  onReset: () => void;
  onGenerate: () => void | Promise<void>;
  onDownload: () => void;
}

const secondaryButtonClassName =
  "rounded-none border-2 border-border bg-card px-3 text-xs hover:border-accent hover:bg-secondary";

export function ScanActions({
  hasSource,
  hasResult,
  isProcessing,
  onUpload,
  onDetect,
  onReset,
  onGenerate,
  onDownload,
}: ScanActionsProps) {
  return (
    <ToolActions>
      <Button
        type="button"
        size="sm"
        className="pixel-button rounded-none px-3 text-xs"
        onClick={onUpload}
        disabled={isProcessing}
      >
        <Upload className="mr-2 h-4 w-4" />上传图片
      </Button>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className={secondaryButtonClassName}
        onClick={onDetect}
        disabled={!hasSource || isProcessing}
      >
        <Sparkles className="mr-2 h-4 w-4" />自动检测
      </Button>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className={secondaryButtonClassName}
        onClick={onReset}
        disabled={!hasSource || isProcessing}
      >
        <RotateCcw className="mr-2 h-4 w-4" />重置边框
      </Button>

      <div className="flex-1" />

      <Button
        type="button"
        size="sm"
        className="pixel-button rounded-none px-3 text-xs"
        onClick={() => void onGenerate()}
        disabled={!hasSource || isProcessing}
      >
        <ScanLine className="mr-2 h-4 w-4" />
        {isProcessing ? "处理中…" : "生成扫描件"}
      </Button>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className={secondaryButtonClassName}
        onClick={onDownload}
        disabled={!hasResult || isProcessing}
      >
        <Download className="mr-2 h-4 w-4" />下载 PNG
      </Button>
    </ToolActions>
  );
}
