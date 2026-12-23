import type { SVGProps } from "react";

/** Discord 的游戏手柄轮廓图标。 */
export function DiscordIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d="M7.2 6.2A13.3 13.3 0 0 1 12 5.3a13.3 13.3 0 0 1 4.8.9c1.5 2.2 2.3 4.8 2.2 7.5a10.2 10.2 0 0 1-3.2 2.1l-1-1.4" />
      <path d="M16.8 6.2A4.3 4.3 0 0 1 18 4.8M7.2 6.2A4.3 4.3 0 0 0 6 4.8" />
      <path d="M9.2 14.4 8.2 15.8A10.2 10.2 0 0 1 5 13.7c-.1-2.7.7-5.3 2.2-7.5" />
      <path d="M8.7 13.8c2.1 1.1 4.5 1.1 6.6 0" />
      <circle cx="9.5" cy="11.2" r="1" fill="currentColor" stroke="none" />
      <circle cx="14.5" cy="11.2" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}
