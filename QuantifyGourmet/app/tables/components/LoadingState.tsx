"use client";

import React, { memo } from "react";
import { motion } from "framer-motion";
import { RefreshCw } from "lucide-react";
import { usePerformance } from "@/app/contexts/PerformanceContext";

interface LoadingStateProps {
  message?: string;
}

export const LoadingState = memo(function LoadingState({ 
  message = "Cargando mesas..." 
}: LoadingStateProps) {
  const { isPerformanceMode } = usePerformance();

  // En modo performance: sin animación del spinner
  if (isPerformanceMode) {
    return (
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <div className="text-center p-8">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center mx-auto mb-4">
            <RefreshCw className="w-8 h-8 text-primary" />
          </div>
          <p className="text-sm text-muted-foreground font-medium">{message}</p>
        </div>
      </div>
    );
  }

  // Modo normal: con animación
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center">
      <motion.div 
        className="text-center p-8"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
      >
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center mx-auto mb-4">
          <RefreshCw className="w-8 h-8 text-primary animate-spin" />
        </div>
        <p className="text-sm text-muted-foreground font-medium">{message}</p>
      </motion.div>
    </div>
  );
});
