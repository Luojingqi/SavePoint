import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface ContentBodyProps {
  children: ReactNode;
  className?: string;
}

/** 为文章、项目和说明内容提供统一的正文排版。 */
export function ContentBody({ children, className }: ContentBodyProps) {
  return <div className={cn("markdown-content", className)}>{children}</div>;
}
