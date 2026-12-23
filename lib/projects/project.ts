import type { ComponentType } from "react";
import type { StaticImageData } from "next/image";
import { ContentStatus, isContentStatus } from "@/lib/content-status";

export interface ProjectLink {
  readonly label: string;
  readonly url: string;
  readonly icon?: ComponentType<{ className?: string }>;
}

export interface ProjectManifest {
  readonly title: string;
  readonly description: string;
  readonly slug: string;
  readonly imageUrl: string | StaticImageData;
  readonly imageAlt: string;
  readonly tags: readonly string[];
  readonly links: readonly ProjectLink[];
  readonly status: ContentStatus;
}

export type ProjectManifestInput = Omit<ProjectManifest, "slug" | "title"> & {
  readonly slug?: string;
  readonly title?: string;
};

type DefinedProjectManifest<T extends ProjectManifestInput> = T & {
  readonly slug?: string;
  readonly title?: string;
};

export interface Project extends ProjectManifest {
  readonly order: number;
  readonly Content: ComponentType;
}

export type ProjectFields = ProjectManifestInput;

export function defineProject<const T extends ProjectManifestInput>(
  manifest: T,
): DefinedProjectManifest<T> {
  return manifest as DefinedProjectManifest<T>;
}

export function defineProjectCatalog(
  catalog: readonly Project[],
): readonly Project[] {
  const slugs = new Set<string>();
  const orders = new Set<number>();

  for (const project of catalog) {
    const slugPattern =
      /^[A-Za-z0-9\u3400-\u4dbf\u4e00-\u9fff]+(?:-[A-Za-z0-9\u3400-\u4dbf\u4e00-\u9fff]+)*$/;

    if (!slugPattern.test(project.slug)) {
      throw new Error(`项目 slug 格式无效："${project.slug}"。`);
    }

    if (slugs.has(project.slug)) {
      throw new Error(`项目 slug 重复："${project.slug}"。`);
    }

    if (!Number.isSafeInteger(project.order) || project.order < 0) {
      throw new Error(`项目 ${project.slug} 的排序编号必须是非负整数。`);
    }

    if (orders.has(project.order)) {
      throw new Error(`项目排序编号重复：${project.order}。`);
    }

    if (!project.title.trim() || !project.description.trim()) {
      throw new Error(`项目 ${project.slug} 必须填写标题和简介。`);
    }

    if (!project.imageAlt.trim()) {
      throw new Error(`项目 ${project.slug} 必须填写封面图片说明。`);
    }

    if (!isContentStatus(project.status)) {
      throw new Error(`项目 ${project.slug} 的 status 必须是 ContentStatus 枚举值。`);
    }

    for (const link of project.links) {
      const protocol = link.url
        .match(/^([a-z][a-z\d+.-]*):/i)?.[1]
        ?.toLowerCase();

      if (!link.label.trim() || !link.url.trim()) {
        throw new Error(`项目 ${project.slug} 包含空的链接标题或地址。`);
      }

      if (
        protocol !== undefined &&
        !["http", "https", "mailto", "tel"].includes(protocol)
      ) {
        throw new Error(`项目 ${project.slug} 使用了不安全的链接协议：${protocol}`);
      }
    }

    slugs.add(project.slug);
    orders.add(project.order);
  }

  return catalog;
}
