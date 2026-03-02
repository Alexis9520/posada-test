// src/components/NotificationProvider.tsx

"use client";

import { Toaster, Toast, toast as hotToast } from "react-hot-toast";
import { useNotifications } from "@/hooks/useNotifications";
import { motion, PanInfo } from "framer-motion";
import { X, CheckCircle2, Info, AlertTriangle, AlertCircle, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { ReactNode } from "react";

// Configuración de estilos por tipo de notificación
const toastStyles = {
  success: {
    Icon: CheckCircle2,
    iconBg: "bg-green-100 dark:bg-green-900/30",
    iconColor: "text-green-600 dark:text-green-400",
    border: "border-green-200 dark:border-green-800",
    bg: "bg-white dark:bg-gray-900",
    progress: "bg-green-500",
  },
  error: {
    Icon: AlertCircle,
    iconBg: "bg-red-100 dark:bg-red-900/30",
    iconColor: "text-red-600 dark:text-red-400",
    border: "border-red-200 dark:border-red-800",
    bg: "bg-white dark:bg-gray-900",
    progress: "bg-red-500",
  },
  warning: {
    Icon: AlertTriangle,
    iconBg: "bg-amber-100 dark:bg-amber-900/30",
    iconColor: "text-amber-600 dark:text-amber-400",
    border: "border-amber-200 dark:border-amber-800",
    bg: "bg-white dark:bg-gray-900",
    progress: "bg-amber-500",
  },
  info: {
    Icon: Info,
    iconBg: "bg-blue-100 dark:bg-blue-900/30",
    iconColor: "text-blue-600 dark:text-blue-400",
    border: "border-blue-200 dark:border-blue-800",
    bg: "bg-white dark:bg-gray-900",
    progress: "bg-blue-500",
  },
  blank: {
    Icon: Info,
    iconBg: "bg-gray-100 dark:bg-gray-800",
    iconColor: "text-gray-600 dark:text-gray-400",
    border: "border-gray-200 dark:border-gray-700",
    bg: "bg-white dark:bg-gray-900",
    progress: "bg-gray-500",
  },
  custom: {
    Icon: Info,
    iconBg: "bg-[#FFF3E5] dark:bg-[#A65F33]/20",
    iconColor: "text-[#A65F33] dark:text-[#FFA142]",
    border: "border-[#FFE0C2] dark:border-[#A65F33]/30",
    bg: "bg-white dark:bg-gray-900",
    progress: "bg-[#FFA142]",
  },
  loading: {
    Icon: Loader2,
    iconBg: "bg-blue-100 dark:bg-blue-900/30",
    iconColor: "text-blue-600 dark:text-blue-400",
    border: "border-blue-200 dark:border-blue-800",
    bg: "bg-white dark:bg-gray-900",
    progress: "bg-blue-500",
  },
};

// Componente de Toast personalizado con swipe y botón X
function CustomToastBar({
  t,
  children,
}: {
  t: Toast;
  children: ReactNode;
}) {
  const style = toastStyles[t.type] || toastStyles.info;
  const { Icon } = style;

  // Manejar swipe para cerrar
  const handleDragEnd = (
    event: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => {
    const swipeThreshold = 100;
    const velocityThreshold = 500;

    if (
      Math.abs(info.offset.x) > swipeThreshold ||
      Math.abs(info.velocity.x) > velocityThreshold
    ) {
      hotToast.dismiss(t.id);
    }
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 50, scale: 0.8 }}
      animate={
        t.visible
          ? { opacity: 1, y: 0, scale: 1 }
          : { opacity: 0, y: 20, scale: 0.9, x: 100 }
      }
      exit={{ opacity: 0, y: 20, scale: 0.9, x: 100 }}
      transition={{ type: "spring", stiffness: 400, damping: 25 }}
      drag="x"
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={0.7}
      onDragEnd={handleDragEnd}
      className={cn(
        "relative w-full max-w-sm overflow-hidden rounded-xl shadow-lg cursor-grab active:cursor-grabbing select-none touch-pan-y",
        style.bg,
        style.border,
        "border"
      )}
      style={{ touchAction: "pan-y" }}
    >
      <div className="flex items-start gap-3 p-4">
        {/* Ícono */}
        <div
          className={cn(
            "flex h-10 w-10 shrink-0 items-center justify-center rounded-full",
            style.iconBg,
            style.iconColor
          )}
        >
          <Icon size={22} className={cn(t.type === "loading" && "animate-spin")} />
        </div>

        {/* Contenido */}
        <div className="flex-1 pt-1 min-w-0">
          <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
            {children}
          </div>
        </div>

        {/* Botón X */}
        <button
          onClick={() => hotToast.dismiss(t.id)}
          className="shrink-0 rounded-full p-1.5 text-gray-400 dark:text-gray-500 transition-all hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-gray-600 dark:hover:text-gray-300 active:scale-95"
          aria-label="Cerrar notificación"
        >
          <X size={18} />
        </button>
      </div>

      {/* Barra de progreso (solo para toasts con duración) */}
      {t.duration && t.duration !== Infinity && t.type !== "loading" && (
        <motion.div
          className={cn("absolute bottom-0 left-0 h-1", style.progress)}
          initial={{ width: "100%" }}
          animate={{ width: "0%" }}
          transition={{ duration: t.duration / 1000, ease: "linear" }}
        />
      )}
    </motion.div>
  );
}

export default function NotificationProvider() {
  useNotifications();

  return (
    <Toaster
      position="top-center"
      containerStyle={{
        zIndex: 2147483647,
      }}
      toastOptions={{
        duration: 5000,
        style: {
          zIndex: 2147483647,
          background: "transparent",
          boxShadow: "none",
          padding: 0,
          margin: 0,
        },
      }}
    >
      {(t) => (
        <CustomToastBar t={t}>
          {typeof t.message === "function" ? t.message(t) : t.message}
        </CustomToastBar>
      )}
    </Toaster>
  );
}
