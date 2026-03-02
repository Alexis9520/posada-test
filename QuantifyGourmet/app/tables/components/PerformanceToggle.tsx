"use client";

import React, { memo } from "react";
import { Moon, Sun, Zap, ZapOff } from "lucide-react";
import { useTheme } from "@/components/theme-provider";
import { usePerformance } from "@/app/contexts/PerformanceContext";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const PerformanceToggle = memo(function PerformanceToggle() {
  const { theme, setTheme } = useTheme();
  const { isPerformanceMode, togglePerformanceMode } = usePerformance();

  // Versión compacta para espacios reducidos (tablets en portrait)
  return (
    <div className="flex items-center gap-1">
      {/* Botón de Rendimiento - Visible SIEMPRE */}
      <Button
        variant={isPerformanceMode ? "default" : "outline"}
        size="sm"
        onClick={togglePerformanceMode}
        className={cn(
          "h-8 sm:h-9 px-2 gap-1.5",
          isPerformanceMode 
            ? "bg-amber-500 hover:bg-amber-600 text-white border-amber-500" 
            : "border-border text-muted-foreground hover:bg-accent"
        )}
        title={isPerformanceMode ? "Modo rápido activado - Click para desactivar" : "Activar modo rápido (mejor rendimiento)"}
      >
        {isPerformanceMode ? (
          <>
            <Zap className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-current" />
            <span className="text-xs font-medium hidden sm:inline">Rápido</span>
          </>
        ) : (
          <>
            <ZapOff className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span className="text-xs font-medium hidden sm:inline">Lento</span>
          </>
        )}
      </Button>

      {/* Botón de Tema - Icono solo en móvil, con texto en desktop */}
      <Button
        variant="outline"
        size="sm"
        onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
        className="h-8 sm:h-9 px-2"
      >
        {theme === "dark" ? (
          <>
            <Sun className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span className="ml-1.5 text-xs hidden lg:inline">Claro</span>
          </>
        ) : (
          <>
            <Moon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span className="ml-1.5 text-xs hidden lg:inline">Oscuro</span>
          </>
        )}
      </Button>
    </div>
  );
});
