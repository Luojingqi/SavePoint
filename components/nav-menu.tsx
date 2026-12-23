"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { HomeIcon, FileTextIcon, BriefcaseIcon, WrenchIcon } from "lucide-react";
import { cn } from "@/lib/utils";

const navItems = [
  { path: "/", name: "首页", icon: <HomeIcon size={20} /> },
  { path: "/tools", name: "工具", icon: <WrenchIcon size={20} /> },
  { path: "/projects", name: "项目", icon: <BriefcaseIcon size={20} /> },
  { path: "/articles", name: "文章", icon: <FileTextIcon size={20} /> },
];

const variants = {
  hidden: { 
    opacity: 0,
    y: 20
  },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: {
      delay: i * 0.1,
      duration: 0.2,
      type: "spring",
      stiffness: 100
    }
  })
};

export function NavMenu() {
  const pathname = usePathname();

  return (
    <nav aria-label="主导航" className="flex items-center justify-center gap-1 lg:gap-2">
      {navItems.map((item, index) => (
        <motion.div
          key={item.path}
          custom={index}
          initial="hidden"
          animate="visible"
          variants={variants}
          whileTap={{ scale: 0.95 }}
        >
          <Link 
            href={item.path}
            className={cn(
              "pixel-button rounded-none flex flex-col items-center justify-center px-2 py-2 h-12 w-12 sm:h-14 sm:w-20 md:w-24 transition-colors",
              pathname === item.path || (item.path !== "/" && pathname.startsWith(`${item.path}/`))
                ? "nav-button-current bg-primary text-primary-foreground border-pixel-outline"
                : "bg-card text-card-foreground border-pixel-outline hover:bg-secondary"
            )}
          >
            <span className="sm:mb-1">{item.icon}</span>
            <span className="hidden sm:inline text-xs sm:text-sm font-bold">{item.name}</span>
          </Link>
        </motion.div>
      ))}

    </nav>
  );
}
