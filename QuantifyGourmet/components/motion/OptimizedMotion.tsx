"use client";

import React, { memo } from "react";
import { motion, Variants } from "framer-motion";
import { usePerformance } from "@/app/contexts/PerformanceContext";

interface OptimizedMotionProps {
  children: React.ReactNode;
  className?: string;
  variants?: Variants;
  initial?: string | object;
  animate?: string | object;
  whileHover?: string | object;
  transition?: object;
  delay?: number;
}

// Wrapper que usa div normal en modo performance, motion.div en modo normal
export const OptimizedMotionDiv = memo(function OptimizedMotionDiv({
  children,
  className,
  variants,
  initial,
  animate,
  whileHover,
  transition,
  delay,
}: OptimizedMotionProps) {
  const { isPerformanceMode } = usePerformance();

  if (isPerformanceMode) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      className={className}
      variants={variants}
      initial={initial}
      animate={animate}
      whileHover={whileHover}
      transition={{ ...transition, delay }}
    >
      {children}
    </motion.div>
  );
});

// Wrapper específico para grids de dashboard
export const OptimizedGrid = memo(function OptimizedGrid({
  children,
  className,
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  const { isPerformanceMode } = usePerformance();

  if (isPerformanceMode) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.4 }}
    >
      {children}
    </motion.div>
  );
});
