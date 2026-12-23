import { PixelSeparator } from "@/components/pixel-separator";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

function LoadingRegion({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="页面内容加载中"
      className={className}
    >
      <span className="sr-only">页面内容加载中……</span>
      <div aria-hidden="true">{children}</div>
    </div>
  );
}

function LoadingBlock({ className }: { className?: string }) {
  return <Skeleton className={cn("pixel-loading-block rounded-none", className)} />;
}

function ArchiveCardSkeleton({ showMeta = false }: { showMeta?: boolean }) {
  return (
    <div className="pixel-card h-full overflow-hidden md:aspect-auto">
      <LoadingBlock className="aspect-[4/3] w-full" />
      <div className="space-y-3 p-4">
        {showMeta && <LoadingBlock className="h-4 w-24" />}
        <LoadingBlock className="h-6 w-4/5" />
        <LoadingBlock className="h-4 w-full" />
        <LoadingBlock className="h-4 w-2/3" />
        <div className="flex gap-2 pt-2">
          <LoadingBlock className="h-6 w-16" />
          <LoadingBlock className="h-6 w-20" />
        </div>
      </div>
    </div>
  );
}

export function HomeRouteLoading() {
  return (
    <LoadingRegion>
      <section className="relative -mt-24 min-h-screen min-h-[100svh] overflow-hidden border-b border-primary/30">
        <LoadingBlock className="absolute inset-0 h-full w-full" />
        <div className="absolute inset-0 bg-gradient-to-r from-background/90 via-background/55 to-transparent" />
        <div className="container relative mx-auto flex min-h-screen min-h-[100svh] items-center px-4">
          <div className="w-full max-w-3xl space-y-5 border-l-2 border-accent/60 pl-6">
            <LoadingBlock className="h-14 w-4/5 max-w-xl md:h-20" />
            <LoadingBlock className="h-6 w-3/5 max-w-md" />
          </div>
        </div>
      </section>
    </LoadingRegion>
  );
}

export function ArchiveRouteLoading({
  kind,
}: {
  kind: "articles" | "projects" | "tools";
}) {
  if (kind === "tools") {
    return <ToolArchiveSkeleton />;
  }
  if (kind === "articles") {
    return <ArticleArchiveSkeleton />;
  }

  return (
    <LoadingRegion className="content-page-grid pixel-grid">
      <section className="container mx-auto px-4 py-16">
        <div className="mb-16 flex flex-col items-center gap-4 text-center">
          <LoadingBlock className="h-4 w-48" />
          <LoadingBlock className="h-12 w-64 max-w-full md:h-14" />
          <LoadingBlock className="h-6 w-full max-w-xl" />
        </div>

        <PixelSeparator />

        <div className="mx-auto mt-12 grid max-w-6xl grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }, (_, index) => (
            <ArchiveCardSkeleton key={index} />
          ))}
        </div>
      </section>
    </LoadingRegion>
  );
}

