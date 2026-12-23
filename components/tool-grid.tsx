import { CardReveal } from "@/components/card-reveal";
import { ToolCard } from "@/components/tool-card";
import type { Tool } from "@/lib/tools";

interface ToolGridProps {
  tools: Tool[];
  showCardBackgrounds?: boolean;
}

export function ToolGrid({
  tools,
  showCardBackgrounds = false,
}: ToolGridProps) {
  return (
    <div className="pixel-card mx-auto max-w-6xl overflow-hidden">
      <div className="grid grid-cols-1 gap-[2px] bg-border sm:grid-cols-2 lg:grid-cols-3">
        {tools.map((tool, index) => (
          <CardReveal key={tool.slug} index={index} bounce>
            <ToolCard
              tool={tool}
              showBackground={showCardBackgrounds}
            />
          </CardReveal>
        ))}
      </div>
    </div>
  );
}
