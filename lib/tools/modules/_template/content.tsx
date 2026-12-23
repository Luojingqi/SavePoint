"use client";

import { Button } from "@/components/ui/button";
import {
  ToolActions,
  ToolFeedback,
} from "@/components/tools/tool-primitives";
import { ToolMarkdown } from "@/components/tools/tool-markdown";
import { ToolMdx } from "@/components/tools/tool-mdx";
import { useToolFeedback } from "@/hooks/tools/use-tool-feedback";
import Help from "./help.mdx";

export default function ToolContentTemplate() {
  const { feedback, showSuccess } = useToolFeedback();

  return (
    <>
      <ToolActions>
        <Button
          type="button"
          className="pixel-button"
          onClick={() => showSuccess("工具操作完成。")}
        >
          执行操作
        </Button>
      </ToolActions>

      <div className="border-2 border-border bg-card p-6">
        在这里实现工具的输入、处理和输出区域。
      </div>

      <ToolFeedback
        feedback={feedback}
        idleText="工具已准备就绪，数据默认仅在浏览器中处理。"
      />

      <ToolMarkdown
        content={`
## 使用说明

这里可以直接书写 Markdown 内容。

### 支持的内容

- 标题、段落和列表
- **粗体**、*斜体*和行内代码
- [站内链接](/tools)与[外部链接](https://example.com)
- 图片、引用、表格和代码块
`}
      />

      <ToolMdx>
        <Help />
      </ToolMdx>
    </>
  );
}
