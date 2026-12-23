import "./globals.css";
import type { Metadata } from "next";
import { Providers } from "./providers";
import { PixelHeader } from "@/components/pixel-header";
import { PixelFooter } from "@/components/pixel-footer";
import { ScrollToTopButton } from "@/components/scroll-to-top-button";
import { CustomCursorLoader } from "@/components/custom-cursor-loader";
import { siteConfig } from "@/lib/site-config";

// 全站共用的基础 SEO 信息。
export const metadata: Metadata = {
  title: {
    default: siteConfig.title,
    template: `%s - ${siteConfig.title}`,
  },
  description: "记录游戏、网页开发与创作过程，分享有趣、实用工具。",
  icons: {
    icon: [{ url: "/site-icon.png", type: "image/png" }],
    shortcut: "/site-icon.png",
    apple: "/site-icon.png",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <body>
        <Providers>
          {/* 所有页面共用的光标、页头与页脚 */}
          <CustomCursorLoader />
          <PixelHeader />
          <main className="overflow-visible pt-24">{children}</main>
          <PixelFooter />
          <ScrollToTopButton />
        </Providers>
      </body>
    </html>
  );
}
