// 此文件由 scripts/generate-tool-registry.mjs 生成，请勿手动编辑。
import { manifest as tool10Manifest } from "@/lib/tools/modules/10-json-formatter/manifest";
import { manifest as tool40Manifest } from "@/lib/tools/modules/40-image-to-scan/manifest";
import { defineToolCatalog } from "./define-tool";

export const toolCatalog = defineToolCatalog([
  { ...tool10Manifest, title: tool10Manifest.title?.trim() || "json-formatter", slug: tool10Manifest.slug ?? "10", order: 10 },
  { ...tool40Manifest, title: tool40Manifest.title?.trim() || "image-to-scan", slug: tool40Manifest.slug ?? "40", order: 40 },
] as const);

export type ToolSlug = (typeof toolCatalog)[number]["slug"];
