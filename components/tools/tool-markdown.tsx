import { MarkdownContent } from "@/components/markdown-content";
import { cn } from "@/lib/utils";

interface ToolMarkdownProps {
  content: string;
  className?: string;
}

/** 在工具工作台内部渲染内联 Markdown，空内容不会生成占位区域。 */
export function ToolMarkdown({ content, className }: ToolMarkdownProps) {
  const markdown = content.trim();

  if (!markdown) {
    return null;
  }

  return (
    <section
      className={cn("mt-8 border-t-2 border-border pt-8", className)}
    >
      <MarkdownContent content={markdown} />
    </section>
  );
}
