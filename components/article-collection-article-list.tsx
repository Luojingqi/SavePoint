import Link from "next/link";
import { ArrowRightIcon } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { ProgressiveImage } from "@/components/progressive-image";
import type { Article } from "@/lib/articles";
import { cn } from "@/lib/utils";

interface ArticleCollectionArticleListProps {
  articles: readonly Article[];
  featureSingleArticle?: boolean;
  ariaLabel?: string;
}

export function ArticleCollectionArticleList({
  articles,
  featureSingleArticle = false,
  ariaLabel,
}: ArticleCollectionArticleListProps) {
  return (
    <TooltipProvider delayDuration={240} skipDelayDuration={100}>
      <ol aria-label={ariaLabel} className="divide-y divide-border/70">
        {articles.map((article, index) => (
          <li key={article.slug}>
            <Tooltip>
              <TooltipTrigger asChild>
                <Link
                  href={`/articles/${article.slug}`}
                  className="group relative flex min-h-16 min-w-0 items-start gap-4 px-3 py-4 transition-colors before:absolute before:inset-y-3 before:left-0 before:w-0.5 before:bg-accent before:opacity-0 before:transition-opacity hover:bg-primary/[0.055] hover:before:opacity-100 focus-visible:bg-primary/[0.055] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent focus-visible:before:opacity-100 sm:px-4"
                >
                  <span
                    aria-hidden="true"
                    className="w-8 shrink-0 pt-0.5 font-mono text-sm font-bold text-primary/80"
                  >
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span
                      className={cn(
                        "block break-words text-base font-semibold leading-7 text-foreground group-hover:text-primary group-focus-visible:text-primary",
                        featureSingleArticle && "text-lg leading-8 md:text-xl",
                      )}
                    >
                      {article.title}
                    </span>
                    {featureSingleArticle && (
                      <>
                        <span className="mt-2 block max-w-2xl text-sm leading-7 text-muted-foreground">
                          {article.excerpt}
                        </span>
                        <time
                          dateTime={article.date}
                          className="mt-3 block font-mono text-xs text-muted-foreground sm:hidden"
                        >
                          {article.date}
                        </time>
                      </>
                    )}
                  </span>
                  <time
                    dateTime={article.date}
                    className="hidden shrink-0 pt-1 font-mono text-xs text-muted-foreground sm:block"
                  >
                    {article.date}
                  </time>
                  <ArrowRightIcon
                    className="mt-1 h-4 w-4 shrink-0 text-muted-foreground transition-[color,transform] group-hover:translate-x-1 group-hover:text-primary group-focus-visible:translate-x-1 group-focus-visible:text-primary motion-reduce:transform-none"
                    aria-hidden="true"
                  />
                </Link>
              </TooltipTrigger>
              <TooltipContent
                side="top"
                sideOffset={8}
                className="w-[min(26rem,calc(100vw-2rem))] rounded-none border-accent/50 bg-popover p-0 shadow-[3px_3px_0_hsl(var(--shadow-color)/0.3)]"
              >
                <div>
                  <ProgressiveImage
                    src={article.imageUrl}
                    alt={article.imageAlt || article.title}
                    fill
                    sizes="416px"
                    containerClassName="aspect-[4/3] w-full"
                    className="object-cover object-center"
                    style={{ imageRendering: "pixelated" }}
                  />
                  <p className="px-4 py-3 text-sm leading-6 text-popover-foreground">
                    {article.excerpt}
                  </p>
                </div>
              </TooltipContent>
            </Tooltip>
          </li>
        ))}
      </ol>
    </TooltipProvider>
  );
}
