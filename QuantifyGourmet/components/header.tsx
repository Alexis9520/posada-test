"use client"

import { useState, useEffect } from "react"
import { motion } from "framer-motion"
import { MotionButton, PerformanceAnimatePresence } from "@/components/motion"
import { formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";
import { Bell, User, Settings, LogOut, CheckCircle2, Info, AlertTriangle, X, Menu, Clock } from "lucide-react"
import { useRouter } from "next/navigation"
import { usePOSStore } from "@/lib/store"
import { cn } from "@/lib/utils"
import { useClickOutside } from "@/hooks/useClickOutside"
import { PerformanceToggle } from "@/app/tables/components/PerformanceToggle";

const NotificationIcon = ({ type }: { type: string }) => {
  const icons = {
    success: <CheckCircle2 className="h-5 w-5 text-green-500" />,
    info: <Info className="h-5 w-5 text-blue-500" />,
    warning: <AlertTriangle className="h-5 w-5 text-orange-500" />,
  };
  return icons[type as keyof typeof icons] || <Info className="h-5 w-5 text-blue-500" />;
};

interface HeaderProps {
  className?: string
  onMobileMenuToggle?: () => void
}

export function Header({ className, onMobileMenuToggle }: HeaderProps) {
  const router = useRouter()
  const { currentUser, notifications, logout, removeNotification, clearAllNotifications } = usePOSStore()
  const [currentTime, setCurrentTime] = useState(new Date())
  const [isNotificationPanelOpen, setIsNotificationPanelOpen] = useState(false)
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  
  const notificationPanelRef = useClickOutside<HTMLDivElement>(() => {
    setIsNotificationPanelOpen(false);
  });
  
  const menuRef = useClickOutside<HTMLDivElement>(() => {
    setIsMenuOpen(false);
  });

  // Efecto para actualizar el reloj cada segundo
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  // Variantes para la animación
  const menuVariants = {
    hidden: { opacity: 0, scale: 0.95, y: -10 },
    visible: { opacity: 1, scale: 1, y: 0, transition: { type: "spring", stiffness: 300, damping: 20 } },
    exit: { opacity: 0, scale: 0.95, y: -10, transition: { duration: 0.15 } },
  } as const
  const panelVariants = {
    hidden: { opacity: 0, scale: 0.95, y: -10 },
    visible: { opacity: 1, scale: 1, y: 0, transition: { type: "spring", stiffness: 300, damping: 20 } },
    exit: { opacity: 0, scale: 0.95, y: -10, transition: { duration: 0.15 } },
  } as const;

  return (
    <header
      className={cn(
        "flex h-16 shrink-0 items-center justify-between border-b bg-card px-3 sm:px-4 lg:px-6",
        "border-border",
        className
      )}
    >
      {/* --- Lado Izquierdo --- */}
      <div className="flex items-center gap-2">
        {/* Mobile Menu Button */}
        {onMobileMenuToggle && (
          <MotionButton
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.95 }}
            onClick={onMobileMenuToggle}
            className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground lg:hidden"
          >
            <Menu size={20} />
          </MotionButton>
        )}

        {/* Reloj compacto para tablets */}
        <div className="flex items-center gap-1.5 text-foreground">
          <Clock size={16} className="text-muted-foreground" />
          <span className="font-semibold text-sm">
            {currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </span>
        </div>
      </div>

      {/* --- Lado Derecho --- */}
      {currentUser && (
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Fecha solo en pantallas grandes */}
          <div className="hidden lg:block text-center">
            <div className="text-xs text-muted-foreground capitalize">
              {currentTime.toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' })}
            </div>
          </div>

          {/* Performance Toggle - SIEMPRE visible */}
          <PerformanceToggle />

          {/* Notificaciones */}
          <div className="relative" ref={notificationPanelRef}>
            <MotionButton
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => {
                setIsNotificationPanelOpen(!isNotificationPanelOpen)
                setIsMenuOpen(false) // Cerrar menú al abrir notificaciones
              }}
              className="relative rounded-full p-2 text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
            >
              <Bell size={20} />
              {notifications.length > 0 && (
                <span className="absolute top-1 right-1 flex h-3 w-3">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500 border-2 border-card"></span>
                </span>
              )}
            </MotionButton>

            {/* Panel de Notificaciones */}
            <PerformanceAnimatePresence>
              {isNotificationPanelOpen && (
                <motion.div
                  variants={panelVariants}
                  initial="hidden"
                  animate="visible"
                  exit="exit"
                  className="absolute top-14 right-0 z-20 w-80 origin-top-right rounded-xl border border-border bg-popover shadow-xl"
                >
                  <div className="flex items-center justify-between border-b border-border p-3">
                    <h3 className="font-semibold text-foreground">Notificaciones</h3>
                    {notifications.length > 0 && (
                      <button onClick={clearAllNotifications} className="text-xs font-semibold text-primary hover:underline">
                        Limpiar todo
                      </button>
                    )}
                  </div>

                  <div className="max-h-80 overflow-y-auto p-2">
                    {notifications.length === 0 ? (
                      <div className="py-10 text-center text-sm text-muted-foreground">
                        No tienes notificaciones nuevas.
                      </div>
                    ) : (
                      <div className="space-y-1">
                        {notifications.map(notification => (
                          <div key={notification.id} className="group flex items-start gap-3 rounded-lg p-2 hover:bg-accent">
                            <NotificationIcon type={notification.type} />
                            <div className="flex-1">
                              <p className="text-sm font-medium text-foreground">{notification.message}</p>
                              <p className="text-xs text-muted-foreground">
                                {formatDistanceToNow(new Date(notification.timestamp), { addSuffix: true, locale: es })}
                              </p>
                            </div>
                            <button onClick={() => removeNotification(notification.id)} className="opacity-0 group-hover:opacity-100 transition-opacity">
                               <X size={16} className="text-muted-foreground hover:text-destructive" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </PerformanceAnimatePresence>
          </div>

          {/* Avatar */}
          <div className="relative" ref={menuRef}>
            <MotionButton
              onClick={() => {
                setIsMenuOpen(!isMenuOpen)
                setIsNotificationPanelOpen(false) // Cerrar notificaciones al abrir menú
              }}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.98 }}
              className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full bg-primary text-base sm:text-lg font-bold text-primary-foreground shadow-md outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              {currentUser.name.charAt(0)}
            </MotionButton>

            <PerformanceAnimatePresence>
              {isMenuOpen && (
                <motion.div
                  variants={menuVariants}
                  initial="hidden"
                  animate="visible"
                  exit="exit"
                  className="absolute top-14 right-0 z-20 w-56 origin-top-right rounded-xl border border-border bg-popover p-2 shadow-xl"
                >
                  <div className="border-b border-border px-3 py-2">
                    <p className="text-sm font-semibold text-foreground">{currentUser.name}</p>
                    <p className="text-xs capitalize text-muted-foreground">{currentUser.role}</p>
                  </div>
                  <div className="mt-2 space-y-1">
                    <MenuItem 
                      icon={User} 
                      onClick={() => {
                        setIsMenuOpen(false)
                        router.push("/admin/perfil")
                      }}
                    >
                      Ver Perfil
                    </MenuItem>
                    {currentUser?.role === "admin" && (
                      <MenuItem
                        icon={Settings}
                        onClick={() => {
                          setIsMenuOpen(false)
                          router.push("/admin")
                        }}
                      >
                        Configuración
                      </MenuItem>
                    )}
                    <MenuItem 
                      icon={LogOut} 
                      onClick={() => {
                        setIsMenuOpen(false)
                        logout()
                      }}
                    >
                      Cerrar Sesión
                    </MenuItem>
                  </div>
                </motion.div>
              )}
            </PerformanceAnimatePresence>
          </div>
        </div>
      )}
    </header>
  )
}

function MenuItem({ children, icon: Icon, onClick }: { children: React.ReactNode, icon: React.ElementType, onClick?: () => void }) {
  return (
    <button
      onClick={onClick}
      className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
    >
      <Icon size={16} className="opacity-80" />
      <span>{children}</span>
    </button>
  );
}
