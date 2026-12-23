import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { remarkSoftBreaks } from "@/lib/markdown/soft-breaks.mjs";
import {
  MarkdownImage,
  MarkdownLink,
  MarkdownTable,
} from "@/components/markdown-elements";

interface MarkdownContentProps {
  content: string;
}

const markdownComponents: Components = {
  a({ node: _node, ref: _ref, href = "", children, ...props }) {
    return (
      <MarkdownLink href={href} {...props}>
        {children}
      </MarkdownLink>
    );
  },
  img({ node: _node, alt = "", ...props }) {
    return <MarkdownImage alt={alt} {...props} />;
  },
  table({ node: _node, ...props }) {
    return <MarkdownTable {...props} />;
  },
};

export function MarkdownContent({ content }: MarkdownContentProps) {
  return (
    <div className="markdown-content">
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkSoftBreaks]}
        components={markdownComponents}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
