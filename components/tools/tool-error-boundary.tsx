"use client";

import { Component, type ErrorInfo, type ReactNode } from "react";
import { AlertTriangleIcon, RotateCcwIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ToolErrorBoundaryProps {
  children: ReactNode;
  resetKey: string;
}

interface ToolErrorBoundaryState {
  error: Error | null;
}

export class ToolErrorBoundary extends Component<
  ToolErrorBoundaryProps,
  ToolErrorBoundaryState
> {
  state: ToolErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ToolErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("工具工作台运行失败", error, errorInfo);
  }

  componentDidUpdate(previousProps: ToolErrorBoundaryProps) {
    if (
      this.state.error &&
      previousProps.resetKey !== this.props.resetKey
    ) {
      this.setState({ error: null });
    }
  }

  private reset = () => {
    this.setState({ error: null });
  };

  render() {
    if (!this.state.error) {
      return this.props.children;
    }

    return (
      <div
        className="border-2 border-destructive/60 bg-destructive/10 p-6"
        role="alert"
      >
        <AlertTriangleIcon className="mb-4 h-8 w-8 text-destructive" />
        <h2 className="text-xl font-bold">工具暂时无法运行</h2>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          当前工作台遇到了意外错误，其他页面内容不受影响。可以尝试重新加载工具。
        </p>
        <Button
          type="button"
          variant="outline"
          className="pixel-button mt-5"
          onClick={this.reset}
        >
          <RotateCcwIcon className="mr-2 h-4 w-4" />
          重新加载工具
        </Button>
      </div>
    );
  }
}
