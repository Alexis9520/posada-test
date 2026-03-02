"use client";

import React, { memo } from "react";
import { motion } from "framer-motion";
import { FloorPlanObject } from "@/app/tables/types/floorplan";
import { cn } from "@/lib/utils";
import { usePerformance } from "@/app/contexts/PerformanceContext";

interface ChairItemProps {
  chair: FloorPlanObject;
  isSelected: boolean;
  isEditMode: boolean;
  onMouseDown: (e: React.MouseEvent) => void;
  onClick: (e: React.MouseEvent) => void;
}

function ChairItemComponent({
  chair,
  isSelected,
  isEditMode,
  onMouseDown,
  onClick,
}: ChairItemProps) {
  const { isPerformanceMode } = usePerformance();
  const rotation = chair.rotation || 0;

  const ChairWrapper = isPerformanceMode ? "div" : motion.div;
  
  const animationProps = isPerformanceMode ? {} : {
    initial: { opacity: 0, scale: 0 },
    animate: { opacity: 1, scale: 1 },
    transition: { type: "spring" as const, stiffness: 400, damping: 25 },
  };

  return (
    <ChairWrapper
      data-floor-object="true"
      className={cn(
        "absolute will-change-transform",
        isEditMode ? "cursor-move" : "pointer-events-none",
        isPerformanceMode && "transition-none"
      )}
      style={{
        left: chair.position.x,
        top: chair.position.y,
        width: chair.size.width,
        height: chair.size.height,
        transform: `rotate(${rotation}deg)`,
        transformOrigin: "center center",
      }}
      onMouseDown={onMouseDown}
      onClick={onClick}
      {...animationProps}
    >
      <div
        className={cn(
          "w-full h-full relative",
          isPerformanceMode ? "transition-none" : "transition-all duration-200",
          isSelected ? "drop-shadow-xl" : "drop-shadow-md"
        )}
      >
        {/* Seat - Base de la silla */}
        <div 
          className="absolute inset-0 rounded-xl"
          style={{
            background: "linear-gradient(145deg, rgba(166, 95, 51, 0.9) 0%, rgba(166, 95, 51, 0.7) 50%, rgba(166, 95, 51, 0.5) 100%)",
            boxShadow: isPerformanceMode 
              ? "0 1px 3px rgba(0, 0, 0, 0.2)"
              : `
                inset 0 1px 2px rgba(255,255,255,0.3),
                0 3px 6px rgba(0, 0, 0, 0.2),
                0 1px 2px rgba(0, 0, 0, 0.1)
              `,
          }}
        />
        
        {/* Backrest - Respaldo */}
        <div 
          className="absolute left-1/2 -translate-x-1/2 w-[65%] h-[38%] rounded-t-lg"
          style={{
            top: "4%",
            background: "linear-gradient(180deg, rgba(139, 69, 19, 0.6) 0%, rgba(139, 69, 19, 0.4) 100%)",
            boxShadow: isPerformanceMode ? "none" : "0 1px 3px rgba(0, 0, 0, 0.15)",
          }}
        />

        {/* Cushion - Cojín */}
        <div 
          className="absolute left-1/2 -translate-x-1/2 w-[75%] h-[50%] rounded-lg"
          style={{
            bottom: "12%",
            background: "linear-gradient(145deg, rgba(166, 95, 51, 0.8) 0%, rgba(139, 69, 19, 0.5) 100%)",
            boxShadow: isPerformanceMode ? "none" : "inset 0 1px 2px rgba(255,255,255,0.2)",
          }}
        />

        {/* Legs - Patas */}
        <div 
          className="absolute bottom-0.5 left-1 w-1.5 h-2 rounded-full"
          style={{ 
            background: "linear-gradient(180deg, #8B4513 0%, #654321 100%)"
          }}
        />
        <div 
          className="absolute bottom-0.5 right-1 w-1.5 h-2 rounded-full"
          style={{ 
            background: "linear-gradient(180deg, #8B4513 0%, #654321 100%)"
          }}
        />

        {/* Shine - Brillo (eliminado en modo performance) */}
        {!isPerformanceMode && (
          <div 
            className="absolute inset-0 rounded-xl opacity-30 pointer-events-none z-0"
            style={{
              background: "linear-gradient(135deg, rgba(255,255,255,0.5) 0%, transparent 50%)",
            }}
          />
        )}
      </div>

      {/* Selection indicator */}
      {isSelected && (
        isPerformanceMode ? (
          <div className="absolute -inset-1.5 border-2 border-primary rounded-2xl pointer-events-none" />
        ) : (
          <motion.div 
            className="absolute -inset-1.5 border-2 border-primary rounded-2xl pointer-events-none"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: "spring", stiffness: 500, damping: 30 }}
          />
        )
      )}
    </ChairWrapper>
  );
}

// Exportar memoizado
export const ChairItem = memo(ChairItemComponent);
ChairItem.displayName = "ChairItem";
