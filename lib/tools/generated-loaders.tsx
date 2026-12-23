"use client";

// 此文件由 scripts/generate-tool-registry.mjs 生成，请勿手动编辑。
import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import { ToolLoading } from "@/components/tools/tool-loading";
import { toolCatalog, type ToolSlug } from "./generated-catalog";

export const toolLoaders = {
  [toolCatalog[0].slug]: dynamic(
    () =>
      import("@/lib/tools/modules/10-json-formatter/content").then(
        (module) => module.default,
      ),
    { loading: ToolLoading },
  ),
  [toolCatalog[1].slug]: dynamic(
    () =>
      import("@/lib/tools/modules/40-image-to-scan/content").then(
        (module) => module.default,
      ),
    { loading: ToolLoading },
  ),
} satisfies Record<ToolSlug, ComponentType>;
