import { siteConfig } from "@/lib/site-config";
"use client";

import { motion } from "framer-motion";
import { BrainCircuitIcon, CodeIcon, PaintbrushIcon, GamepadIcon } from "lucide-react";
import { ProgressiveImage } from "@/components/progressive-image";

const skills = [
  { name: "游戏开发", icon: <GamepadIcon className="h-6 w-6" />, level: 88 },
  { name: "程序设计", icon: <BrainCircuitIcon className="h-6 w-6" />, level: 80 },
  { name: "Web 开发", icon: <CodeIcon className="h-6 w-6" />, level: 36 },
  { name: "视觉与交互", icon: <PaintbrushIcon className="h-6 w-6" />, level: 45 },
];

export function AboutSection() {
  return (
    <section className="container mx-auto px-4 py-16">
      <h2 className="text-3xl md:text-4xl font-bold mb-12 text-center">关于我</h2>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5 }}
          className="relative"
        >
          <div className="relative h-[400px] w-full">
            <div className="absolute inset-4 border-4 border-primary z-0"></div>
            <ProgressiveImage
              src="/images/about.webp"
              alt="像素山谷中的存档水晶"
              fill
              sizes="(min-width: 768px) 50vw, 100vw"
              containerClassName="absolute inset-0 pixel-card"
              className="object-cover"
              style={{ imageRendering: "pixelated" }}
            />
          </div>
        </motion.div>
        
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5 }}
          className="space-y-6"
        >
          <h3 className="text-2xl font-bold">你好，我是 {siteConfig.author}</h3>
          
          <p className="text-lg">
            {siteConfig.bio}
          </p>
          
          <p className="text-lg">
            {siteConfig.note}
          </p>
          
          <div className="space-y-4 mt-8">
            <h4 className="text-xl font-bold">能力地图</h4>
            
            <div className="space-y-4">
              {skills.map((skill) => (
                <div key={skill.name} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center">
                      <div className="mr-2 p-2 bg-primary text-primary-foreground border-2 border-pixel-outline">
                        {skill.icon}
                      </div>
                      <span className="font-medium">{skill.name}</span>
                    </div>
                    <span className="font-bold">{skill.level}%</span>
                  </div>
                  
                  <div className="h-6 w-full bg-muted border-2 border-pixel-outline">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${skill.level}%` }}
                      transition={{ duration: 1, delay: 0.5 }}
                      className="h-full bg-primary"
                    ></motion.div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
