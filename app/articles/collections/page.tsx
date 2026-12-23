import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeftIcon } from "lucide-react";
import { ArticleCollectionDirectory } from "@/components/article-collection-directory";
import { CardReveal } from "@/components/card-reveal";
import { PixelSeparator } from "@/components/pixel-separator";
import { Button } from "@/components/ui/button";
import { collectionsList } from "@/lib/articles";

export const metadata: Metadata = {
  title: "文章合集",
  description: "按主题与阅读顺序整理的文章合集。",
};

export default function ArticleCollectionsPage() {
  return (
    <div className="content-page-grid pixel-grid">
      <section className="container mx-auto px-4 py-16">
        <div className="mx-auto max-w-6xl">
          <Button asChild variant="outline" className="pixel-button mb-10">
            <Link href="/articles" className="flex items-center">
              <ArrowLeftIcon className="mr-2 h-5 w-5" />返回文章存档
            </Link>
          </Button>

          <header className="mb-12 max-w-3xl">
            <h1 className="text-4xl font-bold md:text-5xl">文章合集</h1>
          </header>

          <PixelSeparator />

          {collectionsList.length > 0 ? (
            <div className="mt-12 space-y-6">
              <h2 className="sr-only">全部合集目录</h2>
              {collectionsList.map((collection, index) => (
                <CardReveal key={collection.slug} index={index}>
                  <ArticleCollectionDirectory collection={collection} />
                </CardReveal>
              ))}
            </div>
          ) : (
            <p className="mt-12 text-center text-muted-foreground">暂无公开合集。</p>
          )}
        </div>
      </section>
    </div>
  );
}
