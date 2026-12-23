import { articleCatalog } from "./generated-catalog";
import { articleCollectionCatalog } from "./generated-collections";
import type { Article } from "./article";
import type { ArticleCollection } from "./collection";
import {
  isContentAccessible,
  isContentVisible,
} from "@/lib/content-status";

export { defineArticle, defineArticleCatalog } from "./article";
export { defineArticleCollection, defineArticleCollectionCatalog } from "./collection";
export type {
  Article,
  ArticleFields,
  ArticleManifest,
  ArticleManifestInput,
} from "./article";
export type { ArticleCollection, ArticleCollectionManifest } from "./collection";

export interface ResolvedArticleCollection extends ArticleCollection {
  readonly articles: readonly Article[];
}

export interface ArticleCollectionMembership {
  readonly collection: ResolvedArticleCollection;
  readonly position: number;
  readonly nextArticle?: Article;
}

const accessibleArticles: Article[] = [...articleCatalog]
  .filter((article) => isContentAccessible(article.status))
  .sort((left, right) => {
    const dateDifference = right.date.localeCompare(left.date);
    return dateDifference || right.sequence - left.sequence;
  });

export const articlesList = accessibleArticles.filter((article) =>
  isContentVisible(article.status),
);

export const articles = accessibleArticles.reduce<Record<string, Article>>(
  (articlesBySlug, article) => {
    articlesBySlug[article.slug] = article;
    return articlesBySlug;
  },
  {},
);

const allArticlesBySlug = new Map<string, Article>(
  articleCatalog.map((article): [string, Article] => [article.slug, article]),
);
const resolvedCollections: ResolvedArticleCollection[] = articleCollectionCatalog.map(
  (collection) => {
    const collectionArticles = collection.articleSlugs.map((slug) => {
      const article = allArticlesBySlug.get(slug);
      if (!article) {
        throw new Error(`文章合集 ${collection.slug} 引用了不存在的文章 slug："${slug}"。`);
      }
      return article;
    });

    return {
      ...collection,
      articles: collectionArticles.filter((article) => isContentVisible(article.status)),
    };
  },
);

export const collectionsList = resolvedCollections
  .filter((collection) => isContentVisible(collection.status) && collection.articles.length > 0)
  .sort((left, right) =>
    (left.order ?? Number.MAX_SAFE_INTEGER) - (right.order ?? Number.MAX_SAFE_INTEGER) ||
    left.title.localeCompare(right.title),
  );

export const collections = resolvedCollections.reduce<Record<string, ResolvedArticleCollection>>(
  (collectionsBySlug, collection) => {
    if (isContentAccessible(collection.status)) {
      collectionsBySlug[collection.slug] = collection;
    }
    return collectionsBySlug;
  },
  {},
);

export const articleCollectionMemberships = collectionsList.reduce<
  Record<string, ArticleCollectionMembership[]>
>((membershipsByArticle, collection) => {
  collection.articles.forEach((article, index) => {
    (membershipsByArticle[article.slug] ??= []).push({
      collection,
      position: index + 1,
      nextArticle: collection.articles[index + 1],
    });
  });
  return membershipsByArticle;
}, {});
