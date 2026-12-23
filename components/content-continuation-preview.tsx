import type { StaticImageData } from "next/image";
import Link from "next/link";
import { ArrowRightIcon } from "lucide-react";
import { ProgressiveImage } from "@/components/progressive-image";

interface ContentContinuationPreviewProps {
  href: string;
  message: string;
  actionLabel: string;
  previewImageUrls: Array<string | StaticImageData>;
}

export function ContentContinuationPreview({
  href,
  message,
  actionLabel,
  previewImageUrls,
}: ContentContinuationPreviewProps) {
  if (previewImageUrls.length === 0) return null;

  const visiblePreviewImages = previewImageUrls.slice(0, 3);

  return (
    <Link
      href={href}
      aria-label={`${message}，${actionLabel}`}
      className="pixel-card group relative mx-auto mt-8 block h-28 max-w-6xl overflow-hidden focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/30 md:h-32"
    >
      <div
        className="absolute inset-x-0 top-0 grid h-48 gap-2 opacity-45 saturate-75 transition duration-300 group-hover:opacity-70 group-hover:saturate-100"
        style={{ gridTemplateColumns: `repeat(${visiblePreviewImages.length}, minmax(0, 1fr))` }}
        aria-hidden="true"
      >
        {visiblePreviewImages.map((imageUrl, index) => (
          <ProgressiveImage
            key={`${typeof imageUrl === "string" ? imageUrl : imageUrl.src}-${index}`}
            src={imageUrl}
            alt=""
            fill
            sizes="(min-width: 1024px) 384px, 100vw"
            containerClassName="relative"
            className="object-cover group-hover:scale-105"
            style={{ imageRendering: "pixelated" }}
          />
        ))}
      </div>

      <div className="absolute inset-0 bg-gradient-to-b from-background/20 via-background/70 to-background" />
      <div className="pixel-grid absolute inset-0 opacity-60" aria-hidden="true" />

      <div className="relative z-10 flex h-full flex-col items-center justify-center px-4 text-center">
        <span className="text-sm leading-6 text-muted-foreground md:text-base">{message}</span>
        <span className="mt-1 flex items-center gap-1.5 text-base font-bold leading-6 text-primary transition-colors group-hover:text-accent">
          {actionLabel}
          <ArrowRightIcon className="h-4 w-4 transition-transform group-hover:translate-x-1" />
        </span>
      </div>
    </Link>
  );
}
