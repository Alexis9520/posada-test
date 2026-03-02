"use client";

import React, { memo, useCallback } from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { usePerformance } from "@/app/contexts/PerformanceContext";

interface TableShapeButtonProps {
  icon: React.ElementType;
  label: string;
  onClick: () => void;
  disabled?: boolean;
  delay?: number;
}

export const TableShapeButton = memo(function TableShapeButton({ 
  icon: Icon, 
  label, 
  onClick, 
  disabled = false,
  delay = 0
}: TableShapeButtonProps) {
  const { isPerformanceMode } = usePerformance();

  const handleClick = useCallback(() => {
    if (!disabled) onClick();
  }, [disabled, onClick]);

  // En modo performance: button estándar
  if (isPerformanceMode) {
    return (
      <button
        onClick={handleClick}
        disabled={disabled}
        className={cn(
          "flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-none",
          disabled 
            ? "bg-muted/50 border-muted cursor-not-allowed opacity-50" 
            : "bg-card border-border hover:border-primary/50 active:scale-95"
        )}
      >
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center">
          <Icon className="w-5 h-5 text-primary" />
        </div>
        <span className="text-xs font-medium text-muted-foreground">{label}</span>
      </button>
    );
  }

  // Modo normal: usar framer-motion
  return (
    <motion.button
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay, duration: 0.3 }}
      whileHover={disabled ? {} : { scale: 1.03, y: -2 }}
      whileTap={disabled ? {} : { scale: 0.97 }}
      onClick={handleClick}
      disabled={disabled}
      className={cn(
        "flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all",
        disabled 
          ? "bg-muted/50 border-muted cursor-not-allowed opacity-50" 
          : "bg-card border-border hover:border-primary/50 hover:shadow-lg hover:shadow-primary/5"
      )}
    >
      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center">
        <Icon className="w-5 h-5 text-primary" />
      </div>
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
    </motion.button>
  );
});
