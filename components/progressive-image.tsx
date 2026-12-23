"use client";

import Image, { type ImageProps } from "next/image";
import { useState } from "react";
import { cn } from "@/lib/utils";

type ProgressiveImageProps = ImageProps & {
  containerClassName?: string;
  placeholderClassName?: string;
};

/** Keeps an image-sized placeholder visible until the browser finishes decoding the image. */
export function ProgressiveImage({
  containerClassName,
  placeholderClassName,
  className,
  onLoad,
  onError,
  alt,
  ...props
}: ProgressiveImageProps) {
  const [isLoaded, setIsLoaded] = useState(false);

  return (
    <span className={cn("relative block overflow-hidden", containerClassName)}>
      <span
        aria-hidden="true"
        className={cn(
          "progressive-image-placeholder pointer-events-none absolute inset-0",
          isLoaded && "progressive-image-placeholder-hidden",
          placeholderClassName,
        )}
      />
      <Image
        {...props}
        alt={alt}
        className={cn(
          "progressive-image",
          isLoaded && "progressive-image-loaded",
          className,
        )}
        onLoad={(event) => {
          setIsLoaded(true);
          onLoad?.(event);
        }}
        onError={(event) => {
          setIsLoaded(true);
          onError?.(event);
        }}
      />
    </span>
  );
}
