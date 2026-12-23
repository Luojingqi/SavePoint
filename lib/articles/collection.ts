import { ContentStatus, isContentStatus } from "@/lib/content-status";

export interface ArticleCollectionManifest {
  readonly title: string;
  readonly description: string;
  readonly status: ContentStatus;
  readonly articleSlugs: readonly string[];
  readonly order?: number;
}

export interface ArticleCollection extends ArticleCollectionManifest {
  readonly slug: string;
}

export function defineArticleCollection<const T extends ArticleCollectionManifest>(
  manifest: T,
): T {
  return manifest;
}

export function defineArticleCollectionCatalog(
  catalog: readonly ArticleCollection[],
): readonly ArticleCollection[] {
  const slugs = new Set<string>();

  for (const collection of catalog) {
    if (!/^[A-Za-z0-9\u3400-\u4dbf\u4e00-\u9fff]+(?:-[A-Za-z0-9\u3400-\u4dbf\u4e00-\u9fff]+)*$/.test(collection.slug)) {
      throw new Error(`文章合集 slug 格式无效："${collection.slug}"。`);
    }
    if (slugs.has(collection.slug)) {
      throw new Error(`文章合集 slug 重复："${collection.slug}"。`);
    }
    if (!collection.title.trim() || !collection.description.trim()) {
      throw new Error(`文章合集 ${collection.slug} 必须填写标题和简介。`);
    }
    if (!isContentStatus(collection.status)) {
      throw new Error(`文章合集 ${collection.slug} 的 status 必须是 ContentStatus 枚举值。`);
    }
    if (collection.order !== undefined && (!Number.isSafeInteger(collection.order) || collection.order < 0)) {
      throw new Error(`文章合集 ${collection.slug} 的 order 必须是非负整数。`);
    }
    if (collection.articleSlugs.length === 0) {
      throw new Error(`文章合集 ${collection.slug} 至少需要一篇文章。`);
    }
    const articleSlugs = new Set<string>();
    for (const articleSlug of collection.articleSlugs) {
      if (!articleSlug.trim() || articleSlugs.has(articleSlug)) {
        throw new Error(`文章合集 ${collection.slug} 包含空值或重复的文章 slug。`);
      }
      articleSlugs.add(articleSlug);
    }
    slugs.add(collection.slug);
  }

  return catalog;
}
