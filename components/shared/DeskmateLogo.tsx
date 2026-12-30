"use client";

import { motion } from "motion/react";
import { MOTION } from "@/config/motion";
import { cn } from "@/lib/utils";

interface DeskmateLogoProps {
  variant?: "dark" | "light";
  showWordmark?: boolean;
  size?: "sm" | "md" | "lg";
  animated?: boolean;
  className?: string;
}

const SIZES = {
  sm: { icon: 28, text: "text-xl" },
  md: { icon: 34, text: "text-2xl" },
  lg: { icon: 44, text: "text-3xl" },
} as const;

export function DeskmateLogo({
  variant = "dark",
  showWordmark = true,
  size = "md",
  animated = false,
  className,
}: DeskmateLogoProps) {
  const { icon, text } = SIZES[size];
  const isLight = variant === "light";

  const ringStroke = "#C8744A";
  const bgFill = isLight ? "rgba(250, 246, 238, 0.06)" : "#17153B";
  const dStroke = "#FAF6EE";
  const wordmarkInk = isLight ? "text-ivory" : "text-ink";
  const wordmarkCopper = isLight ? "text-light-copper" : "text-copper";

  return (
    <span className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <svg
        width={icon}
        height={icon}
        viewBox="0 0 80 80"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <circle cx="40" cy="40" r="39" fill={bgFill} />
        <motion.circle
          cx="40"
          cy="40"
          r="33"
          fill="none"
          stroke={ringStroke}
          strokeWidth="1.9"
          initial={animated ? { pathLength: 0, opacity: 0.4 } : false}
          animate={animated ? { pathLength: 1, opacity: 1 } : undefined}
          transition={{ duration: 0.55, ease: MOTION.ease.inkDraw }}
        />
        <motion.path
          d="M26 22 H38 A18 18 0 0 1 38 58 H26 Z"
          fill="none"
          stroke={dStroke}
          strokeWidth="3.4"
          strokeLinejoin="round"
          initial={animated ? { pathLength: 0, opacity: 0 } : false}
          animate={animated ? { pathLength: 1, opacity: 1 } : undefined}
          transition={{ duration: 0.55, delay: 0.2, ease: MOTION.ease.inkDraw }}
        />
        <motion.line
          x1="32"
          y1="33"
          x2="40"
          y2="33"
          stroke={ringStroke}
          strokeWidth="2.8"
          strokeLinecap="round"
          initial={animated ? { pathLength: 0, x: -4, opacity: 0 } : false}
          animate={animated ? { pathLength: 1, x: 0, opacity: 1 } : undefined}
          transition={{ duration: 0.3, delay: 0.55, ease: MOTION.ease.paper }}
        />
        <motion.line
          x1="32"
          y1="40"
          x2="45"
          y2="40"
          stroke={ringStroke}
          strokeWidth="2.8"
          strokeLinecap="round"
          initial={animated ? { pathLength: 0, x: -4, opacity: 0 } : false}
          animate={animated ? { pathLength: 1, x: 0, opacity: 1 } : undefined}
          transition={{ duration: 0.3, delay: 0.68, ease: MOTION.ease.paper }}
        />
        <motion.line
          x1="32"
          y1="47"
          x2="40"
          y2="47"
          stroke={ringStroke}
          strokeWidth="2.8"
          strokeLinecap="round"
          initial={animated ? { pathLength: 0, x: -4, opacity: 0 } : false}
          animate={animated ? { pathLength: 1, x: 0, opacity: 1 } : undefined}
          transition={{ duration: 0.3, delay: 0.81, ease: MOTION.ease.paper }}
        />
      </svg>

      {showWordmark && (
        <span
          className={cn(
            "font-serif font-semibold tracking-[-0.02em] leading-none",
            text
          )}
        >
          <span className={wordmarkInk}>Desk</span>
          <span className={cn("italic font-normal", wordmarkCopper)}>mate</span>
        </span>
      )}
    </span>
  );
}
