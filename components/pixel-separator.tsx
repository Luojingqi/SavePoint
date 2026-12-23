import { cn } from "@/lib/utils";

interface PixelSeparatorProps {
  className?: string;
  color?: string;
}

export function PixelSeparator({ className, color = "hsl(var(--primary))" }: PixelSeparatorProps) {
  return (
    <div className={cn("w-full flex justify-center my-8", className)} aria-hidden="true">
      <div className="flex items-center space-x-2 opacity-80">
        {[...Array(3)].map((_, i) => (
          <div 
            key={i} 
            className="w-2 h-2 bg-accent"
            style={{ boxShadow: `0 0 8px ${color}` }}
          />
        ))}
        <div 
          className="h-px w-32 bg-gradient-to-r from-primary via-accent to-primary shadow-[0_0_12px_hsl(var(--shadow-highlight-color)/0.65)] sm:w-48"
        />
        {[...Array(3)].map((_, i) => (
          <div 
            key={i} 
            className="w-2 h-2 bg-primary"
            style={{ boxShadow: `0 0 8px ${color}` }}
          />
        ))}
      </div>
    </div>
  );
}
