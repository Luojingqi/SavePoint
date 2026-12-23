import Link from "next/link";
import { ArrowRightIcon } from "lucide-react";
import { ArticleCollectionArticleList } from "@/components/article-collection-article-list";
import type { ResolvedArticleCollection } from "@/lib/articles";
import { cn } from "@/lib/utils";

export function ArticleCollectionDirectory({
  collection,
}: {
  collection: ResolvedArticleCollection;
}) {
  const collectionHref = `/articles/collections/${collection.slug}`;

  return (
    <article className="article-collection-spread">
      <div>
        <Link
          href={collectionHref}
          aria-label={`进入合集：${collection.title}`}
          className="group relative isolate flex min-w-0 flex-col overflow-hidden py-7 pl-6 pr-20 transition-colors before:absolute before:inset-x-0 before:top-0 before:h-1 before:origin-center before:scale-x-0 before:bg-accent before:transition-transform hover:bg-primary/[0.055] hover:before:scale-x-100 focus-visible:bg-primary/[0.055] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent focus-visible:before:scale-x-100 motion-reduce:before:transition-none sm:py-8 sm:pl-8 sm:pr-24 lg:pl-10 lg:pr-28"
        >
          <h3 className="relative max-w-4xl break-words text-[2rem] font-bold leading-[1.25] tracking-[0.01em] transition-colors group-hover:text-primary group-focus-visible:text-primary sm:text-[2.35rem] lg:text-[2.6rem]">
            {collection.title}
          </h3>
          <p className="relative mt-4 max-w-3xl text-sm leading-7 text-muted-foreground">
            {collection.description}
          </p>
          <span className="absolute right-6 top-7 font-mono text-xs font-medium text-muted-foreground sm:right-8 sm:top-8 lg:right-10">
            共 {collection.articles.length} 篇
          </span>
          <ArrowRightIcon
            size={18}
            className="absolute bottom-7 right-6 text-primary transition-transform group-hover:translate-x-1.5 group-focus-visible:translate-x-1.5 motion-reduce:transform-none sm:bottom-8 sm:right-8 lg:right-10"
            aria-hidden="true"
          />
        </Link>

        <div
          className={cn(
            "min-w-0 border-t border-border/70 bg-card/25 px-3 py-5 sm:px-5 lg:px-7 lg:py-8",
            collection.articles.length <= 2 && "flex flex-col justify-center",
          )}
        >
          <p className="mb-2 px-3 font-mono text-xs font-bold tracking-[0.12em] text-muted-foreground sm:px-4">
            文章目录 / {String(collection.articles.length).padStart(2, "0")}
          </p>
          <ArticleCollectionArticleList
            articles={collection.articles}
            ariaLabel={`${collection.title}的文章目录`}
            featureSingleArticle={collection.articles.length === 1}
          />
        </div>
      </div>
    </article>
  );
}