function ArticleArchiveSkeleton() {
  return (
    <LoadingRegion className="content-page-grid pixel-grid">
      <section className="container mx-auto px-4 py-16">
        <div className="mb-16 flex flex-col items-center gap-4 text-center">
          <LoadingBlock className="h-4 w-44" />
          <LoadingBlock className="h-12 w-64 max-w-full md:h-14" />
          <LoadingBlock className="h-6 w-full max-w-xl" />
        </div>

        <PixelSeparator />

        <div className="mx-auto mt-12 max-w-6xl space-y-6">
          <LoadingBlock className="h-8 w-40" />
          <div className="article-collection-spread">
            <div className="relative space-y-5 py-8 pl-6 pr-20 sm:pl-8 sm:pr-24 lg:pl-10 lg:pr-28">
              <LoadingBlock className="h-12 w-3/5" />
              <LoadingBlock className="h-4 w-full" />
              <LoadingBlock className="h-4 w-3/4" />
              <LoadingBlock className="absolute right-6 top-3 !mt-0 h-4 w-16 sm:right-8 lg:right-10" />
              <LoadingBlock className="absolute bottom-8 right-6 !mt-0 h-5 w-5 sm:right-8 lg:right-10" />
            </div>
            <div className="space-y-4 border-t border-border/70 px-5 py-8 lg:px-7">
              <LoadingBlock className="h-4 w-32" />
              {Array.from({ length: 3 }, (_, index) => (
                <div key={index} className="flex gap-4 border-t border-border/70 pt-4">
                  <LoadingBlock className="h-4 w-8" />
                  <LoadingBlock className="h-5 w-4/5" />
                </div>
              ))}
            </div>
          </div>

          <div className="pt-12">
            <LoadingBlock className="mb-6 h-8 w-40" />
            <div className="mb-8 flex gap-2 border-y border-border/80 bg-card/55 px-4 py-3">
              <LoadingBlock className="h-10 w-16" />
              <LoadingBlock className="h-10 w-24" />
              <LoadingBlock className="h-10 w-24" />
            </div>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 3 }, (_, index) => (
                <ArchiveCardSkeleton key={index} showMeta />
              ))}
            </div>
          </div>
        </div>
      </section>
    </LoadingRegion>
  );
}

export function ArticleCollectionDetailLoading() {
  return (
    <LoadingRegion className="content-page-grid pixel-grid">
      <section className="container mx-auto px-4 py-16">
        <div className="mx-auto max-w-6xl">
          <LoadingBlock className="mb-10 h-12 w-44" />
          <div className="mb-12 space-y-5">
            <div className="flex items-center justify-between gap-4">
              <LoadingBlock className="h-4 w-24" />
              <LoadingBlock className="h-4 w-28" />
            </div>
            <div className="max-w-3xl space-y-5">
              <LoadingBlock className="h-12 w-4/5 md:h-14" />
              <LoadingBlock className="h-5 w-full" />
            </div>
          </div>
          <PixelSeparator />
          <div className="mt-12">
            <div className="mb-8 flex gap-2 border-y border-border/80 bg-card/55 px-4 py-3">
              <LoadingBlock className="h-10 w-16" />
              <LoadingBlock className="h-10 w-24" />
              <LoadingBlock className="h-10 w-24" />
            </div>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 3 }, (_, index) => (
                <div key={index}>
                  <LoadingBlock className="mb-3 h-4 w-20" />
                  <ArchiveCardSkeleton showMeta />
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </LoadingRegion>
  );
}

function ToolArchiveSkeleton() {
  return (
    <LoadingRegion className="content-page-grid pixel-grid">
      <section className="container mx-auto px-4 py-16">
        <div className="mb-16 flex flex-col items-center gap-4 text-center">
          <LoadingBlock className="h-4 w-52" />
          <LoadingBlock className="h-12 w-56 md:h-14" />
          <LoadingBlock className="h-6 w-full max-w-2xl" />
        </div>

        <PixelSeparator />

        <div className="pixel-card mx-auto mt-12 max-w-6xl overflow-hidden">
          <div className="grid grid-cols-1 gap-[2px] bg-border sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }, (_, index) => (
              <div
                key={index}
                className="grid min-h-40 grid-cols-[3.75rem_minmax(0,1fr)] gap-x-4 bg-card/95 p-5"
              >
                <LoadingBlock className="h-14 w-14" />
                <div className="space-y-3 pr-5">
                  <LoadingBlock className="h-5 w-3/4" />
                  <LoadingBlock className="h-4 w-full" />
                  <LoadingBlock className="h-4 w-4/5" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </LoadingRegion>
  );
}

