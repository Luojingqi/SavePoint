import type { ReactNode } from "react";
import { ContentBody } from "@/components/content-body";
import { cn } from "@/lib/utils";

interface ToolMdxProps {
  children: ReactNode;
  className?: string;
}

export function ToolMdx({ children, className }: ToolMdxProps) {
  return (
    <section className={cn("mt-8 border-t-2 border-border pt-8", className)}>
      <ContentBody>{children}</ContentBody>
    </section>
  );
}
