import type { Metadata } from "next";
import Link from "next/link";
import { PixelSeparator } from "@/components/pixel-separator";
import { ArticleCardBrowser } from "@/components/article-card-browser";
import { ArticleCollectionDirectory } from "@/components/article-collection-directory";
import { CardReveal } from "@/components/card-reveal";

import { articlesList, collectionsList } from "@/lib/articles";

const pageTitle = "文章存档";
const pageDescription = "关于创作过程的长期记录。";

export const metadata: Metadata = {
  title: pageTitle,
  description: pageDescription,
};

export default function ArticlesPage() {
  return (
    <div className="content-page-grid pixel-grid">
      <section className="container mx-auto px-4 py-16">
        {/* 页面标题与栏目说明 */}
        <div className="text-center mb-16">
          <p className="mb-3 font-mono text-sm font-bold tracking-[0.24em] text-primary">
            Article Archive
          </p>
          <h1 className="text-4xl md:text-5xl font-bold mb-4">{pageTitle}</h1>
          <p className="mx-auto max-w-2xl text-xl text-muted-foreground">
            {pageDescription}
          </p>
        </div>
        
        <PixelSeparator />

        {collectionsList.length > 0 && (
          <section aria-labelledby="article-collections-heading" className="mx-auto mt-12 max-w-6xl">
            <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
              <h2 id="article-collections-heading" className="text-2xl font-bold md:text-3xl">
                文章合集
              </h2>
              {collectionsList.length > 3 && (
                <Link
                  href="/articles/collections"
                  className="text-sm font-semibold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  查看全部 {collectionsList.length} 个合集
                </Link>
              )}
            </div>
            <div className="space-y-6">
              {collectionsList.slice(0, 3).map((collection, index) => (
                <CardReveal key={collection.slug} index={index}>
                  <ArticleCollectionDirectory collection={collection} />
                </CardReveal>
              ))}
            </div>
          </section>
        )}

        {/* 文章卡片列表 */}
        <section aria-labelledby="all-articles-heading" className="mx-auto mt-12 max-w-6xl">
          <h2 id="all-articles-heading" className="mb-6 text-2xl font-bold md:text-3xl">
            全部文章
          </h2>
          <ArticleCardBrowser
            articles={articlesList.map((article) => ({
              title: article.title,
              excerpt: article.excerpt,
              slug: article.slug,
              date: article.date,
              sequence: article.sequence,
              imageUrl: article.imageUrl,
              imageAlt: article.imageAlt,
              cardImageScale: article.cardImageScale,
              tags: article.tags,
            }))}
          />
        </section>
      </section>
    </div>
  );
}