export function DetailRouteLoading({
  kind,
}: {
  kind: "article" | "project" | "tool";
}) {
  const isTool = kind === "tool";

  return (
    <LoadingRegion className="content-page-grid pixel-grid relative isolate overflow-hidden">
      {!isTool && (
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[38rem] overflow-hidden opacity-60 md:h-[44rem]">
          <LoadingBlock className="h-full w-full" />
          <div className="absolute inset-0 bg-gradient-to-b from-background/25 via-background/55 to-background" />
        </div>
      )}

      <article className="container relative mx-auto px-4 py-16">
        <div className={cn("mx-auto", isTool ? "max-w-6xl" : "max-w-4xl")}>
          <LoadingBlock className="mb-8 h-12 w-44" />
          {isTool && <LoadingBlock className="mb-5 h-4 w-36" />}
          <LoadingBlock className="mb-5 h-12 w-4/5 max-w-2xl md:h-14" />

          {kind === "article" && <LoadingBlock className="mb-8 h-5 w-28" />}
          {kind === "project" && (
            <div className="mb-8 flex gap-2">
              <LoadingBlock className="h-7 w-20" />
              <LoadingBlock className="h-7 w-24" />
              <LoadingBlock className="h-7 w-16" />
            </div>
          )}
          {isTool && (
            <div className="mb-8 space-y-3">
              <LoadingBlock className="h-5 w-full max-w-3xl" />
              <LoadingBlock className="h-5 w-2/3 max-w-xl" />
            </div>
          )}

          <PixelSeparator />

          <div className={cn("mt-8", isTool && "pixel-card p-5 md:p-7")}>
            {isTool && <LoadingBlock className="mb-5 h-8 w-60" />}
            <div className="space-y-4">
              <div className="space-y-4">
                <LoadingBlock className="h-6 w-2/5" />
                <LoadingBlock className="h-4 w-full" />
                <LoadingBlock className="h-4 w-11/12" />
                <LoadingBlock className="h-4 w-4/5" />
              </div>
              {isTool && <LoadingBlock className="h-72 w-full" />}
              {!isTool && (
                <>
                  <LoadingBlock className="mt-8 h-8 w-1/3" />
                  <LoadingBlock className="h-4 w-full" />
                  <LoadingBlock className="h-4 w-5/6" />
                  <LoadingBlock className="h-40 w-full" />
                </>
              )}
            </div>
          </div>
        </div>
      </article>
    </LoadingRegion>
  );
}

export function StandardRouteLoading({ variant }: { variant: "about" | "contact" }) {
  return (
    <LoadingRegion className="content-page-grid pixel-grid">
      <section className="container mx-auto px-4 py-16">
        <div className="mb-16 flex flex-col items-center gap-4 text-center">
          <LoadingBlock className="h-12 w-52 md:h-14" />
          <LoadingBlock className="h-6 w-full max-w-xl" />
        </div>

        <PixelSeparator />

        {variant === "about" ? (
          <div className="mx-auto mt-12 grid max-w-6xl items-center gap-12 md:grid-cols-2">
            <LoadingBlock className="h-[400px] w-full" />
            <div className="space-y-5">
              <LoadingBlock className="h-8 w-3/5" />
              <LoadingBlock className="h-5 w-full" />
              <LoadingBlock className="h-5 w-11/12" />
              <LoadingBlock className="h-5 w-4/5" />
              <LoadingBlock className="mt-8 h-8 w-2/5" />
              <LoadingBlock className="h-12 w-full" />
              <LoadingBlock className="h-12 w-full" />
            </div>
          </div>
        ) : (
          <div className="pixel-card mx-auto mt-12 max-w-2xl space-y-6 p-6 md:p-8">
            <LoadingBlock className="h-20 w-full" />
            {Array.from({ length: 4 }, (_, index) => (
              <div key={index} className="space-y-2">
                <LoadingBlock className="h-5 w-28" />
                <LoadingBlock className={cn("w-full", index === 3 ? "h-36" : "h-12")} />
              </div>
            ))}
            <LoadingBlock className="h-14 w-full" />
          </div>
        )}
      </section>
    </LoadingRegion>
  );
}
