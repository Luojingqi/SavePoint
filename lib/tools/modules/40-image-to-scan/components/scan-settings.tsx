import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { getEnhancementDescription } from "../formatters";
import type { ScanMode } from "../types";

interface ScanSettingsProps {
  mode: ScanMode;
  enhancement: number;
  disabled: boolean;
  onModeChange: (mode: ScanMode) => void;
  onEnhancementChange: (value: number) => void;
}

export function ScanSettings({
  mode,
  enhancement,
  disabled,
  onModeChange,
  onEnhancementChange,
}: ScanSettingsProps) {
  return (
    <div className="mb-4 grid gap-3 border-2 border-border bg-muted/35 p-3 sm:grid-cols-[minmax(9rem,0.8fr)_minmax(12rem,1.2fr)] sm:items-center">
      <label className="flex items-center gap-3 text-xs text-muted-foreground">
        <span className="shrink-0 font-mono font-bold text-foreground">
          输出模式
        </span>
        <select
          value={mode}
          onChange={(event) => onModeChange(event.target.value as ScanMode)}
          className="h-9 min-w-0 flex-1 rounded-none border-2 border-border bg-card px-3 text-xs font-medium text-foreground outline-none focus-visible:ring-2 focus-visible:ring-accent"
          disabled={disabled}
        >
          <option value="color">彩色</option>
          <option value="grayscale">灰度</option>
          <option value="black-white">黑白</option>
        </select>
      </label>

      <TooltipProvider delayDuration={180} skipDelayDuration={80}>
        <Tooltip>
          <TooltipTrigger asChild>
            <label className="grid cursor-help grid-cols-[auto_1fr_auto] items-center gap-3 text-xs text-muted-foreground">
              <span className="font-mono font-bold text-foreground">
                增强强度
              </span>
              <input
                type="range"
                min="0"
                max="100"
                value={enhancement}
                aria-label="增强强度"
                onChange={(event) =>
                  onEnhancementChange(Number(event.target.value))
                }
                className="h-2 w-full cursor-pointer accent-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:cursor-not-allowed"
                disabled={disabled}
              />
              <output className="w-10 text-right font-mono text-foreground">
                {enhancement}%
              </output>
            </label>
          </TooltipTrigger>
          <TooltipContent
            side="top"
            className="max-w-[min(24rem,calc(100vw-2rem))] rounded-none border-2 border-accent/60 bg-popover/95 px-3 py-2 text-xs leading-5 shadow-[3px_3px_0_hsl(var(--shadow-color)/0.3)] backdrop-blur-sm"
          >
            {getEnhancementDescription(mode)} 修改后需要重新生成扫描件。
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    </div>
  );
}
