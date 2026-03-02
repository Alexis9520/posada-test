"use client";

import { useDroppable } from "@dnd-kit/core";
import { cn } from "@/lib/utils";
import { usePerformance } from "@/app/contexts/PerformanceContext";

export function DroppableSection({
  id,
  children,
  className,
}: {
  id: string;
  children: React.ReactNode;
  className?: string;
}) {
  const { isPerformanceMode } = usePerformance();
  const { setNodeRef, isOver } = useDroppable({ id });

  return (
    <div
      ref={setNodeRef}
      className={cn(
        isPerformanceMode ? "transition-none" : "transition-all duration-200",
        isOver && "ring-2 ring-primary ring-offset-2 rounded-xl",
        className
      )}
    >
      {children}
    </div>
  );
}
