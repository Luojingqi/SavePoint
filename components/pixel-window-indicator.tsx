import { cn } from "@/lib/utils";

interface PixelWindowIndicatorProps {
  className?: string;
}

/** Shared three-square decoration used by pixel-style window headers. */
export function PixelWindowIndicator({
  className,
}: PixelWindowIndicatorProps) {
  return (
    <span
      className={cn("flex shrink-0 gap-1", className)}
      aria-hidden="true"
    >
      <span className="block h-2 w-2 border border-border bg-primary/80 shadow-[1px_1px_0_hsl(var(--shadow-color)/0.45)]" />
      <span className="block h-2 w-2 border border-border bg-accent/80 shadow-[1px_1px_0_hsl(var(--shadow-color)/0.45)]" />
      <span className="block h-2 w-2 border border-border bg-muted-foreground/50 shadow-[1px_1px_0_hsl(var(--shadow-color)/0.45)]" />
    </span>
  );
}
