"use client";

import React, { memo } from "react";
import { motion, useReducedMotion, HTMLMotionProps, AnimatePresence } from "framer-motion";
import { usePerformance } from "@/app/contexts/PerformanceContext";

// Wrapper para motion.div que respeta modo performance
export const MotionDiv = memo(function MotionDiv({ 
  children, 
  ...props 
}: HTMLMotionProps<"div">) {
  const { isPerformanceMode } = usePerformance();
  const shouldReduceMotion = useReducedMotion() || isPerformanceMode;

  if (shouldReduceMotion) {
    const rest = { ...props } as Record<string, unknown>
    delete rest.initial
    delete rest.animate
    delete rest.exit
    delete rest.transition
    delete rest.variants
    return <div {...(rest as HTMLMotionProps<"div">)}>{children}</div>
  }

  return <motion.div {...props}>{children}</motion.div>;
});

// Wrapper para motion.button
export const MotionButton = memo(function MotionButton({ 
  children, 
  ...props 
}: HTMLMotionProps<"button">) {
  const { isPerformanceMode } = usePerformance();
  const shouldReduceMotion = useReducedMotion() || isPerformanceMode;

  if (shouldReduceMotion) {
    const rest = { ...props } as Record<string, unknown>
    delete rest.whileHover
    delete rest.whileTap
    delete rest.initial
    delete rest.animate
    delete rest.exit
    delete rest.transition
    delete rest.variants
    return <button {...(rest as HTMLMotionProps<"button">)}>{children}</button>
  }

  return <motion.button {...props}>{children}</motion.button>;
});

// Wrapper para motion.span
export const MotionSpan = memo(function MotionSpan({ 
  children, 
  ...props 
}: HTMLMotionProps<"span">) {
  const { isPerformanceMode } = usePerformance();
  const shouldReduceMotion = useReducedMotion() || isPerformanceMode;

  if (shouldReduceMotion) {
    const rest = { ...props } as Record<string, unknown>
    delete rest.initial
    delete rest.animate
    delete rest.exit
    delete rest.transition
    delete rest.variants
    return <span {...(rest as HTMLMotionProps<"span">)}>{children}</span>
  }

  return <motion.span {...props}>{children}</motion.span>;
});

// Wrapper para AnimatePresence que respeta modo performance
export const PerformanceAnimatePresence = memo(function PerformanceAnimatePresence({
  children,
  ...props
}: React.ComponentProps<typeof AnimatePresence>) {
  const { isPerformanceMode } = usePerformance();
  const shouldReduceMotion = useReducedMotion() || isPerformanceMode;

  if (shouldReduceMotion) {
    // En modo performance, los hijos se renderizan sin animación
    return <>{children}</>;
  }

  return <AnimatePresence {...props}>{children}</AnimatePresence>;
});

// Hook para saber si deberíamos animar
export function useShouldAnimate(): boolean {
  const { isPerformanceMode } = usePerformance();
  const shouldReduceMotion = useReducedMotion();
  return !isPerformanceMode && !shouldReduceMotion;
}
