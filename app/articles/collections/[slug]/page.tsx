import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeftIcon } from "lucide-react";
import { ArticleCardBrowser } from "@/components/article-card-browser";
import { PixelSeparator } from "@/components/pixel-separator";
import { Button } from "@/components/ui/button";
import { collections } from "@/lib/articles";

export function generateStaticParams() {
  const slugs = Object.keys(collections);
  return (slugs.length > 0 ? slugs : ["__empty__"]).map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const collection = collections[slug];

  return {
    title: collection?.title ?? "合集不存在",
    description: collection?.description,
  };
}

export default async function ArticleCollectionPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const collection = collections[slug];

  if (!collection) notFound();

  return (
    <div className="content-page-grid pixel-grid">
      <section className="container mx-auto px-4 py-16">
        <div className="mx-auto max-w-6xl">
          <Button asChild variant="outline" className="pixel-button mb-10">
            <Link href="/articles" className="flex items-center">
              <ArrowLeftIcon className="mr-2 h-5 w-5" />返回文章存档
            </Link>
          </Button>

          <header className="mb-12">
            <div className="mb-3 flex items-center justify-between gap-4">
              <p className="text-sm font-bold text-primary">文章合集</p>
              <p className="shrink-0 text-sm text-muted-foreground">
                共 {collection.articles.length} 篇文章
              </p>
            </div>
            <div className="max-w-3xl">
              <h1 className="mb-4 text-4xl font-bold md:text-5xl">{collection.title}</h1>
              <p className="text-lg leading-8 text-muted-foreground">{collection.description}</p>
            </div>
          </header>

          <PixelSeparator />

          {collection.articles.length > 0 ? (
            <section aria-label="合集文章" className="mt-12">
              <ArticleCardBrowser
                articles={collection.articles.map((article) => ({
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
                showDefaultSequence
              />
            </section>
          ) : (
            <p className="mt-12 text-center text-muted-foreground">此合集尚无公开文章。</p>
          )}
        </div>
      </section>
    </div>
  );
}
