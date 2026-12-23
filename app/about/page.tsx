import type { Metadata } from "next";
import { PixelSeparator } from "@/components/pixel-separator";
import { AboutSection } from "@/components/about-section";
import { CardReveal } from "@/components/card-reveal";
import { FlagIcon, Gamepad2Icon, Globe2Icon, SparklesIcon } from "lucide-react";

export const metadata: Metadata = {
  title: "关于我",
  description: "像素背后，是一名在两种开发世界之间持续学习的人。",
};

// 成长路线数据，用于生成下方的阶段卡片。
const journey = [
  {
    icon: <Gamepad2Icon className="h-7 w-7" />,
    title: "从游戏出发",
    text: "在玩法、系统和工具的迭代中积累工程经验，也越来越关注玩家实际感受到的每一次反馈。",
  },
  {
    icon: <Globe2Icon className="h-7 w-7" />,
    title: "走进 Web",
    text: "从语义化 HTML、响应式 CSS 到 React 组件，边学习边搭建这个属于自己的数字空间。",
  },
  {
    icon: <SparklesIcon className="h-7 w-7" />,
    title: "连接两种媒介",
    text: "尝试把游戏的交互语言带进网页，同时用 Web 更轻便地展示原型、知识和创作过程。",
  },
  {
    icon: <FlagIcon className="h-7 w-7" />,
    title: "持续更新",
    text: "不追求一开始就完美。每篇文章、每个小项目，都是这张能力地图上的一个新存档点。",
  },
];

export default function AboutPage() {
  return (
    <div className="pixel-grid min-h-screen">
      <section className="container mx-auto px-4 py-16">
        {/* 页面标题 */}
        <div className="text-center mb-16">
          <h1 className="text-4xl md:text-5xl font-bold mb-4">关于我</h1>
          <p className="text-xl max-w-2xl mx-auto">像素背后，是一名在两种开发世界之间持续学习的人。</p>
        </div>

        <PixelSeparator />
        {/* 复用首页中的个人简介 */}
        <AboutSection />
        <PixelSeparator />

        {/* 按阶段展示个人成长路线 */}
        <div className="mt-16">
          <h2 className="text-3xl font-bold mb-10 text-center">我的路线图</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {journey.map((item, index) => (
              <CardReveal key={item.title} index={index}>
                <article className="pixel-card flex h-full gap-5 p-6">
                  <div className="shrink-0 h-12 w-12 bg-primary text-primary-foreground border-2 border-pixel-outline flex items-center justify-center">
                    {item.icon}
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">STAGE {String(index + 1).padStart(2, "0")}</p>
                    <h3 className="text-xl font-bold mb-3">{item.title}</h3>
                    <p className="text-lg text-muted-foreground">{item.text}</p>
                  </div>
                </article>
              </CardReveal>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
