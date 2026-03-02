"use client"

import type React from "react"
import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { motion, AnimatePresence } from "framer-motion"
import { usePOSStore } from "@/lib/store"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { User, Eye, EyeOff, Loader2, Zap } from "lucide-react"
import { toast } from "react-hot-toast"
import { usePerformance } from "@/app/contexts/PerformanceContext"
import Image from "next/image"

// Imagen de fondo - restaurante elegante con blur
const BACKGROUND_IMAGE = "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?q=80&w=2070&auto=format&fit=crop"

export default function LoginPage() {
  const router = useRouter()
  const { login, currentUser } = usePOSStore()
  const { isPerformanceMode, togglePerformanceMode } = usePerformance()
  const [dni, setDni] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  // Redirect if already logged in
  useEffect(() => {
    if (currentUser) {
      const redirectPath =
        currentUser.role === "kitchen" ? "/kitchen" :
        currentUser.role === "cashier" ? "/cashier" :
        currentUser.role === "admin" ? "/dashboard" :
        "/tables"
      router.push(redirectPath)
    }
  }, [currentUser, router])

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError("")

    try {
      const success = await login(dni, password)

      if (!success) {
        setError("DNI o contraseña incorrectos")
        toast.error("Credenciales inválidas")
      } else {
        toast.success(`¡Bienvenido!`)
      }
    } catch {
      setError("Error de conexión con el servidor")
      toast.error("Error de conexión")
    } finally {
      setIsLoading(false)
    }
  }

  const handleForgotPassword = () => {
    toast("Si olvidaste tu contraseña, contacta con tu administrador.", {
      icon: "ℹ️",
    })
  }

  // Wrappers condicionales para modo rápido
  const ContainerWrapper = isPerformanceMode ? "div" : motion.div
  const CardWrapper = isPerformanceMode ? "div" : motion.div
  const ItemWrapper = isPerformanceMode ? "div" : motion.div
  const AnimatePresenceWrapper = isPerformanceMode ? "div" : AnimatePresence
  const ErrorWrapper = isPerformanceMode ? "div" : motion.div

  return (
    <div className="relative min-h-screen w-full flex items-center justify-center p-3 sm:p-4 lg:p-6 overflow-hidden">
      {/* Background Image with Blur */}
      <div
        className="absolute inset-0 bg-cover bg-center bg-no-repeat"
        style={{
          backgroundImage: `url(${BACKGROUND_IMAGE})`,
          filter: "blur(8px) brightness(0.6)",
          transform: "scale(1.1)",
        }}
      />

      {/* Overlay gradient */}
      <div className="absolute inset-0 bg-gradient-to-br from-black/50 via-black/40 to-black/60" />

      {/* Performance Toggle - Esquina superior derecha */}
      <button
        onClick={togglePerformanceMode}
        className={`absolute top-3 right-3 sm:top-4 sm:right-4 z-50 flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
          isPerformanceMode
            ? "bg-amber-500/90 text-white shadow-lg shadow-amber-500/30"
            : "bg-white/10 text-white/70 hover:bg-white/20 backdrop-blur-sm"
        }`}
        title={isPerformanceMode ? "Modo rápido activado" : "Activar modo rápido"}
      >
        <Zap className={`w-3.5 h-3.5 ${isPerformanceMode ? "fill-current" : ""}`} />
        <span className="hidden sm:inline">{isPerformanceMode ? "Rápido" : "Modo"}</span>
      </button>

      {/* Main Content */}
      <ContainerWrapper
        {...(!isPerformanceMode && {
          initial: { opacity: 0 },
          animate: { opacity: 1 },
          transition: { duration: 0.3 }
        })}
        className="relative z-10 w-full max-w-[420px] sm:max-w-[440px] lg:max-w-[480px]"
      >
        {/* Logo Section - Fuera de la tarjeta, centrado arriba */}
        <ItemWrapper
          {...(!isPerformanceMode && {
            initial: { opacity: 0, y: -20 },
            animate: { opacity: 1, y: 0 },
            transition: { duration: 0.4, ease: "easeOut" }
          })}
          className="flex flex-col items-center mb-4 sm:mb-6"
        >
          {/* Logo con tamaños responsivos */}
          <div className="relative w-[200px] h-[130px] sm:w-[240px] sm:h-[156px] lg:w-[280px] lg:h-[182px]">
            <Image
              src="/laposada.png"
              alt="La Posada - Restaurant Pollería"
              fill
              className="object-contain drop-shadow-2xl"
              priority
              sizes="(max-width: 640px) 200px, (max-width: 1024px) 240px, 280px"
            />
          </div>
        </ItemWrapper>

        {/* Login Card */}
        <CardWrapper
          {...(!isPerformanceMode && {
            initial: { opacity: 0, y: 20, scale: 0.98 },
            animate: { opacity: 1, y: 0, scale: 1 },
            transition: { duration: 0.4, delay: 0.1, ease: [0.22, 1, 0.36, 1] }
          })}
          className="bg-white/95 backdrop-blur-xl rounded-2xl sm:rounded-3xl shadow-2xl shadow-black/20 p-5 sm:p-8 lg:p-10"
        >
          {/* Título */}
          <ItemWrapper
            {...(!isPerformanceMode && {
              initial: { opacity: 0 },
              animate: { opacity: 1 },
              transition: { delay: 0.2 }
            })}
            className="text-center mb-5 sm:mb-6"
          >
            <h1 className="text-xl sm:text-2xl font-bold text-gray-900">
              Bienvenido
            </h1>
            <p className="text-gray-500 text-sm mt-1">
              Inicia sesión para continuar
            </p>
          </ItemWrapper>

          {/* Login Form */}
          <form onSubmit={handleLogin} className="space-y-4 sm:space-y-5">
            {/* DNI Field */}
            <ItemWrapper
              {...(!isPerformanceMode && {
                initial: { opacity: 0, x: -10 },
                animate: { opacity: 1, x: 0 },
                transition: { delay: 0.25 }
              })}
              className="space-y-1.5 sm:space-y-2"
            >
              <Label htmlFor="dni" className="text-sm font-semibold text-gray-700">
                DNI
              </Label>
              <div className="relative">
                <Input
                  id="dni"
                  type="text"
                  inputMode="numeric"
                  placeholder="Ingresa tu DNI"
                  value={dni}
                  onChange={(e) => setDni(e.target.value.replace(/\D/g, "").slice(0, 8))}
                  required
                  maxLength={8}
                  className="h-11 sm:h-12 pl-4 pr-11 text-base bg-gray-50 border-gray-200 rounded-xl focus:bg-white focus:border-orange-500 focus:ring-orange-500/20 transition-all"
                />
                <User className="absolute right-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
              </div>
            </ItemWrapper>

            {/* Password Field */}
            <ItemWrapper
              {...(!isPerformanceMode && {
                initial: { opacity: 0, x: -10 },
                animate: { opacity: 1, x: 0 },
                transition: { delay: 0.3 }
              })}
              className="space-y-1.5 sm:space-y-2"
            >
              <Label htmlFor="password" className="text-sm font-semibold text-gray-700">
                Contraseña
              </Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="h-11 sm:h-12 pl-4 pr-11 text-base bg-gray-50 border-gray-200 rounded-xl focus:bg-white focus:border-orange-500 focus:ring-orange-500/20 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors focus:outline-none p-1"
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
            </ItemWrapper>

            {/* Error Message */}
            <AnimatePresenceWrapper {...(!isPerformanceMode && { mode: "wait" })}>
              {error && (
                <ErrorWrapper
                  {...(!isPerformanceMode && {
                    initial: { opacity: 0, height: 0 },
                    animate: { opacity: 1, height: "auto" },
                    exit: { opacity: 0, height: 0 }
                  })}
                  className="overflow-hidden"
                >
                  <p className="text-sm text-red-500 text-center bg-red-50 py-2.5 rounded-lg">
                    {error}
                  </p>
                </ErrorWrapper>
              )}
            </AnimatePresenceWrapper>

            {/* Submit Button */}
            <ItemWrapper
              {...(!isPerformanceMode && {
                initial: { opacity: 0, y: 10 },
                animate: { opacity: 1, y: 0 },
                transition: { delay: 0.35 }
              })}
              className="pt-1"
            >
              <Button
                type="submit"
                disabled={isLoading}
                className="w-full h-11 sm:h-12 text-base font-semibold bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white rounded-xl shadow-lg shadow-orange-500/30 disabled:opacity-70 disabled:cursor-not-allowed transition-all active:scale-[0.98]"
              >
                {isLoading ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  "Ingresar"
                )}
              </Button>
            </ItemWrapper>

            {/* Forgot Password */}
            <ItemWrapper
              {...(!isPerformanceMode && {
                initial: { opacity: 0 },
                animate: { opacity: 1 },
                transition: { delay: 0.4 }
              })}
              className="text-center pt-1"
            >
              <button
                type="button"
                onClick={handleForgotPassword}
                className="text-sm text-gray-500 hover:text-orange-500 transition-colors"
              >
                ¿Olvidaste tu contraseña?
              </button>
            </ItemWrapper>
          </form>
        </CardWrapper>

      </ContainerWrapper>
    </div>
  )
}
