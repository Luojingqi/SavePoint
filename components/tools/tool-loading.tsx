export function ToolLoading() {
  return (
    <div
      className="space-y-4"
      role="status"
      aria-label="正在加载工具工作台"
    >
      <div className="pixel-loading-block h-9 w-72 max-w-full bg-muted" />
      <div className="pixel-loading-block h-96 bg-muted/70" />
      <span className="sr-only">正在加载工具工作台……</span>
    </div>
  );
}
