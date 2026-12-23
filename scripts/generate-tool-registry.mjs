import { access, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);
const toolsDirectory = path.join(
  projectRoot,
  "lib",
  "tools",
  "modules",
);
const catalogFile = path.join(
  projectRoot,
  "lib",
  "tools",
  "generated-catalog.ts",
);
const loadersFile = path.join(
  projectRoot,
  "lib",
  "tools",
  "generated-loaders.tsx",
);
const toolSlugSegment = "A-Za-z0-9\\u3400-\\u4dbf\\u4e00-\\u9fff";
const toolDirectoryPattern = new RegExp(
  `^(\\d+)-([${toolSlugSegment}]+(?:-[${toolSlugSegment}]+)*)$`,
);

const entries = await readdir(toolsDirectory, { withFileTypes: true });
const tools = entries
  .filter((entry) => entry.isDirectory())
  .flatMap((entry) => {
    const match = entry.name.match(toolDirectoryPattern);

    if (!match) {
      return [];
    }

    return [
      {
        directoryName: entry.name,
        order: Number(match[1]),
        slug: match[2],
        fallbackTitle: match[2],
      },
    ];
  })
  .sort(
    (left, right) =>
      left.order - right.order || left.slug.localeCompare(right.slug),
  );

for (const tool of tools) {
  if (!Number.isSafeInteger(tool.order)) {
    throw new Error(`工具目录编号超出安全整数范围：${tool.directoryName}`);
  }

  await access(path.join(toolsDirectory, tool.directoryName, "manifest.ts"));
  await access(path.join(toolsDirectory, tool.directoryName, "content.tsx"));
}

const catalogImports = tools
  .map(
    (tool) =>
      `import { manifest as tool${tool.order}Manifest } from "@/lib/tools/modules/${tool.directoryName}/manifest";`,
  )
  .join("\n");
const catalogEntries = tools
  .map(
    (tool) =>
      `  { ...tool${tool.order}Manifest, title: tool${tool.order}Manifest.title?.trim() || ${JSON.stringify(tool.fallbackTitle)}, slug: tool${tool.order}Manifest.slug ?? ${JSON.stringify(String(tool.order))}, order: ${tool.order} },`,
  )
  .join("\n");
const catalogSource = `// 此文件由 scripts/generate-tool-registry.mjs 生成，请勿手动编辑。
${catalogImports}
import { defineToolCatalog } from "./define-tool";

export const toolCatalog = defineToolCatalog([
${catalogEntries}
] as const);

export type ToolSlug = (typeof toolCatalog)[number]["slug"];
`;

const loaderEntries = tools
  .map(
    (tool, index) => `  [toolCatalog[${index}].slug]: dynamic(
    () =>
      import("@/lib/tools/modules/${tool.directoryName}/content").then(
        (module) => module.default,
      ),
    { loading: ToolLoading },
  ),`,
  )
  .join("\n");
const loadersSource = `"use client";

// 此文件由 scripts/generate-tool-registry.mjs 生成，请勿手动编辑。
import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import { ToolLoading } from "@/components/tools/tool-loading";
import { toolCatalog, type ToolSlug } from "./generated-catalog";

export const toolLoaders = {
${loaderEntries}
} satisfies Record<ToolSlug, ComponentType>;
`;

await Promise.all([
  writeFile(catalogFile, catalogSource, "utf8"),
  writeFile(loadersFile, loadersSource, "utf8"),
]);

console.log(
  `已自动注册 ${tools.length} 个工具：${
    tools.map((tool) => tool.directoryName).join(", ") || "无"
  }`,
);
