"use client";

import { motion } from "motion/react";
import { MOTION } from "@/config/motion";
import { cn } from "@/lib/utils";

interface PenUnderlineProps {
  children: React.ReactNode;
  color?: "copper" | "light-copper";
  delay?: number;
  className?: string;
}

export function PenUnderline({
  children,
  color = "copper",
  delay = 0.25,
  className,
}: PenUnderlineProps) {
  const stroke = color === "light-copper" ? "#E39A74" : "#C8744A";

  return (
    <span className={cn("relative inline-block", className)}>
      {children}
      <svg
        viewBox="0 0 180 12"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-1 left-0 w-full h-[8px] overflow-visible"
      >
        <motion.path
          d="M2 8.5C44 2.5 112 2.5 178 7.5"
          fill="none"
          stroke={stroke}
          strokeWidth="2.2"
          strokeLinecap="round"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 0.9 }}
          transition={{
            duration: MOTION.duration.penStroke,
            delay,
            ease: MOTION.ease.inkDraw,
          }}
        />
      </svg>
    </span>
  );
}
