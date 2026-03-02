import type React from "react"
import type { Metadata, Viewport } from "next"
import { Poppins } from "next/font/google"
import { Lato } from "next/font/google"
import { Analytics } from "@vercel/analytics/next"
import "@/styles/globals.css"
import { Suspense } from "react"
import NotificationProvider from "@/components/NotificationProvider";
import AuthFetchInterceptor from "@/components/AuthFetchInterceptor";
import { ThemeProvider } from "@/components/theme-provider";
import { PerformanceProvider } from "@/app/contexts/PerformanceContext";
import ServiceWorkerRegistrar from "@/components/ServiceWorkerRegistrar";
import InstallPWA from "@/components/InstallPWA";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  variable: "--font-poppins",
  display: "swap",
})

const lato = Lato({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-lato",
  display: "swap",
})

// Next.js 15: viewport debe exportarse separado de metadata
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
}

export const metadata: Metadata = {
  title: "Pollería y Restaurante La Posada - Sistema de Gestión",
  description: "Sistema POS profesional para restaurantes",
  generator: "v0.app",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "La Posada",
  },
  icons: {
    icon: "/favicon.svg",
    apple: "/icons/apple-touch-icon.png",
    other: [
      { rel: "icon", sizes: "192x192", url: "/icons/icon-192x192.png" },
      { rel: "icon", sizes: "512x512", url: "/icons/icon-512x512.png" },
    ],
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="es" suppressHydrationWarning>
      <head>
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content="La Posada" />
        <meta name="theme-color" content="#FFA142" />
        <link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" />
        {/* Anti-FOUC: aplica el tema antes de que React hidrate para evitar flash en modo oscuro */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('la-posada-theme');var e=t==='dark'||((!t||t==='system')&&window.matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.classList.toggle('dark',e);}catch(e){}})();`,
          }}
        />
      </head>
      <body className={`${poppins.variable} ${lato.variable} antialiased`}>
        <ThemeProvider defaultTheme="system" storageKey="la-posada-theme">
          <PerformanceProvider>
            <Suspense fallback={<div>Loading...</div>}>
              <AuthFetchInterceptor />
              {children}
              <NotificationProvider />
              <Analytics />
              <ServiceWorkerRegistrar />
              <InstallPWA />
            </Suspense>
          </PerformanceProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
