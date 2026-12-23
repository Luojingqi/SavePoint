import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PixelSeparator } from "@/components/pixel-separator";
import { ArrowLeftIcon, ArrowRightIcon, BookOpenIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ContentBody } from "@/components/content-body";
import { ContentMarkerNavigation } from "@/components/content-marker-navigation";
import { ProgressiveImage } from "@/components/progressive-image";
import { articleCollectionMemberships, articles } from "@/lib/articles";

// 构建时为每篇文章生成对应的静态路由。
export function generateStaticParams() {
  const slugs = Object.keys(articles);

  // Next.js 14 treats an empty result as if generateStaticParams were missing
  // when output: "export" is enabled. The placeholder renders through notFound().
  return (slugs.length > 0 ? slugs : ["__empty__"]).map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const article = articles[slug];

  return {
    title: article?.title ?? "文章不存在",
    description: article?.excerpt,
  };
}

export default async function ArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  // 根据地址中的 slug 查找文章数据。
  const article = articles[slug];

  if (!article) {
    notFound();
  }

  const memberships = articleCollectionMemberships[slug] ?? [];

  return (
    <div className="content-page-grid pixel-grid relative isolate overflow-visible">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[38rem] overflow-hidden [mask-image:linear-gradient(to_bottom,black_0%,black_58%,transparent_100%)] [-webkit-mask-image:linear-gradient(to_bottom,black_0%,black_58%,transparent_100%)] md:h-[44rem]"
      >
        <ProgressiveImage
          src={article.imageUrl}
          alt=""
          fill
          className="scale-105 object-cover object-center blur-[8px]"
          containerClassName="absolute -inset-4"
          sizes="100vw"
          priority
        />
        <div className="absolute inset-0 bg-background/20" />
        <div className="absolute inset-0 bg-gradient-to-b from-background/10 via-background/35 to-background/70" />
      </div>

      <article className="container relative z-10 mx-auto px-4 py-16">
        <div className="max-w-4xl mx-auto">
          {/* 返回列表 */}
          <Button asChild variant="outline" className="pixel-button mb-8">
            <Link href="/articles" className="flex items-center"><ArrowLeftIcon className="mr-2 h-5 w-5" />返回文章列表</Link>
          </Button>

          {/* 文章标题与阅读信息 */}
          <h1 className="text-3xl md:text-4xl font-bold mb-6">{article.title}</h1>
          <div className={`flex items-center gap-3 text-muted-foreground ${memberships.length > 0 ? "mb-4" : "mb-8"}`}>
            <time dateTime={article.date}>{article.date}</time>
          </div>

          {memberships.length > 0 && (
            <nav aria-label="文章所属合集" className="mb-8 flex flex-wrap items-center gap-2 text-sm">
              <span className="flex items-center gap-1 text-muted-foreground">
                <BookOpenIcon size={16} aria-hidden="true" />收录于
              </span>
              {memberships.map(({ collection }) => (
                <Link
                  key={collection.slug}
                  href={`/articles/collections/${collection.slug}`}
                  className="border border-border bg-card/80 px-2.5 py-1 font-medium transition-colors hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  {collection.title}
                </Link>
              ))}
            </nav>
          )}

          <PixelSeparator />
          {/* TSX 正文组件 */}
          <div className="mt-8">
            <ContentMarkerNavigation>
              <ContentBody>
                <article.Content />
              </ContentBody>
            </ContentMarkerNavigation>
          </div>

          {memberships.length > 0 && (
            <section aria-labelledby="collection-continuations-heading" className="mt-14 border-t border-border pt-8">
              <h2 id="collection-continuations-heading" className="mb-5 text-xl font-bold">
                在合集中继续阅读
              </h2>
              <div className="grid gap-4 md:grid-cols-2">
                {memberships.map(({ collection, position, nextArticle }) => (
                  <div key={collection.slug} className="pixel-card flex flex-col gap-3 p-5">
                    <Link
                      href={`/articles/collections/${collection.slug}`}
                      className="text-sm font-bold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                    >
                      {collection.title}
                    </Link>
                    <p className="text-sm text-muted-foreground">
                      第 {position} / {collection.articles.length} 篇
                    </p>
                    {nextArticle ? (
                      <Link
                        href={`/articles/${nextArticle.slug}`}
                        className="mt-auto flex items-start gap-2 font-semibold leading-6 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                      >
                        <span>下一篇：{nextArticle.title}</span>
                        <ArrowRightIcon className="mt-1 h-4 w-4 shrink-0" aria-hidden="true" />
                      </Link>
                    ) : (
                      <p className="mt-auto text-sm text-muted-foreground">已读到此合集目前最后一篇。</p>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      </article>
    </div>
  );
}
