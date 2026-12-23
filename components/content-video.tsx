import type { StaticImageData } from "next/image";
import type {
  ComponentPropsWithoutRef,
  CSSProperties,
  ReactNode,
} from "react";
import { PixelWindowIndicator } from "@/components/pixel-window-indicator";
import { cn } from "@/lib/utils";

export interface ContentVideoSource {
  readonly src: string;
  readonly type?: string;
}

interface ContentVideoBaseProps {
  /** 显示在播放器标题栏中，同时作为播放器的无障碍名称。 */
  title: string;
  /** 播放器下方的可选补充说明。 */
  caption?: ReactNode;
  /** CSS aspect-ratio 值，默认 16 / 9。 */
  aspectRatio?: CSSProperties["aspectRatio"];
  className?: string;
}

export interface ContentNativeVideoProps extends ContentVideoBaseProps {
  /** 本地构建资源和网络媒体直链都使用 native。 */
  provider?: "native";
  /** 单一媒体地址；与 sources 二选一。 */
  src?: string;
  /** 多格式或备用媒体地址；与 src 二选一。 */
  sources?: readonly ContentVideoSource[];
  poster?: string | StaticImageData;
  autoPlay?: boolean;
  controls?: boolean;
  loop?: boolean;
  muted?: boolean;
  playsInline?: boolean;
  preload?: ComponentPropsWithoutRef<"video">["preload"];
  crossOrigin?: ComponentPropsWithoutRef<"video">["crossOrigin"];
}

export interface ContentBilibiliVideoProps extends ContentVideoBaseProps {
  provider: "bilibili";
  /** BV/av/ep 编号、Bilibili 视频页地址或官方播放器地址。 */
  src: string;
  /** compact 使用精简移动播放器；standard 使用官方标准外链播放器。 */
  playerStyle?: "compact" | "standard";
  /** 多 P 视频的集数，从 1 开始。未填写时尝试读取链接中的 p。 */
  page?: number;
  /** 开始播放位置，单位为秒。 */
  startTime?: number;
  autoPlay?: boolean;
  muted?: boolean;
}

export interface ContentIframeVideoProps extends ContentVideoBaseProps {
  /** 其他网站提供的 iframe 嵌入地址。 */
  provider: "iframe";
  src: string;
  allow?: string;
  sandbox?: string;
  referrerPolicy?: ComponentPropsWithoutRef<"iframe">["referrerPolicy"];
}

export type ContentVideoProps =
  | ContentNativeVideoProps
  | ContentBilibiliVideoProps
  | ContentIframeVideoProps;

interface ContentVideoFrameProps extends ContentVideoBaseProps {
  providerLabel: string;
  children: ReactNode;
}

interface BilibiliVideoIdentity {
  key: "bvid" | "aid" | "episodeId";
  value: string;
  aid?: string;
  cid?: string;
  seasonId?: string;
  page?: number;
  startTime?: number;
}

const DEFAULT_IFRAME_ALLOW =
  "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";

function resolveAssetUrl(asset?: string | StaticImageData): string | undefined {
  return typeof asset === "string" ? asset : asset?.src;
}

function parsePositiveInteger(value: string | null): number | undefined {
  if (!value) return undefined;

  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : undefined;
}

function parseNonNegativeNumber(value: string | null): number | undefined {
  if (!value) return undefined;

  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined;
}

function parseBilibiliIdentity(input: string): BilibiliVideoIdentity {
  const value = input.trim();
  let parsedUrl: URL | undefined;

  try {
    parsedUrl = new URL(value);
  } catch {
    // 允许直接填写 BV、av 或 ep 编号。
  }

  const searchableValue = parsedUrl
    ? `${parsedUrl.pathname}${parsedUrl.search}`
    : value;
  const query = parsedUrl?.searchParams;
  const bvid =
    query?.get("bvid") ?? searchableValue.match(/BV[0-9A-Za-z]+/i)?.[0];
  const aid =
    query?.get("aid") ?? searchableValue.match(/(?:^|\/)av(\d+)/i)?.[1];
  const cid = query?.get("cid") ?? undefined;
  const episodeId =
    query?.get("episodeId") ??
    searchableValue.match(/(?:^|\/)ep(\d+)/i)?.[1];
  const seasonId =
    query?.get("seasonId") ??
    searchableValue.match(/(?:^|\/)ss(\d+)/i)?.[1];
  const page = parsePositiveInteger(query?.get("p") ?? null);
  const startTime = parseNonNegativeNumber(query?.get("t") ?? null);

  if (bvid) {
    return { key: "bvid", value: bvid, aid, cid, page, startTime };
  }

  if (aid) {
    return { key: "aid", value: aid, cid, page, startTime };
  }

  if (episodeId) {
    return {
      key: "episodeId",
      value: episodeId,
      seasonId,
      page,
      startTime,
    };
  }

  const directAid = value.match(/^(?:av)?(\d+)$/i)?.[1];
  if (directAid) {
    return { key: "aid", value: directAid };
  }

  const directEpisodeId = value.match(/^ep(\d+)$/i)?.[1];
  if (directEpisodeId) {
    return { key: "episodeId", value: directEpisodeId };
  }

  throw new Error(
    `无法从 "${input}" 识别 Bilibili 视频编号，请填写 BV/av/ep 编号或包含编号的完整链接。`,
  );
}

function assertSafeMediaUrl(src: string): string {
  const value = src.trim();

  if (!value) {
    throw new Error("视频地址不能为空。");
  }

  const protocol = value.match(/^([a-z][a-z\d+.-]*):/i)?.[1]?.toLowerCase();

  if (protocol && protocol !== "http" && protocol !== "https") {
    throw new Error(`视频嵌入地址不支持 ${protocol}: 协议。`);
  }

  return value;
}

