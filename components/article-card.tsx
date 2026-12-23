import Link from "next/link";
import type { StaticImageData } from "next/image";
import { Calendar } from "lucide-react";
import { CardTitle } from "@/components/card-title";
import { ProgressiveImage } from "@/components/progressive-image";
import { ResponsiveTagList } from "@/components/responsive-tag-list";
import { cn } from "@/lib/utils";

interface ArticleCardProps {
  title: string;
  excerpt: string;
  slug: string;
  date: string;
  imageUrl: string | StaticImageData;
  imageAlt?: string;
  cardImageScale?: number;
  tags: readonly string[];
  compact?: boolean;
}

export function ArticleCard({
  title,
  excerpt,
  slug,
  date,
  imageUrl,
  imageAlt,
  cardImageScale,
  tags,
  compact = false,
}: ArticleCardProps) {
  return (
    <div
      className={cn(
        "pixel-card flex h-full flex-col overflow-hidden transition-all duration-200 md:aspect-[3/4]",
        compact
          ? "hover:-translate-y-1 md:aspect-auto"
          : "hover:-translate-y-2",
      )}
    >
      <Link href={`/articles/${slug}`} className="group flex h-full flex-col">
        <ProgressiveImage
          src={imageUrl}
          alt={imageAlt ?? title}
          fill
          sizes="(min-width: 1024px) 384px, (min-width: 768px) 50vw, 100vw"
          containerClassName="relative aspect-[4/3] shrink-0"
          className="origin-center object-cover object-center group-hover:scale-110 group-focus-visible:scale-110 motion-reduce:transform-none"
          style={{ imageRendering: "pixelated", scale: cardImageScale }}
        />
        
        <div className="flex flex-grow flex-col p-4 md:min-h-0">
          <div className="mb-2 flex items-center text-xs leading-5 text-muted-foreground">
            <span className="flex items-center gap-1">
              <Calendar size={14} />
              {date}
            </span>
          </div>
          
          <CardTitle title={title} />
          <p
            className={cn(
              "mb-3 flex-grow text-sm leading-6 text-muted-foreground line-clamp-2",
              compact && "card-description-fade md:h-[5.8rem] md:flex-none",
            )}
          >
            {excerpt}
          </p>

          <ResponsiveTagList tags={tags} />
        </div>
      </Link>
    </div>
  );
}
