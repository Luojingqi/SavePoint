import type { MDXComponents } from "mdx/types";
import { CodeBlock } from "@/components/code-block";
import {
  MarkdownImage,
  MarkdownLink,
  MarkdownTable,
} from "@/components/markdown-elements";

const components: MDXComponents = {
  a: MarkdownLink,
  img: MarkdownImage,
  pre: CodeBlock,
  table: MarkdownTable,
};

export function useMDXComponents(): MDXComponents {
  return components;
}
