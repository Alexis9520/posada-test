"use client"

import { useEffect } from "react"

export default function ServiceWorkerRegistrar() {
  useEffect(() => {
    if (typeof window === "undefined") return
    if (!("serviceWorker" in navigator)) return

    const registerSW = async () => {
      try {
        const registration = await navigator.serviceWorker.register("/sw.js", {
          scope: "/",
        })

        // Check for updates periodically (every 60 minutes)
        setInterval(
          () => {
            registration.update()
          },
          60 * 60 * 1000
        )

        // Handle SW updates
        registration.addEventListener("updatefound", () => {
          const newWorker = registration.installing
          if (!newWorker) return

          newWorker.addEventListener("statechange", () => {
            if (
              newWorker.state === "activated" &&
              navigator.serviceWorker.controller
            ) {
              // New version available — auto-refresh or notify
              console.log(
                "[PWA] Nueva versión disponible, recargando..."
              )
              window.location.reload()
            }
          })
        })

        console.log("[PWA] Service Worker registrado con éxito")
      } catch (error) {
        console.error("[PWA] Error al registrar Service Worker:", error)
      }
    }

    // Register after page load for better performance
    if (document.readyState === "complete") {
      registerSW()
    } else {
      window.addEventListener("load", registerSW)
      return () => window.removeEventListener("load", registerSW)
    }
  }, [])

  return null
}
