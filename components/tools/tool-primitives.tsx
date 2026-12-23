import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import type { ToolFeedbackMessage } from "@/hooks/tools/use-tool-feedback";

export function ToolActions({ children }: { children: ReactNode }) {
  return <div className="mb-5 flex flex-wrap items-center gap-2">{children}</div>;
}

interface ToolEditorPanelProps {
  label: string;
  htmlFor?: string;
  tone?: "primary" | "accent";
  meta?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
}

export function ToolEditorPanel({
  label,
  htmlFor,
  tone = "primary",
  meta,
  actions,
  children,
}: ToolEditorPanelProps) {
  return (
    <div className="min-w-0 bg-card">
      <div className="flex items-center justify-between gap-3 border-b border-border bg-muted/55 px-4 py-2">
        <label
          htmlFor={htmlFor}
          className={cn(
            "font-mono text-xs font-bold tracking-[0.14em]",
            tone === "primary" ? "text-primary" : "text-accent",
          )}
        >
          {label}
        </label>
        {actions ?? (
          <span className="font-mono text-xs text-muted-foreground">{meta}</span>
        )}
      </div>
      {children}
    </div>
  );
}

interface ToolFeedbackProps {
  feedback: ToolFeedbackMessage | null;
  idleText: string;
}

export function ToolFeedback({ feedback, idleText }: ToolFeedbackProps) {
  return (
    <div
      className={cn(
        "mt-4 flex min-h-11 items-center border-2 px-4 py-2 text-xs leading-5",
        !feedback && "border-border bg-muted/45 text-muted-foreground",
        feedback?.type === "success" &&
          "border-accent/50 bg-secondary/60 text-secondary-foreground",
        feedback?.type === "error" &&
          "border-destructive/60 bg-destructive/10 text-destructive",
      )}
      role="status"
      aria-live="polite"
    >
      <span
        className="mr-3 h-2 w-2 shrink-0 bg-current shadow-[0_0_8px_currentColor]"
        aria-hidden="true"
      />
      {feedback?.text ?? idleText}
    </div>
  );
}

interface ToolMetric {
  label: string;
  value: ReactNode;
}

export function ToolMetrics({ metrics }: { metrics: ToolMetric[] }) {
  return (
    <div className="mt-4 grid grid-cols-2 gap-[2px] bg-border sm:grid-cols-4">
      {metrics.map(({ label, value }) => (
        <div key={label} className="bg-muted/55 px-4 py-3">
          <p className="font-mono text-xs text-muted-foreground">{label}</p>
          <p className="mt-1 font-mono text-lg font-bold text-foreground">
            {value}
          </p>
        </div>
      ))}
    </div>
  );
}
