import { cn } from "@/lib/utils";

export interface ContentMarkerProps {
  /** 展开导航后显示的节点标题。 */
  title: string;
  /** 可选的稳定锚点；仅在需要 URL 深链接时填写。 */
  id?: string;
  className?: string;
}

/** 在 TSX 或 MDX 正文中声明一个可被左侧导航发现的关键节点。 */
export function ContentMarker({
  title,
  id,
  className,
}: ContentMarkerProps) {
  return (
    <span
      id={id}
      data-content-marker=""
      data-content-marker-title={title.trim()}
      aria-hidden="true"
      className={cn(
        "content-marker pointer-events-none -mb-px block h-px w-px scroll-mt-28 opacity-0",
        className,
      )}
    />
  );
}
