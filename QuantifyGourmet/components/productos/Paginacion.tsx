"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface PaginacionProps {
  page: number;
  totalPages: number;
  totalElements: number;
  onPageChange: (page: number) => void;
}

export function Paginacion({ page, totalPages, totalElements, onPageChange }: PaginacionProps) {
  if (totalPages <= 1) return null;

  const pages = Array.from({ length: totalPages }, (_, i) => i);
  
  // Show different number of pages based on screen size
  const getVisiblePages = () => {
    // Mobile: show max 3 pages
    const maxVisible = typeof window !== 'undefined' && window.innerWidth < 640 ? 3 : 5;
    
    if (totalPages <= maxVisible) return pages;
    
    let start = Math.max(0, page - Math.floor(maxVisible / 2));
    const end = Math.min(totalPages, start + maxVisible);
    
    if (end - start < maxVisible) {
      start = Math.max(0, end - maxVisible);
    }
    
    return pages.slice(start, end);
  };

  const visiblePages = getVisiblePages();

  return (
    <div className="flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-3">
      {/* Info de paginación */}
      <div className="text-xs text-muted-foreground order-2 sm:order-1 sm:mr-4">
        Página {page + 1} de {totalPages}
        <span className="hidden sm:inline"> • {totalElements} total</span>
      </div>
      
      {/* Controles */}
      <div className="flex items-center gap-1 sm:gap-2 order-1 sm:order-2">
        <Button
          variant="outline"
          size="icon"
          onClick={() => onPageChange(page - 1)}
          disabled={page === 0}
          className="h-8 w-8 sm:h-10 sm:w-10"
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>

        {/* Mobile: solo mostrar página actual y total */}
        <div className="flex items-center gap-1">
          {visiblePages[0] > 0 && (
            <>
              <Button
                variant="outline"
                size="icon"
                onClick={() => onPageChange(0)}
                className="h-8 w-8 sm:h-10 sm:w-10 hidden sm:flex"
              >
                1
              </Button>
              {visiblePages[0] > 1 && (
                <span className="text-muted-foreground px-1 hidden sm:inline">...</span>
              )}
            </>
          )}

          {visiblePages.map((p) => (
            <Button
              key={p}
              variant={p === page ? "default" : "outline"}
              size="icon"
              onClick={() => onPageChange(p)}
              className={cn(
                "h-8 w-8 sm:h-10 sm:w-10 text-xs sm:text-sm",
                p === page && "bg-primary text-primary-foreground"
              )}
            >
              {p + 1}
            </Button>
          ))}

          {visiblePages[visiblePages.length - 1] < totalPages - 1 && (
            <>
              {visiblePages[visiblePages.length - 1] < totalPages - 2 && (
                <span className="text-muted-foreground px-1 hidden sm:inline">...</span>
              )}
              <Button
                variant="outline"
                size="icon"
                onClick={() => onPageChange(totalPages - 1)}
                className="h-8 w-8 sm:h-10 sm:w-10 hidden sm:flex"
              >
                {totalPages}
              </Button>
            </>
          )}
        </div>

        <Button
          variant="outline"
          size="icon"
          onClick={() => onPageChange(page + 1)}
          disabled={page === totalPages - 1}
          className="h-8 w-8 sm:h-10 sm:w-10"
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
