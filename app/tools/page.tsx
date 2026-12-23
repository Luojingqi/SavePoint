import type { Metadata } from "next";
import { PixelSeparator } from "@/components/pixel-separator";
import { ToolGrid } from "@/components/tool-grid";
import { toolsList } from "@/lib/tools";

const pageTitle = "工具存档";
const pageDescription = "分享一些实用或者好玩的工具。";

export const metadata: Metadata = {
  title: pageTitle,
  description: pageDescription,
};

export default function ToolsPage() {
  return (
    <div className="content-page-grid pixel-grid">
      <section className="container mx-auto px-4 py-16">
        <div className="mb-16 text-center">
          <p className="mb-3 font-mono text-sm font-bold tracking-[0.24em] text-primary">
            Tool Archive
          </p>
          <h1 className="mb-4 text-4xl font-bold md:text-5xl">{pageTitle}</h1>
          <p className="mx-auto max-w-2xl text-xl text-muted-foreground">
            {pageDescription}
          </p>
        </div>

        <PixelSeparator />

        <div className="mt-12">
          <ToolGrid tools={toolsList} />
        </div>
      </section>
    </div>
  );
}
