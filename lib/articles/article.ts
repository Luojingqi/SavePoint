import type { ComponentType } from "react";
import type { StaticImageData } from "next/image";
import { ContentStatus, isContentStatus } from "@/lib/content-status";

export interface ArticleManifest {
  readonly title: string;
  readonly excerpt: string;
  readonly slug: string;
  readonly imageUrl: string | StaticImageData;
  readonly imageAlt: string;
  /** 仅调整列表卡片的封面缩放，默认按原比例显示。 */
  readonly cardImageScale?: number;
  readonly tags: readonly string[];
  readonly status: ContentStatus;
}

export type ArticleManifestInput = Omit<ArticleManifest, "slug" | "title"> & {
  readonly slug?: string;
  readonly title?: string;
};

type DefinedArticleManifest<T extends ArticleManifestInput> = T & {
  readonly slug?: string;
  readonly title?: string;
};

export interface Article extends ArticleManifest {
  readonly date: string;
  readonly sequence: number;
  readonly Content: ComponentType;
}

export type ArticleFields = ArticleManifestInput;

export function defineArticle<const T extends ArticleManifestInput>(
  manifest: T,
): DefinedArticleManifest<T> {
  return manifest as DefinedArticleManifest<T>;
}

export function defineArticleCatalog(
  catalog: readonly Article[],
): readonly Article[] {
  const slugs = new Set<string>();
  const positions = new Set<string>();

  for (const article of catalog) {
    if (!/^[A-Za-z0-9\u3400-\u4dbf\u4e00-\u9fff]+(?:-[A-Za-z0-9\u3400-\u4dbf\u4e00-\u9fff]+)*$/.test(article.slug)) {
      throw new Error(`文章 slug 格式无效："${article.slug}"。`);
    }

    if (slugs.has(article.slug)) {
      throw new Error(`文章 slug 重复："${article.slug}"。`);
    }
    if (article.slug === "collections") {
      throw new Error('文章 slug "collections" 已保留给合集路由。');
    }

    if (!article.title.trim() || !article.excerpt.trim()) {
      throw new Error(`文章 ${article.slug} 必须填写标题和摘要。`);
    }

    if (!article.imageAlt.trim()) {
      throw new Error(`文章 ${article.slug} 必须填写封面图片说明。`);
    }

    if (!isContentStatus(article.status)) {
      throw new Error(`文章 ${article.slug} 的 status 必须是 ContentStatus 枚举值。`);
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(article.date)) {
      throw new Error(`文章 ${article.slug} 的目录日期格式无效。`);
    }

    if (!Number.isSafeInteger(article.sequence) || article.sequence < 0) {
      throw new Error(`文章 ${article.slug} 的同日序号必须是非负整数。`);
    }

    const position = `${article.date}-${article.sequence}`;

    if (positions.has(position)) {
      throw new Error(`文章目录日期和同日序号重复：${position}。`);
    }

    slugs.add(article.slug);
    positions.add(position);
  }

  return catalog;
}
