"use client";

import { useState } from "react";
import {
  Braces,
  Check,
  Clipboard,
  Download,
  Eraser,
  Minimize2,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  ToolActions,
  ToolEditorPanel,
  ToolFeedback,
  ToolMetrics,
} from "@/components/tools/tool-primitives";
import { useCopyToClipboard } from "@/hooks/tools/use-copy-to-clipboard";
import { useDownloadFile } from "@/hooks/tools/use-download-file";
import { useToolFeedback } from "@/hooks/tools/use-tool-feedback";

type IndentOption = "2" | "4" | "tab";

interface JsonMetrics {
  characters: number;
  bytes: number;
  nodes: number;
  depth: number;
}

const exampleJson = `{
  "project": "SavePoint.DEV",
  "features": ["像素风界面", "工具列表", "深浅主题"],
  "settings": {
    "language": "zh-CN",
    "published": true,
    "version": 1
  },
  "author": null
}`;

function getIndent(option: IndentOption) {
  if (option === "tab") {
    return "\t";
  }

  return Number(option);
}

function describeJsonError(error: unknown, source: string) {
  const message = error instanceof Error ? error.message : "无法解析这段 JSON。";
  const lineColumnMatch = message.match(/line\s+(\d+)\s+column\s+(\d+)/i);

  if (lineColumnMatch) {
    return `第 ${lineColumnMatch[1]} 行，第 ${lineColumnMatch[2]} 列：${message}`;
  }

  const positionMatch = message.match(/position\s+(\d+)/i);

  if (!positionMatch) {
    return message;
  }

  const position = Number(positionMatch[1]);
  const contentBeforeError = source.slice(0, position);
  const line = contentBeforeError.split("\n").length;
  const lastLineBreak = contentBeforeError.lastIndexOf("\n");
  const column = position - lastLineBreak;

  return `第 ${line} 行，第 ${column} 列：${message}`;
}

function getMetrics(value: unknown, result: string): JsonMetrics {
  let nodes = 0;
  let depth = 0;

  const visit = (currentValue: unknown, currentDepth: number) => {
    nodes += 1;
    depth = Math.max(depth, currentDepth);

    if (Array.isArray(currentValue)) {
      currentValue.forEach((item) => visit(item, currentDepth + 1));
      return;
    }

    if (currentValue && typeof currentValue === "object") {
      Object.values(currentValue).forEach((item) => visit(item, currentDepth + 1));
    }
  };

  visit(value, 1);

  return {
    characters: result.length,
    bytes: new TextEncoder().encode(result).length,
    nodes,
    depth,
  };
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("zh-CN").format(value);
}

