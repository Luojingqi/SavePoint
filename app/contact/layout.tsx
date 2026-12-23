import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "联系我",
  description: "交流游戏开发、Web 学习或项目创意。",
};

export default function ContactLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return children;
}
