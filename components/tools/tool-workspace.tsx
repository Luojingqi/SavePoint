"use client";

import { Suspense } from "react";
import { ToolErrorBoundary } from "@/components/tools/tool-error-boundary";
import { ToolLoading } from "@/components/tools/tool-loading";
import { toolLoaders } from "@/lib/tools/generated-loaders";
import type { ToolSlug } from "@/lib/tools";

interface ToolWorkspaceProps {
  slug: ToolSlug;
}

export function ToolWorkspace({ slug }: ToolWorkspaceProps) {
  const WorkspaceComponent = toolLoaders[slug];

  return (
    <ToolErrorBoundary resetKey={slug}>
      <Suspense fallback={<ToolLoading />}>
        <WorkspaceComponent />
      </Suspense>
    </ToolErrorBoundary>
  );
}