export default function JsonFormatterContent() {
  const [input, setInput] = useState("");
  const [output, setOutput] = useState("");
  const [indent, setIndent] = useState<IndentOption>("2");
  const [metrics, setMetrics] = useState<JsonMetrics | null>(null);
  const {
    feedback,
    showSuccess,
    showError,
    clearFeedback,
  } = useToolFeedback();
  const copyToClipboard = useCopyToClipboard();
  const downloadFile = useDownloadFile();

  const parseInput = () => {
    if (!input.trim()) {
      throw new Error("请先输入需要处理的 JSON 内容。");
    }

    return JSON.parse(input) as unknown;
  };

  const transformJson = (mode: "format" | "compress") => {
    try {
      const parsed = parseInput();
      const result =
        JSON.stringify(
          parsed,
          null,
          mode === "format" ? getIndent(indent) : undefined,
        ) ?? "null";

      setOutput(result);
      setMetrics(getMetrics(parsed, result));
      showSuccess(
        mode === "format"
          ? "格式化完成，JSON 结构有效。"
          : "压缩完成，已移除多余空白。",
      );
    } catch (error) {
      setOutput("");
      setMetrics(null);
      showError(describeJsonError(error, input));
    }
  };

  const validateJson = () => {
    try {
      const parsed = parseInput();
      const source = input.trim();

      setMetrics(getMetrics(parsed, source));
      showSuccess("校验通过，这是一段有效的 JSON。");
    } catch (error) {
      setMetrics(null);
      showError(describeJsonError(error, input));
    }
  };

  const copyResult = async () => {
    const content = output || input.trim();

    if (!content) {
      showError("当前没有可复制的内容。");
      return;
    }

    const copied = await copyToClipboard(content);

    if (copied) {
      showSuccess("内容已复制到剪贴板。");
    } else {
      showError("复制失败，请手动选择并复制内容。");
    }
  };

  const downloadResult = () => {
    const content = output || input.trim();

    if (!content) {
      showError("当前没有可下载的内容。");
      return;
    }

    try {
      JSON.parse(content);
    } catch (error) {
      showError(describeJsonError(error, content));
      return;
    }

    const downloaded = downloadFile({
      content,
      fileName: "formatted.json",
      mimeType: "application/json;charset=utf-8",
    });

    if (downloaded) {
      showSuccess("JSON 文件已生成并开始下载。");
    } else {
      showError("文件生成失败，请复制内容后手动保存。");
    }
  };

  const loadExample = () => {
    setInput(exampleJson);
    setOutput("");
    setMetrics(null);
    showSuccess("示例数据已载入，按 Ctrl / ⌘ + Enter 快速格式化。");
  };

  const clearAll = () => {
    setInput("");
    setOutput("");
    setMetrics(null);
    clearFeedback();
  };

  const handleInputChange = (value: string) => {
    setInput(value);
    setOutput("");
    setMetrics(null);
    clearFeedback();
  };

  return (
    <>
      <ToolActions>
        <Button
          type="button"
          size="sm"
          className="pixel-button rounded-none px-3 text-xs"
          onClick={() => transformJson("format")}
          title="格式化（Ctrl / ⌘ + Enter）"
        >
          <Sparkles className="mr-2 h-4 w-4" />格式化
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="rounded-none border-2 border-border bg-card px-3 text-xs hover:border-accent hover:bg-secondary"
          onClick={() => transformJson("compress")}
        >
          <Minimize2 className="mr-2 h-4 w-4" />压缩
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="rounded-none border-2 border-border bg-card px-3 text-xs hover:border-accent hover:bg-secondary"
          onClick={validateJson}
        >
          <Check className="mr-2 h-4 w-4" />校验
        </Button>

        <label className="ml-0 flex h-9 items-center gap-2 border-2 border-border bg-card px-3 text-xs text-muted-foreground sm:ml-1">
          缩进
          <select
            value={indent}
            onChange={(event) => setIndent(event.target.value as IndentOption)}
            className="bg-transparent font-mono text-xs font-bold text-foreground outline-none"
            aria-label="格式化缩进"
          >
            <option value="2">2 空格</option>
            <option value="4">4 空格</option>
            <option value="tab">Tab</option>
          </select>
        </label>

        <div className="flex-1" />

        <Button
          type="button"
          variant="outline"
          size="sm"
          className="rounded-none border-2 border-border bg-card px-3 text-xs hover:border-accent hover:bg-secondary"
          onClick={loadExample}
        >
          <Braces className="mr-2 h-4 w-4" />示例
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="rounded-none border-2 border-border bg-card px-3 text-xs hover:border-accent hover:bg-secondary"
          onClick={clearAll}
        >
          <Eraser className="mr-2 h-4 w-4" />清空
        </Button>
      </ToolActions>

      <div className="grid gap-[2px] border-2 border-border bg-border lg:grid-cols-2">
        <ToolEditorPanel
          label="INPUT.JSON"
          htmlFor="json-input"
          meta={`${formatNumber(input.length)} 字符`}
        >
          <textarea
            id="json-input"
            value={input}
            onChange={(event) => handleInputChange(event.target.value)}
            onKeyDown={(event) => {
              if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
                event.preventDefault();
                transformJson("format");
              }
            }}
            className="block min-h-[24rem] w-full resize-y bg-card p-4 font-mono text-xs leading-6 text-foreground outline-none placeholder:text-muted-foreground/70 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent"
            placeholder={'粘贴 JSON，例如：\n{\n  "hello": "world"\n}'}
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
          />
        </ToolEditorPanel>

        <ToolEditorPanel
          label="OUTPUT.JSON"
          htmlFor="json-output"
          tone="accent"
          actions={
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={copyResult}
                className="flex h-7 items-center gap-1 border border-transparent px-2 text-xs text-muted-foreground transition-colors hover:border-accent hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <Clipboard className="h-3.5 w-3.5" />复制
              </button>
              <button
                type="button"
                onClick={downloadResult}
                className="flex h-7 items-center gap-1 border border-transparent px-2 text-xs text-muted-foreground transition-colors hover:border-accent hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <Download className="h-3.5 w-3.5" />下载
              </button>
            </div>
          }
        >
          <textarea
            id="json-output"
            value={output}
            readOnly
            className="block min-h-[24rem] w-full resize-y bg-card p-4 font-mono text-xs leading-6 text-foreground outline-none placeholder:text-muted-foreground/70 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent"
            placeholder="格式化或压缩后的结果将在这里显示。"
            spellCheck={false}
          />
        </ToolEditorPanel>
      </div>

      <ToolFeedback
        feedback={feedback}
        idleText="数据仅在当前浏览器中处理，不会上传到服务器。"
      />

      <ToolMetrics
        metrics={[
          {
            label: "字符",
            value: metrics ? formatNumber(metrics.characters) : "—",
          },
          {
            label: "字节",
            value: metrics ? formatNumber(metrics.bytes) : "—",
          },
          {
            label: "节点",
            value: metrics ? formatNumber(metrics.nodes) : "—",
          },
          {
            label: "层级",
            value: metrics ? formatNumber(metrics.depth) : "—",
          },
        ]}
      />
    </>
  );
}
