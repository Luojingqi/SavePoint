import type { SVGProps } from "react";

/** QQ 的企鹅轮廓图标。 */
export function QqIcon(props: SVGProps<SVGSVGElement>) {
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
      <path d="M8.2 9.1C8.2 4.9 9.7 2.5 12 2.5s3.8 2.4 3.8 6.6" />
      <path d="M7.8 9.2c-1.5 1.8-2.1 4.5-1.6 7.1l1.4-.6c.4 3.5 2.1 5.8 4.4 5.8s4-2.3 4.4-5.8l1.4.6c.5-2.6-.1-5.3-1.6-7.1" />
      <circle cx="10.3" cy="7.5" r="0.65" fill="currentColor" stroke="none" />
      <circle cx="13.7" cy="7.5" r="0.65" fill="currentColor" stroke="none" />
      <path d="m10.7 10.1 1.3.8 1.3-.8" />
      <path d="M8.1 20.1 5.8 21.5M15.9 20.1l2.3 1.4" />
    </svg>
  );
}
