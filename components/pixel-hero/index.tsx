"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronsDown } from "lucide-react";
import { siteConfig } from "@/lib/site-config";
import { mountStarLake } from "./scene";

const messages = [
  "端有源绪，那得参差。",
  "I Have A Plan！I'm Going...",
  "本末，端绪。",
  "斯是陋室，惟吾德馨。",
  "海内存知己，天涯若比邻。",
  "人生若只如初见，何事秋风悲画扇。",
];

function HeroSubtitle() {
  const [text, setText] = useState(messages[0]);

  useEffect(() => {
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let timer: number;
    let index = 0;
    function cycle() {
      clearTimeout(timer);
      setText(messages[index]);
      if (motion.matches) return;
      timer = window.setTimeout(() => {
        index = (index + 1) % messages.length;
        let count = 0;
        function type() {
          setText(messages[index].slice(0, ++count));
          if (count < messages[index].length) timer = window.setTimeout(type, 95);
          else cycle();
        }
        type();
      }, 4200);
    }
    cycle();
    motion.addEventListener("change", cycle);
    return () => {
      clearTimeout(timer);
      motion.removeEventListener("change", cycle);
    };
  }, []);

  return (
    <p className="mt-5 min-h-8 text-[clamp(14px,3.8vw,21px)] tracking-wide text-[#334f59] dark:text-[#cedfdc]">
      {text}
      <span aria-hidden="true" className="ml-1 inline-block h-[1em] border-l-2 border-[hsl(var(--gold))] align-[-0.12em] motion-safe:animate-pulse" />
    </p>
  );
}

export function PixelHero() {
  const menu = useRef<HTMLDivElement>(null);
  const celestial = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (canvas.current && title.current && celestial.current && menu.current) {
      return mountStarLake(canvas.current, title.current, celestial.current, menu.current);
    }
  }, []);

  return (
    <section className="home-scroll-snap-section relative -mt-24 h-[100svh] min-h-[460px] overflow-hidden bg-background">
      <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 h-full w-full [image-rendering:pixelated]" />
      <div className="pointer-events-none absolute inset-x-0 top-[46%] -translate-y-1/2 px-3 text-center">
        <h1 ref={title} className="inline-block whitespace-nowrap text-[#185249] dark:text-[#aaead4] pb-1 text-[clamp(42px,min(14vw,12svh),112px)] font-black leading-tight tracking-wide">
          {siteConfig.title}
        </h1>
        <HeroSubtitle />
      </div>
      <div
        ref={celestial}
        role="slider"
        tabIndex={0}
        aria-label="山湖时间，按回车选择季节"
        aria-valuemin={0}
        aria-valuemax={719}
        aria-valuenow={0}
        className="absolute -translate-x-1/2 -translate-y-1/2 cursor-grab touch-none select-none rounded-full active:cursor-grabbing focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current"
      />
      <div ref={menu} role="group" aria-label="选择季节" className="pointer-events-none absolute inset-0 z-10" />
      <button type="button" aria-label="向下浏览喵喵工具"
        className="absolute bottom-[3%] left-1/2 grid size-12 -translate-x-1/2 place-items-center text-[#183e49] hover:text-black dark:text-[#beded9] dark:hover:text-white focus-visible:outline focus-visible:outline-2"
        onClick={(event) => {
          const next = event.currentTarget.closest("section")?.parentElement?.querySelectorAll<HTMLElement>(".home-scroll-snap-section")[1];
          if (next) window.scrollBy({ top: next.getBoundingClientRect().top - 96, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
        }}>
        <ChevronsDown className="motion-safe:animate-pulse" size={32} />
      </button>
    </section>
  );
}