function buildBilibiliEmbedUrl({
  src,
  playerStyle = "compact",
  page,
  startTime,
  autoPlay = false,
  muted = false,
}: Pick<
  ContentBilibiliVideoProps,
  | "src"
  | "playerStyle"
  | "page"
  | "startTime"
  | "autoPlay"
  | "muted"
>): string {
  const identity = parseBilibiliIdentity(src);
  const resolvedPage = page ?? identity.page;
  const resolvedStartTime = startTime ?? identity.startTime;
  const embedUrl = new URL(
    playerStyle === "compact"
      ? "https://www.bilibili.com/blackboard/html5mobileplayer.html"
      : "https://player.bilibili.com/player.html",
  );

  if (
    resolvedPage !== undefined &&
    (!Number.isSafeInteger(resolvedPage) || resolvedPage < 1)
  ) {
    throw new Error("Bilibili 视频的 page 必须是从 1 开始的整数。");
  }

  if (
    resolvedStartTime !== undefined &&
    (!Number.isFinite(resolvedStartTime) || resolvedStartTime < 0)
  ) {
    throw new Error("Bilibili 视频的 startTime 不能小于 0。");
  }

  embedUrl.searchParams.set(identity.key, identity.value);

  if (identity.key === "bvid" && identity.aid) {
    embedUrl.searchParams.set("aid", identity.aid);
  }

  if (identity.cid) {
    embedUrl.searchParams.set("cid", identity.cid);
  }

  if (identity.seasonId) {
    embedUrl.searchParams.set("seasonId", identity.seasonId);
  }

  embedUrl.searchParams.set("poster", "1");
  embedUrl.searchParams.set("autoplay", autoPlay ? "1" : "0");
  embedUrl.searchParams.set("muted", muted ? "1" : "0");
  embedUrl.searchParams.set("danmaku", "0");

  if (playerStyle === "compact") {
    embedUrl.searchParams.set("hideDanmakuButton", "1");
    embedUrl.searchParams.set("hideCoverInfo", "1");
    embedUrl.searchParams.set("hasMuteButton", "1");
    embedUrl.searchParams.set("fjw", "0");
  }

  if (resolvedPage !== undefined) {
    embedUrl.searchParams.set("p", String(Math.floor(resolvedPage)));
  }

  if (resolvedStartTime !== undefined) {
    embedUrl.searchParams.set("t", String(resolvedStartTime));
  }

  return embedUrl.toString();
}

function ContentVideoFrame({
  title,
  caption,
  aspectRatio = "16 / 9",
  className,
  providerLabel,
  children,
}: ContentVideoFrameProps) {
  return (
    <figure className={cn("content-video pixel-card", className)}>
      <div className="content-video-header">
        <PixelWindowIndicator />
        <span className="content-video-title">{title}</span>
        <span className="content-video-provider">{providerLabel}</span>
      </div>

      <div className="content-video-viewport" style={{ aspectRatio }}>
        {children}
      </div>

      {caption !== undefined && (
        <figcaption className="content-video-caption">{caption}</figcaption>
      )}
    </figure>
  );
}

/**
 * 正文统一视频播放器。支持构建时导入的媒体、网络直链、Bilibili 和通用 iframe。
 */
export function ContentVideo(props: ContentVideoProps) {
  if (props.provider === "bilibili") {
    const embedUrl = buildBilibiliEmbedUrl(props);

    return (
      <ContentVideoFrame {...props} providerLabel="BILIBILI">
        <iframe
          className="content-video-media"
          src={embedUrl}
          title={`${props.title}（Bilibili 播放器）`}
          loading="lazy"
          allow={DEFAULT_IFRAME_ALLOW}
          allowFullScreen
          draggable={false}
          referrerPolicy="strict-origin-when-cross-origin"
        />
      </ContentVideoFrame>
    );
  }

  if (props.provider === "iframe") {
    return (
      <ContentVideoFrame {...props} providerLabel="EMBED">
        <iframe
          className="content-video-media"
          src={assertSafeMediaUrl(props.src)}
          title={`${props.title}（嵌入式播放器）`}
          loading="lazy"
          allow={props.allow ?? DEFAULT_IFRAME_ALLOW}
          allowFullScreen
          draggable={false}
          sandbox={props.sandbox}
          referrerPolicy={
            props.referrerPolicy ?? "strict-origin-when-cross-origin"
          }
        />
      </ContentVideoFrame>
    );
  }

  const { src, sources } = props;

  if ((src && sources?.length) || (!src && !sources?.length)) {
    throw new Error("原生视频必须且只能填写 src 或 sources 其中一项。");
  }

  const fallbackSrc = src ?? sources?.[0]?.src;

  return (
    <ContentVideoFrame {...props} providerLabel="VIDEO">
      <video
        className="content-video-media"
        src={sources?.length ? undefined : assertSafeMediaUrl(src ?? "")}
        poster={resolveAssetUrl(props.poster)}
        aria-label={props.title}
        controls={props.controls ?? true}
        autoPlay={props.autoPlay}
        loop={props.loop}
        muted={props.autoPlay ? true : props.muted}
        playsInline={props.playsInline ?? true}
        preload={props.preload ?? "metadata"}
        crossOrigin={props.crossOrigin}
        draggable={false}
      >
        {sources?.map((source) => (
          <source
            key={`${source.src}-${source.type ?? ""}`}
            src={assertSafeMediaUrl(source.src)}
            type={source.type}
          />
        ))}
        您的浏览器无法播放此视频。
        {fallbackSrc && <a href={fallbackSrc}>打开视频文件</a>}
      </video>
    </ContentVideoFrame>
  );
}
