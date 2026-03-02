"use client"

import { motion } from "framer-motion"
import { Pencil, Lock, LogOut, Shield } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useRouter } from "next/navigation"
import { usePOSStore } from "@/lib/store"
import { cn } from "@/lib/utils"

interface ProfileActionsProps {
  isEditing: boolean
  onToggleEdit: () => void
  isPerformanceMode?: boolean
}

export function ProfileActions({ isEditing, onToggleEdit, isPerformanceMode = false }: ProfileActionsProps) {
  const router = useRouter()
  const logout = usePOSStore((state) => state.logout)
  const currentUser = usePOSStore((state) => state.currentUser)

  const handleLogout = async () => {
    await logout()
    router.push("/")
  }

  const ActionButton = ({ 
    children, 
    onClick, 
    variant = "outline",
    className
  }: { 
    children: React.ReactNode
    onClick?: () => void
    variant?: "default" | "outline" | "destructive" | "secondary"
    className?: string
  }) => {
    const ButtonWrapper = isPerformanceMode ? "div" : motion.div
    
    return (
      <ButtonWrapper
        {...(!isPerformanceMode && {
          whileHover: { scale: 1.02 },
          whileTap: { scale: 0.98 }
        })}
        className="w-full"
      >
        <Button
          variant={variant}
          className={cn("w-full justify-start gap-2", className)}
          onClick={onClick}
        >
          {children}
        </Button>
      </ButtonWrapper>
    )
  }

  return (
    <Card className="border-border shadow-card">
      <CardHeader className="pb-3">
        <CardTitle className="text-base sm:text-lg font-semibold">Acciones</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        <ActionButton 
          variant={isEditing ? "secondary" : "default"}
          onClick={onToggleEdit}
        >
          <Pencil className="h-4 w-4" />
          {isEditing ? "Cancelar Edición" : "Editar Perfil"}
        </ActionButton>

        <ActionButton 
          variant="outline"
          onClick={() => {
            alert("Cambio de contraseña - Próximamente")
          }}
        >
          <Lock className="h-4 w-4" />
          Cambiar Contraseña
        </ActionButton>

        {currentUser?.role === "admin" && (
          <ActionButton 
            variant="outline"
            onClick={() => router.push("/admin")}
          >
            <Shield className="h-4 w-4" />
            Panel Admin
          </ActionButton>
        )}

        <ActionButton 
          variant="destructive"
          onClick={handleLogout}
        >
          <LogOut className="h-4 w-4" />
          Cerrar Sesión
        </ActionButton>
      </CardContent>
    </Card>
  )
}
