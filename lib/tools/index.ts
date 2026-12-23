import { toolCatalog } from "./generated-catalog";
import type { ToolManifest } from "./define-tool";
import type { ToolSlug } from "./generated-catalog";
import {
  isContentAccessible,
  isContentVisible,
} from "@/lib/content-status";

export { defineTool, defineToolCatalog } from "./define-tool";
export type {
  ToolImageSource,
  ToolManifest,
  ToolManifestInput,
  ToolVideoSource,
} from "./define-tool";
export type { ToolSlug } from "./generated-catalog";

export type Tool = Omit<ToolManifest, "slug"> & { slug: ToolSlug };
export type ToolFields = ToolManifest;

const registeredTools: readonly Tool[] = toolCatalog;

const accessibleTools: Tool[] = [...registeredTools]
  .filter((tool) => isContentAccessible(tool.status))
  .sort((left, right) => left.order - right.order);

export const toolsList = accessibleTools.filter((tool) =>
  isContentVisible(tool.status),
);

export const tools = accessibleTools.reduce<Record<string, Tool>>(
  (toolsBySlug, tool) => {
    toolsBySlug[tool.slug] = tool;
    return toolsBySlug;
  },
  {},
);
