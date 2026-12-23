"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { NavMenu } from "@/components/nav-menu";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { siteConfig } from "@/lib/site-config";
import { ProgressiveImage } from "@/components/progressive-image";

export function PixelHeader() {
  const pathname = usePathname();
  const [backgroundState, setBackgroundState] = useState(() => ({
    pathname,
    visible: false,
  }));
  const lastScrollY = useRef(0);

  const isCurrentPathState = backgroundState.pathname === pathname;
  const showBackground = isCurrentPathState && backgroundState.visible;

  useEffect(() => {
    const updateBackground = (visible: boolean) => {
      setBackgroundState((currentState) =>
        currentState.pathname === pathname && currentState.visible === visible
          ? currentState
          : { pathname, visible }
      );
    };

    updateBackground(false);
    lastScrollY.current = Math.max(window.scrollY, 0);

    const handleScroll = () => {
      const currentScrollY = Math.max(window.scrollY, 0);

      if (currentScrollY <= 10) {
        updateBackground(false);
      } else if (currentScrollY < lastScrollY.current) {
        updateBackground(true);
      } else if (currentScrollY > lastScrollY.current) {
        updateBackground(false);
      }

      lastScrollY.current = currentScrollY;
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [pathname]);

  return (
    <header 
      className={cn(
        "fixed top-0 left-0 right-0 z-50",
        isCurrentPathState
          ? "transition-all duration-300 ease-in-out"
          : "transition-none",
        showBackground
          ? "py-2 bg-background/80 border-b border-primary/30 shadow-[0_8px_30px_hsl(var(--shadow-color)/var(--shadow-normal-opacity)),0_1px_18px_hsl(var(--shadow-glow-color)/0.12)] backdrop-blur-xl"
          : "py-4 bg-transparent"
      )}
    >
      <div className="container mx-auto px-4 flex items-center justify-between">
        <motion.div 
          initial={{ x: -50, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ duration: 0.5, type: "spring" }}
          className="flex items-center"
        >
          <motion.div
            whileHover={{ scale: 1.08 }}
            transition={{ type: "spring", stiffness: 300, damping: 15 }}
          >
            <Link href="/" className="flex items-center gap-1">
              <ProgressiveImage
                src="/site-icon.png"
                alt="SavePoint Logo"
                width={40}
                height={40}
                priority
                containerClassName="h-10 w-10 shrink-0"
                className="h-10 w-10 shrink-0 object-contain"
              />
              <h1 className="hidden sm:block text-xl md:text-2xl font-pixel tracking-tight">
                <span className="text-primary font-bold">{siteConfig.social.main_url}</span>
              </h1>
            </Link>
          </motion.div>
        </motion.div>

        <div className="flex items-center space-x-4">
          <NavMenu />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
