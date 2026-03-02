"use client"

import { motion } from "framer-motion"
import { User, Building2, MapPin, BadgeCheck, Calendar } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import type { UserProfile } from "../types/perfil.types"
import { cn } from "@/lib/utils"

interface ProfileCardProps {
  user: UserProfile | null
  isPerformanceMode?: boolean
}

const roleLabels: Record<string, string> = {
  admin: "Administrador",
  waiter: "Mozo",
  cashier: "Cajero",
  kitchen: "Cocina",
}

const siteLabels: Record<string, string> = {
  polleria: "Pollería",
  restaurante: "Restaurante",
}

export function ProfileCard({ user, isPerformanceMode = false }: ProfileCardProps) {
  const CardWrapper = isPerformanceMode ? "div" : motion.div

  if (!user) {
    return (
      <Card className="border-border shadow-card">
        <CardContent className="p-8">
          <div className="flex flex-col items-center justify-center text-muted-foreground">
            <User className="h-16 w-16 mb-4 opacity-20" />
            <p className="font-medium">No hay usuario logueado</p>
            <p className="text-sm">Inicia sesión para ver tu perfil</p>
          </div>
        </CardContent>
      </Card>
    )
  }

  const initials = user.name
    .split(" ")
    .map(n => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2)

  return (
    <CardWrapper
      {...(!isPerformanceMode && {
        initial: { opacity: 0, y: 20 },
        animate: { opacity: 1, y: 0 },
        transition: { duration: 0.4 }
      })}
    >
      <Card className={cn(
        "border-border shadow-card overflow-hidden",
        !isPerformanceMode && "hover:shadow-card-hover transition-shadow"
      )}>
        {/* Header con gradiente */}
        <div className="h-24 sm:h-32 bg-gradient-to-r from-primary to-orange-500" />
        
        <CardContent className="p-4 sm:p-6 -mt-12 sm:-mt-16">
          <div className="flex flex-col sm:flex-row sm:items-end gap-4">
            {/* Avatar */}
            <Avatar className="h-20 w-20 sm:h-24 sm:w-24 border-4 border-card shadow-lg">
              <AvatarImage src={user.avatar} alt={user.name} />
              <AvatarFallback className="bg-primary text-primary-foreground text-xl sm:text-2xl font-bold">
                {initials}
              </AvatarFallback>
            </Avatar>
            
            {/* Info principal */}
            <div className="flex-1 mb-0 sm:mb-1">
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <h2 className="text-xl sm:text-2xl font-bold text-foreground">{user.name}</h2>
                <Badge variant="secondary" className="bg-primary/10 text-primary">
                  <BadgeCheck className="h-3 w-3 mr-1" />
                  {roleLabels[user.role] || user.role}
                </Badge>
              </div>
              <p className="text-muted-foreground text-sm">DNI: {user.dni}</p>
            </div>
          </div>
          
          {/* Detalles adicionales */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 mt-6 pt-6 border-t border-border">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-muted rounded-lg">
                <Building2 className="h-4 w-4 text-muted-foreground" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Sede</p>
                <p className="font-medium text-sm">{user.sedeNombre || siteLabels[user.site] || user.site}</p>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <div className="p-2 bg-muted rounded-lg">
                <MapPin className="h-4 w-4 text-muted-foreground" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Tipo</p>
                <p className="font-medium text-sm">{siteLabels[user.site] || user.site}</p>
              </div>
            </div>
            
            {user.email && (
              <div className="flex items-center gap-3">
                <div className="p-2 bg-muted rounded-lg">
                  <User className="h-4 w-4 text-muted-foreground" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Email</p>
                  <p className="font-medium text-sm truncate">{user.email}</p>
                </div>
              </div>
            )}
            
            {user.createdAt && (
              <div className="flex items-center gap-3">
                <div className="p-2 bg-muted rounded-lg">
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Miembro desde</p>
                  <p className="font-medium text-sm">{user.createdAt}</p>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </CardWrapper>
  )
}
