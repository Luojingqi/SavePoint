"use client";

import { motion, useReducedMotion } from "framer-motion";
import type { ReactNode } from "react";

interface CardRevealProps {
  children: ReactNode;
  index?: number;
  bounce?: boolean;
}

const variants = {
  hidden: {
    opacity: 0,
    y: 20,
  },
  visible: (index: number) => ({
    opacity: 1,
    y: 0,
    transition: {
      delay: (index % 6) * 0.08,
      duration: 0.2,
      type: "spring",
      stiffness: 100,
      opacity: {
        delay: (index % 6) * 0.08,
        duration: 0.2,
        type: "tween",
        ease: "easeOut",
      },
    },
  }),
};

const bounceVariants = {
  hidden: {
    opacity: 0,
    y: 18,
    scale: 0.98,
  },
  visible: (index: number) => ({
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      delay: (index % 6) * 0.07,
      duration: 0.5,
      type: "spring",
      stiffness: 240,
      damping: 15,
      mass: 0.7,
      opacity: {
        delay: (index % 6) * 0.07,
        duration: 0.3,
        type: "tween",
        ease: "easeOut",
      },
    },
  }),
};

export function CardReveal({ children, index = 0, bounce = false }: CardRevealProps) {
  const reduceMotion = useReducedMotion();

  return (
    <motion.div
      className="h-full"
      custom={index}
      initial={reduceMotion ? false : "hidden"}
      whileInView="visible"
      viewport={{ once: true, amount: 0.15 }}
      variants={bounce ? bounceVariants : variants}
    >
      {children}
    </motion.div>
  );
}
