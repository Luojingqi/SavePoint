import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeftIcon } from "lucide-react";
import { PixelSeparator } from "@/components/pixel-separator";
import { ProgressiveImage } from "@/components/progressive-image";
import { Button } from "@/components/ui/button";
import { ContentMarkerNavigation } from "@/components/content-marker-navigation";
import { ToolShell } from "@/components/tools/tool-shell";
import { ToolWorkspace } from "@/components/tools/tool-workspace";
import { tools } from "@/lib/tools";

export function generateStaticParams() {
  return Object.keys(tools).map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const tool = tools[slug];

  return {
    title: tool?.title ?? "工具不存在",
    description: tool?.description,
  };
}

export default async function ToolPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const tool = tools[slug];

  if (!tool) {
    notFound();
  }

  const toolNumber = String(tool.order).padStart(2, "0");

  return (
    <div className="content-page-grid pixel-grid">
      <article className="container mx-auto px-4 py-16">
        <div className="mx-auto max-w-6xl">
          <Button asChild variant="outline" className="pixel-button mb-8">
            <Link href="/tools" className="flex items-center">
              <ArrowLeftIcon className="mr-2 h-5 w-5" />返回工具列表
            </Link>
          </Button>

          <div className="mb-5 flex items-center gap-3 font-mono text-sm font-bold tracking-[0.2em] text-primary">
            <span className="h-2 w-2 bg-accent shadow-[0_0_10px_hsl(var(--shadow-highlight-color)/0.8)]" />
            Tool // {toolNumber}
          </div>
          <div className="mb-5 flex items-center justify-between gap-6">
            <h1 className="text-3xl font-bold md:text-5xl">{tool.title}</h1>
            {tool.iconUrl ? (
              <span className="flex h-16 w-16 shrink-0 items-center justify-center border-2 border-border bg-muted md:h-20 md:w-20">
                <ProgressiveImage
                  src={tool.iconUrl}
                  alt={`${tool.title} 图标`}
                  width={52}
                  height={52}
                  containerClassName="h-11 w-11 md:h-14 md:w-14"
                  className="h-full w-full object-contain"
                />
              </span>
            ) : null}
          </div>
          <p className="max-w-3xl text-lg leading-relaxed text-muted-foreground md:text-xl">
            {tool.description}
          </p>

          <PixelSeparator />

          <ContentMarkerNavigation>
            <ToolShell
              title={`${tool.title} 工作台`}
              workspaceId={`${tool.slug}-workspace-title`}
            >
              <ToolWorkspace slug={tool.slug} />
            </ToolShell>
          </ContentMarkerNavigation>
        </div>
      </article>
    </div>
  );
}
