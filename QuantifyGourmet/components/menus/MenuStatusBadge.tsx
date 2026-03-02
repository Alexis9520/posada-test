"use client";

import { cn } from "@/lib/utils";
import type { MenuEstado } from "@/lib/types/menus";
import { FileEdit, CheckCircle2, Circle, AlertCircle } from "lucide-react";

interface MenuStatusBadgeProps {
  estado: MenuEstado | string;
  size?: "sm" | "md" | "lg";
  showIcon?: boolean;
  className?: string;
}

const ESTADO_CONFIG: Record<MenuEstado, {
  label: string;
  icon: React.ReactNode;
  variant: {
    solid: string;
    outline: string;
    subtle: string;
  };
}> = {
  BORRADOR: {
    label: "Borrador",
    icon: <FileEdit className="h-3.5 w-3.5" />,
    variant: {
      solid: "bg-amber-500 text-white",
      outline: "bg-transparent border-2 border-amber-500 text-amber-600",
      subtle: "bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-900/30 dark:text-amber-400 dark:border-amber-800",
    },
  },
  ACTIVO: {
    label: "Activo",
    icon: <Circle className="h-3.5 w-3.5 fill-current" />,
    variant: {
      solid: "bg-emerald-500 text-white",
      outline: "bg-transparent border-2 border-emerald-500 text-emerald-600",
      subtle: "bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-400 dark:border-emerald-800",
    },
  },
  FINALIZADO: {
    label: "Finalizado",
    icon: <CheckCircle2 className="h-3.5 w-3.5" />,
    variant: {
      solid: "bg-slate-500 text-white",
      outline: "bg-transparent border-2 border-slate-400 text-slate-600",
      subtle: "bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-900/30 dark:text-slate-400 dark:border-slate-800",
    },
  },
};

function normalizeEstado(estado: string): MenuEstado {
  const normalized = estado.toUpperCase();
  if (normalized === "ACTIVO") return "ACTIVO";
  if (normalized === "FINALIZADO") return "FINALIZADO";
  return "BORRADOR";
}

export function MenuStatusBadge({
  estado,
  size = "md",
  showIcon = true,
  className,
}: MenuStatusBadgeProps) {
  const normalizedEstado = normalizeEstado(estado);
  const config = ESTADO_CONFIG[normalizedEstado];

  const sizeClasses = {
    sm: "text-[10px] px-2 py-0.5 gap-1",
    md: "text-xs px-2.5 py-1 gap-1.5",
    lg: "text-sm px-3 py-1.5 gap-2",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center font-medium rounded-full border",
        sizeClasses[size],
        config.variant.subtle,
        className
      )}
    >
      {showIcon && config.icon}
      {config.label}
    </span>
  );
}

// Variantes predefinidas
export function MenuStatusBadgeSolid(props: Omit<MenuStatusBadgeProps, "variant">) {
  const normalizedEstado = normalizeEstado(props.estado);
  const config = ESTADO_CONFIG[normalizedEstado];
  
  return (
    <span
      className={cn(
        "inline-flex items-center font-semibold rounded-full",
        props.size === "sm" && "text-[10px] px-2 py-0.5 gap-1",
        props.size === "md" && "text-xs px-2.5 py-1 gap-1.5",
        props.size === "lg" && "text-sm px-3 py-1.5 gap-2",
        config.variant.solid,
        props.className
      )}
    >
      {props.showIcon !== false && config.icon}
      {config.label}
    </span>
  );
}

export function MenuStatusBadgeOutline(props: Omit<MenuStatusBadgeProps, "variant">) {
  const normalizedEstado = normalizeEstado(props.estado);
  const config = ESTADO_CONFIG[normalizedEstado];
  
  return (
    <span
      className={cn(
        "inline-flex items-center font-medium rounded-full border-2",
        props.size === "sm" && "text-[10px] px-2 py-0.5 gap-1",
        props.size === "md" && "text-xs px-2.5 py-1 gap-1.5",
        props.size === "lg" && "text-sm px-3 py-1.5 gap-2",
        config.variant.outline,
        props.className
      )}
    >
      {props.showIcon !== false && config.icon}
      {config.label}
    </span>
  );
}

// Alerta para cambios de estado importantes
interface MenuStatusAlertProps {
  estado: MenuEstado | string;
  message: string;
  className?: string;
}

export function MenuStatusAlert({ estado, message, className }: MenuStatusAlertProps) {
  const normalizedEstado = normalizeEstado(estado);
  
  const alertStyles = {
    BORRADOR: "bg-amber-50 border-amber-200 text-amber-800 dark:bg-amber-900/20 dark:border-amber-800 dark:text-amber-300",
    ACTIVO: "bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-900/20 dark:border-emerald-800 dark:text-emerald-300",
    FINALIZADO: "bg-slate-50 border-slate-200 text-slate-700 dark:bg-slate-900/20 dark:border-slate-800 dark:text-slate-300",
  };

  const icons = {
    BORRADOR: <AlertCircle className="h-4 w-4 text-amber-500" />,
    ACTIVO: <AlertCircle className="h-4 w-4 text-emerald-500" />,
    FINALIZADO: <AlertCircle className="h-4 w-4 text-slate-400" />,
  };

  return (
    <div
      className={cn(
        "flex items-start gap-3 p-3 rounded-lg border",
        alertStyles[normalizedEstado],
        className
      )}
    >
      {icons[normalizedEstado]}
      <p className="text-sm">{message}</p>
    </div>
  );
}
