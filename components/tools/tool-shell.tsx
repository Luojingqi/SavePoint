import type { ReactNode } from "react";
import { PixelWindowIndicator } from "@/components/pixel-window-indicator";

interface ToolShellProps {
  title: string;
  workspaceId: string;
  children: ReactNode;
}

/** 所有工具共享的窗口边框、标题栏和内容间距。 */
export function ToolShell({
  title,
  workspaceId,
  children,
}: ToolShellProps) {
  return (
    <section
      className="pixel-card mt-10 overflow-hidden"
      aria-labelledby={workspaceId}
    >
      <div className="flex items-center border-b-2 border-border bg-muted/70 px-4 py-3 md:px-5">
        <div className="flex items-center gap-3">
          <PixelWindowIndicator />
          <h2 id={workspaceId} className="text-sm font-bold">
            {title}
          </h2>
        </div>
      </div>

      <div className="p-4 md:p-6">{children}</div>
    </section>
  );
}
