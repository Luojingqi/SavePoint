import Link from "next/link";
import type { ComponentProps } from "react";
import { ExternalLinkIcon } from "lucide-react";

function hasUnsafeProtocol(href: string): boolean {
  const protocol = href.match(/^([a-z][a-z\d+.-]*):/i)?.[1]?.toLowerCase();

  return (
    protocol !== undefined &&
    !["http", "https", "mailto", "tel"].includes(protocol)
  );
}

/** MDX 与运行时 Markdown 共用的安全链接渲染。 */
export function MarkdownLink({
  ref: _ref,
  href = "",
  children,
  ...props
}: ComponentProps<"a">) {
  if (hasUnsafeProtocol(href)) {
    return <span>{children}</span>;
  }

  const isInternalLink =
    href.startsWith("/") || href.startsWith("#") || href.startsWith(".");
  const isExternalWebLink = /^https?:\/\//i.test(href);

  if (isInternalLink) {
    return (
      <Link href={href} {...props}>
        {children}
      </Link>
    );
  }

  return (
    <a
      href={href}
      target={isExternalWebLink ? "_blank" : undefined}
      rel={isExternalWebLink ? "noopener noreferrer" : undefined}
      {...props}
    >
      {children}
      {isExternalWebLink && (
        <ExternalLinkIcon
          className="markdown-external-link-icon"
          aria-hidden="true"
        />
      )}
    </a>
  );
}

/** MDX 与运行时 Markdown 共用的图片默认属性。 */
export function MarkdownImage({
  ref: _ref,
  alt = "",
  ...props
}: ComponentProps<"img">) {
  return <img alt={alt} loading="lazy" decoding="async" {...props} />;
}

/** MDX 与运行时 Markdown 共用的响应式表格容器。 */
export function MarkdownTable({
  ref: _ref,
  ...props
}: ComponentProps<"table">) {
  return (
    <div className="markdown-table-wrapper">
      <table {...props} />
    </div>
  );
}
