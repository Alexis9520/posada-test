"use client"

import { UserCircle, ArrowLeft, X } from "lucide-react"
import { Sidebar } from "@/components/sidebar"
import { Header } from "@/components/header"
import { usePerfil } from "./hooks/usePerfil"
import { ProfileCard } from "./components"
import { usePerformance } from "@/app/contexts/PerformanceContext"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { useRouter } from "next/navigation"

export default function PerfilPage() {
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false)
  const { isPerformanceMode } = usePerformance()
  const router = useRouter()
  
  const { 
    user, 
    error,
    successMessage,
  } = usePerfil()

  // Wrappers condicionales
  const MessageWrapper = isPerformanceMode ? "div" : "motion.div"

  return (
    <div className="flex h-screen bg-background">
      <Sidebar 
        isMobileOpen={isMobileSidebarOpen} 
        onMobileClose={() => setIsMobileSidebarOpen(false)} 
      />
      
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Header global con botón de perfil */}
        <Header onMobileMenuToggle={() => setIsMobileSidebarOpen(true)} />
        
        {/* Subheader con título y botón de volver */}
        <div className="bg-card border-b border-border px-4 lg:px-6 py-4">
          <div className="flex items-center justify-between gap-4 max-w-7xl mx-auto">
            {/* Left: Botón volver + Título */}
            <div className="flex items-center gap-3">
              <Button
                variant="outline"
                size="icon"
                className="h-10 w-10 rounded-xl"
                onClick={() => router.back()}
                title="Volver"
              >
                <ArrowLeft className="h-5 w-5" />
              </Button>
              
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-gradient-to-br from-primary to-orange-500 rounded-xl shadow-lg shadow-primary/20">
                  <UserCircle className="h-6 w-6 text-white" />
                </div>
                <div>
                  <h1 className="text-xl lg:text-2xl font-bold text-foreground">Mi Perfil</h1>
                  <p className="text-muted-foreground text-sm hidden sm:block">
                    Gestiona tu información personal
                  </p>
                </div>
              </div>
            </div>

            {/* Right: Botón cerrar/X */}
            <Button
              variant="ghost"
              size="icon"
              className="h-10 w-10 rounded-xl hover:bg-red-50 hover:text-red-500"
              onClick={() => router.back()}
              title="Cerrar"
            >
              <X className="h-5 w-5" />
            </Button>
          </div>
        </div>

        {/* Contenido */}
        <main className="flex-1 overflow-auto p-4 lg:p-6 scrollbar-thin">
          <div className="max-w-6xl mx-auto space-y-6">
            
            {/* Mensajes */}
            {error && (
              <MessageWrapper
                {...(!isPerformanceMode && {
                  initial: { opacity: 0, y: -10 },
                  animate: { opacity: 1, y: 0 }
                })}
                className="p-4 bg-destructive/10 border border-destructive/20 rounded-lg text-destructive"
              >
                {error}
              </MessageWrapper>
            )}
            
            {successMessage && (
              <MessageWrapper
                {...(!isPerformanceMode && {
                  initial: { opacity: 0, y: -10 },
                  animate: { opacity: 1, y: 0 }
                })}
                className="p-4 bg-green-100 border border-green-200 rounded-lg text-green-800"
              >
                {successMessage}
              </MessageWrapper>
            )}

            {/* Grid principal */}
            <div className="grid grid-cols-1 gap-4 lg:gap-6">
              <div>
                <ProfileCard user={user} isPerformanceMode={isPerformanceMode} />
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}
