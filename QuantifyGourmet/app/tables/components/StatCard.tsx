"use client";

import React, { memo } from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { usePerformance } from "@/app/contexts/PerformanceContext";

interface StatCardProps {
  icon: React.ElementType;
  label: string;
  value: number;
  color: string;
  delay?: number;
}

export const StatCard = memo(function StatCard({ 
  icon: Icon, 
  label, 
  value, 
  color,
  delay = 0 
}: StatCardProps) {
  const { isPerformanceMode } = usePerformance();

  // En modo performance: renderizar div estático
  if (isPerformanceMode) {
    return (
      <div
        className={cn(
          "relative overflow-hidden rounded-xl p-3 border",
          color,
          "transition-none"
        )}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-white/80 flex items-center justify-center shadow-sm">
              <Icon className="w-4 h-4" />
            </div>
            <span className="text-xs font-medium opacity-80">{label}</span>
          </div>
          <span className="text-xl font-bold font-display">{value}</span>
        </div>
      </div>
    );
  }

  // Modo normal: usar animaciones
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.4 }}
      className={cn(
        "relative overflow-hidden rounded-xl p-3 border",
        color
      )}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-white/80 flex items-center justify-center shadow-sm">
            <Icon className="w-4 h-4" />
          </div>
          <span className="text-xs font-medium opacity-80">{label}</span>
        </div>
        <span className="text-xl font-bold font-display">{value}</span>
      </div>
    </motion.div>
  );
});
