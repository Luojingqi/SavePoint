import { ScanLine } from "lucide-react";
import { ToolEditorPanel } from "@/components/tools/tool-primitives";
import type { ResultInfo } from "../types";
import { SCAN_PANEL_SURFACE_CLASS_NAME } from "./panel-styles";

interface ScanResultPanelProps {
  resultInfo: ResultInfo | null;
  modeLabel: string;
}

export function ScanResultPanel({ resultInfo, modeLabel }: ScanResultPanelProps) {
  return (
    <ToolEditorPanel
      label="Scan.png"
      tone="accent"
      meta={resultInfo ? `${resultInfo.width} × ${resultInfo.height}` : modeLabel}
    >
      <div className={SCAN_PANEL_SURFACE_CLASS_NAME}>
        {resultInfo ? (
          <img
            src={resultInfo.url}
            alt={`${modeLabel}扫描结果预览`}
            className="max-h-[70vh] max-w-full border-2 border-border bg-white object-contain shadow-sm"
          />
        ) : (
          <div className="flex max-w-sm flex-col items-center px-6 text-center text-muted-foreground">
            <ScanLine className="mb-4 h-10 w-10 text-accent" />
            <p className="font-mono text-sm font-bold text-foreground">
              扫描结果将在这里显示
            </p>
            <p className="mt-2 text-xs leading-5">
              调整四个角点后生成扫描件。透视校正会把选中的四边形展开为矩形。
            </p>
          </div>
        )}
      </div>
    </ToolEditorPanel>
  );
}
