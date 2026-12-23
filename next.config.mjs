import createMDX from "@next/mdx";
import rehypePrettyCode from "rehype-pretty-code";
import remarkGfm from "remark-gfm";
import { remarkSoftBreaks } from "./lib/markdown/soft-breaks.mjs";
import {
  rehypeExposeCodeBlockName,
  remarkCodeBlockName,
} from "./lib/markdown/code-block-plugins.mjs";

const prettyCodeOptions = {
  theme: {
    light: "everforest-light",
    dark: "everforest-dark",
  },
  keepBackground: false,
  bypassInlineCode: true,
  defaultLang: {
    block: "plaintext",
  },
};

const withMDX = createMDX({
  extension: /\.mdx$/,
  options: {
    remarkPlugins: [remarkGfm, remarkSoftBreaks, remarkCodeBlockName],
    rehypePlugins: [
      [rehypePrettyCode, prettyCodeOptions],
      rehypeExposeCodeBlockName,
    ],
  },
});

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "export",
  agentRules: false,
  pageExtensions: ["js", "jsx", "mdx", "ts", "tsx"],
  webpack(config, { dev, isServer }) {
    const mediaRule = {
      test: /\.(mp4|m4v|mov|webm|ogv|ogg)$/i,
      type: "asset/resource",
    };

    if (isServer) {
      mediaRule.generator = {
        filename: "static/media/[name].[contenthash:8][ext]",
        // The production server compiler emits from `.next/server/chunks`,
        // while the development compiler emits from `.next/server`.
        outputPath: dev ? "../" : "../../",
      };
    }

    config.module.rules.push(mediaRule);

    return config;
  },
  images: { unoptimized: true },
};

export default withMDX(nextConfig);

