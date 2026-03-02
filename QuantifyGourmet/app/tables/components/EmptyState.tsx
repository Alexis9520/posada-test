"use client";

import React, { memo, useCallback } from "react";
import { motion } from "framer-motion";
import { LayoutTemplate, PlusCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePerformance } from "@/app/contexts/PerformanceContext";

interface EmptyStateProps {
  selectedSedeName: string;
  isAdmin: boolean;
  onAddTables: () => void;
}

export const EmptyState = memo(function EmptyState({ 
  selectedSedeName, 
  isAdmin, 
  onAddTables 
}: EmptyStateProps) {
  const { isPerformanceMode } = usePerformance();

  const handleClick = useCallback(() => {
    onAddTables();
  }, [onAddTables]);

  const content = (
    <>
      <div className="w-24 h-24 rounded-3xl bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center mx-auto mb-6 shadow-xl shadow-primary/10">
        <LayoutTemplate className="w-12 h-12 text-primary" />
      </div>
      <h3 className="text-xl font-bold text-foreground mb-2 font-display">
        No hay mesas en {selectedSedeName}
      </h3>
      <p className="text-sm text-muted-foreground mb-6 max-w-xs mx-auto">
        Esta sede aún no tiene mesas configuradas.
      </p>
      {isAdmin && (
        <Button
          onClick={handleClick}
          className="bg-primary hover:bg-primary/90 text-primary-foreground gap-2 h-11 px-6"
        >
          <PlusCircle className="w-4 h-4" />
          Agregar Mesas
        </Button>
      )}
    </>
  );

  // En modo performance: div estático
  if (isPerformanceMode) {
    return (
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <div className="text-center p-8">
          {content}
        </div>
      </div>
    );
  }

  // Modo normal: con animación
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center">
      <motion.div 
        className="text-center p-8"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
      >
        {content}
      </motion.div>
    </div>
  );
});
