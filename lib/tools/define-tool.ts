import type { StaticImageData } from "next/image";
import { ContentStatus, isContentStatus } from "@/lib/content-status";

export type ToolImageSource = string | StaticImageData;
export type ToolVideoSource = string;

type ToolBackgroundInput =
  | {
      readonly backgroundImageUrl?: ToolImageSource;
      readonly backgroundVideoUrl?: never;
      readonly backgroundVideoSafariUrl?: never;
      readonly backgroundVideoLoopStartSeconds?: never;
      readonly backgroundVideoLoopEndSeconds?: never;
    }
  | {
      readonly backgroundImageUrl?: ToolImageSource;
      readonly backgroundVideoUrl: ToolVideoSource;
      readonly backgroundVideoSafariUrl?: ToolVideoSource;
      readonly backgroundVideoLoopStartSeconds: number;
      readonly backgroundVideoLoopEndSeconds: number;
    };

export interface ToolManifest {
  readonly slug: string;
  readonly title: string;
  readonly description: string;
  readonly order: number;
  readonly status: ContentStatus;
  /** 工具卡片与详情页使用的图标，可传公共路径或同目录静态图片。 */
  readonly iconUrl?: ToolImageSource;
  /** 首页工具卡片的静态背景；也可作为视频加载失败时的底图。 */
  readonly backgroundImageUrl?: ToolImageSource;
  /** 首页工具卡片的无声视频背景。 */
  readonly backgroundVideoUrl?: ToolVideoSource;
  /** Safari 使用的可选备用视频，主要用于 HEVC with Alpha。 */
  readonly backgroundVideoSafariUrl?: ToolVideoSource;
  /** 视频入场段的结束时间，同时也是待机循环段的起点，单位为秒。 */
  readonly backgroundVideoLoopStartSeconds?: number;
  /** 视频待机循环段的结束时间，同时也是退场段的起点，单位为秒。 */
  readonly backgroundVideoLoopEndSeconds?: number;
}

export type ToolManifestInput = Omit<
  ToolManifest,
  | "slug"
  | "title"
  | "order"
  | "backgroundImageUrl"
  | "backgroundVideoUrl"
  | "backgroundVideoSafariUrl"
  | "backgroundVideoLoopStartSeconds"
  | "backgroundVideoLoopEndSeconds"
> &
  ToolBackgroundInput & {
    readonly slug?: string;
    readonly title?: string;
    readonly order?: never;
  };

type DefinedToolManifest<T extends ToolManifestInput> = T & {
  readonly slug?: string;
  readonly title?: string;
};

/** 保留 manifest 中的字面量类型，同时约束每个工具的配置字段。 */
export function defineTool<const T extends ToolManifestInput>(
  manifest: T,
): DefinedToolManifest<T> {
  return manifest as DefinedToolManifest<T>;
}

/** 对生成后的工具目录执行一次集中校验，避免静默覆盖或顺序不确定。 */
export function defineToolCatalog<const T extends readonly ToolManifest[]>(
  catalog: T,
): T {
  const slugs = new Set<string>();
  const orders = new Set<number>();

  for (const tool of catalog) {
    if (!/^[A-Za-z0-9\u3400-\u4dbf\u4e00-\u9fff]+(?:-[A-Za-z0-9\u3400-\u4dbf\u4e00-\u9fff]+)*$/.test(tool.slug)) {
      throw new Error(`工具 slug 格式无效："${tool.slug}"。`);
    }

    if (slugs.has(tool.slug)) {
      throw new Error(`工具 slug 重复："${tool.slug}"。`);
    }

    if (!Number.isInteger(tool.order) || tool.order < 0) {
      throw new Error(`工具 ${tool.slug} 的 order 必须是非负整数。`);
    }

    if (orders.has(tool.order)) {
      throw new Error(`工具排序值重复：${tool.order}。`);
    }

    if (!tool.title.trim() || !tool.description.trim()) {
      throw new Error(`工具 ${tool.slug} 必须填写标题和简介。`);
    }

    if (!isContentStatus(tool.status)) {
      throw new Error(`工具 ${tool.slug} 的 status 必须是 ContentStatus 枚举值。`);
    }

    const hasBackgroundVideo = tool.backgroundVideoUrl !== undefined;
    const hasVideoTimeline =
      tool.backgroundVideoLoopStartSeconds !== undefined ||
      tool.backgroundVideoLoopEndSeconds !== undefined;

    if (
      !hasBackgroundVideo &&
      (tool.backgroundVideoSafariUrl !== undefined || hasVideoTimeline)
    ) {
      throw new Error(
        `工具 ${tool.slug} 的 Safari 视频和时间标记点不能脱离默认背景视频单独配置。`,
      );
    }

    if (tool.backgroundVideoUrl !== undefined) {
      if (!tool.backgroundVideoUrl.trim()) {
        throw new Error(`工具 ${tool.slug} 的背景视频地址不能为空。`);
      }

      if (
        tool.backgroundVideoSafariUrl !== undefined &&
        !tool.backgroundVideoSafariUrl.trim()
      ) {
        throw new Error(`工具 ${tool.slug} 的 Safari 背景视频地址不能为空。`);
      }

      const loopStart = tool.backgroundVideoLoopStartSeconds;
      const loopEnd = tool.backgroundVideoLoopEndSeconds;

      if (
        loopStart === undefined ||
        loopEnd === undefined ||
        !Number.isFinite(loopStart) ||
        !Number.isFinite(loopEnd) ||
        loopStart <= 0 ||
        loopEnd <= loopStart
      ) {
        throw new Error(
          `工具 ${tool.slug} 的背景视频标记点必须满足 0 < loopStart < loopEnd。`,
        );
      }
    }

    slugs.add(tool.slug);
    orders.add(tool.order);
  }

  return catalog;
}
