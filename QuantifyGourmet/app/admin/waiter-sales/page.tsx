"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { motion } from "framer-motion"
import {
  CalendarRange,
  ChevronLeft,
  ChevronRight,
  FileDown,
  Search,
  ShieldCheck,
  ShoppingBag,
  Trophy,
  Users,
  X,
} from "lucide-react"
import { toast } from "react-hot-toast"

import { Sidebar } from "@/components/sidebar"
import { Header } from "@/components/header"
import { usePOSStore } from "@/lib/store"
import { useSedes } from "@/hooks/useSedes"
import { cn } from "@/lib/utils"

import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from "@/components/ui/drawer"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent } from "@/components/ui/tabs"

import { DateFilter, KardexDetail, PrintReport } from "./components"
import { useWaiterKardex } from "./hooks/useWaiterKardex"
import type { SemaforoEstado, WaiterKardex } from "./types/waiter.types"

const TAB_MOZO = "mozo"
const TAB_KARDEX = "kardex"
const TAB_PDF = "pdf"
const NONE_WAITER = "__none__"

export default function WaiterSalesPage() {
  const { currentUser } = usePOSStore()
  const { sedes } = useSedes()

  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false)
  const [activeTab, setActiveTab] = useState(TAB_MOZO)
  const [pdfLoading, setPdfLoading] = useState(false)
  const [searchTerm, setSearchTerm] = useState("")
  const [inspectorOpen, setInspectorOpen] = useState(false)
  const [inspectorSearchTerm, setInspectorSearchTerm] = useState("")

  const printRef = useRef<HTMLDivElement>(null)
  const touchStartX = useRef<number | null>(null)
  const touchStartY = useRef<number | null>(null)

  const {
    selectedWaiter,
    selectedWaiterId,
    isLoading,
    error,
    filters,
    ranking,
    statsGlobales,
    selectWaiter,
    updateFilters,
    downloadPdf,
  } = useWaiterKardex()

  const isAdminSistema = currentUser?.backendRole === "ADMIN_SISTEMA"

  useEffect(() => {
    if (isAdminSistema && !filters.sedeId && sedes.length > 0) {
      updateFilters({ sedeId: sedes[0].id })
    }
  }, [filters.sedeId, isAdminSistema, sedes, updateFilters])

  const selectedIndex = useMemo(() => {
    if (!selectedWaiterId) return -1
    return ranking.findIndex((item) => item.mozoId === selectedWaiterId)
  }, [ranking, selectedWaiterId])

  const selectedRanking = selectedIndex >= 0 ? ranking[selectedIndex] : null
  const semaforoInspector = selectedWaiter ? resolveSemaforoGeneral(selectedWaiter) : "VERDE"
  const semaforoLabel = getSemaforoLabel(semaforoInspector)



  const handleWaiterSelect = (value: string) => {
    if (value === NONE_WAITER) {
      selectWaiter(null)
      return
    }

    selectWaiter(value)
  }

  const openInspectorFor = (waiterId: string) => {
    selectWaiter(waiterId)
    setInspectorOpen(true)
    setInspectorSearchTerm("")
  }

  const moveInspector = (direction: "prev" | "next") => {
    if (ranking.length === 0 || selectedIndex < 0) return

    if (direction === "prev") {
      const newIndex = selectedIndex === 0 ? ranking.length - 1 : selectedIndex - 1
      selectWaiter(ranking[newIndex].mozoId)
      return
    }

    const newIndex = selectedIndex === ranking.length - 1 ? 0 : selectedIndex + 1
    selectWaiter(ranking[newIndex].mozoId)
  }

  const handleExportPdf = async () => {
    try {
      setPdfLoading(true)
      await downloadPdf()
      toast.success("PDF generado correctamente")
    } catch (pdfError) {
      const message = pdfError instanceof Error ? pdfError.message : "No se pudo generar el PDF"
      toast.error(message)
    } finally {
      setPdfLoading(false)
    }
  }

  const handleInspectorTouchStart = (event: React.TouchEvent<HTMLDivElement>) => {
    touchStartX.current = event.changedTouches[0]?.clientX ?? null
    touchStartY.current = event.changedTouches[0]?.clientY ?? null
  }

  const handleInspectorTouchEnd = (event: React.TouchEvent<HTMLDivElement>) => {
    if (touchStartX.current == null || touchStartY.current == null) return

    const endX = event.changedTouches[0]?.clientX ?? 0
    const endY = event.changedTouches[0]?.clientY ?? 0
    const deltaX = endX - touchStartX.current
    const deltaY = endY - touchStartY.current

    touchStartX.current = null
    touchStartY.current = null

    if (Math.abs(deltaX) < 60 || Math.abs(deltaX) < Math.abs(deltaY)) return

    if (deltaX > 0) {
      moveInspector("prev")
      return
    }

    moveInspector("next")
  }

  if (isLoading) {
    return (
      <div className="flex h-screen bg-background">
        <Sidebar isMobileOpen={isMobileSidebarOpen} onMobileClose={() => setIsMobileSidebarOpen(false)} />
        <div className="flex flex-1 flex-col">
          <Header onMobileMenuToggle={() => setIsMobileSidebarOpen((state) => !state)} />
          <main className="flex flex-1 items-center justify-center">
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="text-center">
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
                className="mx-auto mb-3 h-14 w-14 rounded-full border-4 border-primary/20 border-t-primary"
              />
              <p className="text-sm text-muted-foreground">Cargando kardex...</p>
            </motion.div>
          </main>
        </div>
      </div>
    )
  }

  return (
    <div className="flex h-screen bg-background">
      <Sidebar isMobileOpen={isMobileSidebarOpen} onMobileClose={() => setIsMobileSidebarOpen(false)} />

      <div className="flex min-w-0 flex-1 flex-col">
        <Header onMobileMenuToggle={() => setIsMobileSidebarOpen((state) => !state)} />

        <main className="flex-1 overflow-auto p-4 pb-24 lg:p-6 lg:pb-6 scrollbar-thin">
          <section className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                <ShieldCheck className="h-3.5 w-3.5" />
                Auditoria Kardex de Mozos
              </div>
              <h1 className="text-2xl font-bold text-foreground lg:text-3xl">Rendimiento por mozo</h1>
              <p className="text-sm text-muted-foreground">Flujo touch con foco en detalle y exportacion formal.</p>
            </div>
          </section>

          <GlobalStats
            totalVentas={statsGlobales.totalVentas}
            totalPedidos={statsGlobales.totalPedidos}
            totalMozos={statsGlobales.totalMozos}
            ticketPromedio={statsGlobales.ticketPromedioGlobal}
          />

          <Card className="sticky top-0 z-30 mb-4 border-border bg-background/95 backdrop-blur">
            <CardContent className="p-3">
              <Select
                value={selectedWaiterId ?? NONE_WAITER}
                onValueChange={handleWaiterSelect}
                disabled={ranking.length === 0}
              >
                <SelectTrigger className="h-12 rounded-xl bg-card text-sm font-semibold">
                  <SelectValue placeholder="Selecciona mozo" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE_WAITER}>Sin seleccion</SelectItem>
                  {ranking.map((item) => (
                    <SelectItem key={item.mozoId} value={item.mozoId}>
                      {item.mozoNombre}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </CardContent>
          </Card>

          <Card className="mb-4 border-border shadow-card">
            <CardContent className="space-y-3 p-3">
              <div className="inline-flex items-center gap-2 rounded-lg bg-secondary px-3 py-1 text-xs font-semibold text-secondary-foreground">
                <CalendarRange className="h-3.5 w-3.5" />
                Filtros de reporte
              </div>

              <DateFilter
                fechaInicio={filters.fechaInicio}
                fechaFin={filters.fechaFin}
                onChange={({ fechaInicio, fechaFin }) => updateFilters({ fechaInicio, fechaFin })}
              />

              {isAdminSistema && (
                <Select value={filters.sedeId ?? undefined} onValueChange={(value) => updateFilters({ sedeId: value })}>
                  <SelectTrigger className="h-11 rounded-xl bg-card">
                    <SelectValue placeholder="Seleccionar sede" />
                  </SelectTrigger>
                  <SelectContent>
                    {sedes.map((sede) => (
                      <SelectItem key={sede.id} value={sede.id}>
                        {sede.nombre}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </CardContent>
          </Card>

          {error && (
            <Card className="mb-4 border-destructive/40 bg-destructive/10">
              <CardContent className="p-4 text-sm text-destructive">No se pudo cargar el kardex: {error}</CardContent>
            </Card>
          )}

          {!error && ranking.length === 0 && (
            <Card className="mb-4 border-warning/40 bg-warning/10">
              <CardContent className="p-4 text-sm text-warning-foreground">No hay datos para el rango seleccionado.</CardContent>
            </Card>
          )}

          <Tabs value={activeTab} onValueChange={setActiveTab} className="gap-4">
            <TabsContent value={TAB_MOZO}>
              <Card className="border-border shadow-card">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">Mozos del periodo</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {ranking.map((waiter, index) => (
                    <button
                      key={waiter.mozoId}
                      onClick={() => openInspectorFor(waiter.mozoId)}
                      className={cn(
                        "flex w-full items-center justify-between rounded-xl border p-3 text-left transition-all",
                        selectedWaiterId === waiter.mozoId
                          ? "border-primary bg-primary/10"
                          : "border-border bg-card hover:border-primary/40"
                      )}
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-foreground">#{index + 1} {waiter.mozoNombre}</p>
                        <p className="text-xs text-muted-foreground">{waiter.cantidadPedidos} pedidos - ticket S/ {waiter.ticketPromedio.toFixed(2)}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-bold text-primary">S/ {waiter.totalVentas.toFixed(2)}</p>
                        <ChevronRight className="h-4 w-4 text-muted-foreground" />
                      </div>
                    </button>
                  ))}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value={TAB_KARDEX}>
              {!selectedWaiter ? (
                <EmptyState title="Selecciona un mozo" subtitle="Usa el selector superior o entra a la tab Mozo para elegir uno." />
              ) : (
                <>
                  <div className="relative mb-4">
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      value={searchTerm}
                      onChange={(event) => setSearchTerm(event.target.value)}
                      placeholder="Buscar pedido, mesa o producto"
                      className="h-11 rounded-xl pl-10"
                    />
                  </div>

                  <KardexDetail kardex={selectedWaiter} searchTerm={searchTerm} />
                </>
              )}
            </TabsContent>

            <TabsContent value={TAB_PDF}>
              {!selectedWaiter ? (
                <EmptyState title="Selecciona un mozo para exportar" subtitle="La exportacion PDF formal se genera por mozo y rango." />
              ) : (
                <Card className="border-border shadow-card">
                  <CardContent className="space-y-4 p-5">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Exportacion formal</p>
                      <h3 className="mt-1 text-lg font-bold text-foreground">{selectedWaiter.mozoNombre}</h3>
                      <p className="text-sm text-muted-foreground">Periodo: {filters.fechaInicio} - {filters.fechaFin}</p>
                    </div>

                    <div className="rounded-xl border border-border bg-secondary/30 p-4 text-sm text-foreground">
                      <p>Detalle completo según la fecha seleccionada.</p>
                    </div>

                    <Button onClick={handleExportPdf} disabled={pdfLoading} className="h-12 w-full rounded-xl text-sm font-semibold">
                      <FileDown className="mr-2 h-4 w-4" />
                      {pdfLoading ? "Generando PDF..." : "Descargar PDF"}
                    </Button>
                  </CardContent>
                </Card>
              )}
            </TabsContent>
          </Tabs>
        </main>

        <BottomStickyTabs activeTab={activeTab} onChange={setActiveTab} />
      </div>

      <Drawer open={inspectorOpen} onOpenChange={setInspectorOpen}>
        <DrawerContent className="h-[100dvh] max-h-[100dvh] rounded-none border-0">
          <div className="sr-only">
            <DrawerTitle>Inspector de kardex por mozo</DrawerTitle>
            <DrawerDescription>
              Vista detallada de rendimiento del mozo, con alertas, pedidos y exportacion en PDF.
            </DrawerDescription>
          </div>

          <div className="flex h-full flex-col bg-background">
            <div className="sticky top-0 z-10 border-b border-border bg-background/95 p-3 backdrop-blur">
              <div className="flex items-center justify-between gap-2">
                <Button variant="ghost" size="icon" className="h-10 w-10 rounded-xl" onClick={() => moveInspector("prev")}>
                  <ChevronLeft className="h-5 w-5" />
                </Button>

                <div className="min-w-0 flex-1">
                  <div className="mx-auto flex max-w-[290px] items-center justify-center gap-3 rounded-xl border border-border bg-secondary/30 px-3 py-2">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl gradient-brand text-sm font-bold text-white">
                      {selectedWaiter?.mozoAvatar ?? "MZ"}
                    </div>
                    <div className="min-w-0 text-left">
                      <p className="truncate text-sm font-bold text-foreground">{selectedWaiter?.mozoNombre ?? "Sin mozo"}</p>
                      <p className="text-xs text-muted-foreground">Desliza para cambiar mozo</p>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  <Button variant="ghost" size="icon" className="h-10 w-10 rounded-xl" onClick={() => moveInspector("next")}>
                    <ChevronRight className="h-5 w-5" />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-10 w-10 rounded-xl" onClick={() => setInspectorOpen(false)}>
                    <X className="h-5 w-5" />
                  </Button>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <Badge variant="outline" className="h-7 rounded-lg bg-background px-2 text-xs">
                  {selectedRanking ? `#${selectedRanking.posicion} de ${ranking.length}` : "Sin posicion"}
                </Badge>
                <Badge variant="outline" className="h-7 rounded-lg bg-background px-2 text-xs">
                  {selectedWaiter ? `Ventas S/ ${selectedWaiter.totalVentas.toFixed(2)}` : "Sin ventas"}
                </Badge>
                <Badge className={cn("h-7 rounded-lg px-2 text-xs", semaforoLabel.className)}>
                  {semaforoLabel.label}
                </Badge>
              </div>

              <div className="relative mt-3">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={inspectorSearchTerm}
                  onChange={(event) => setInspectorSearchTerm(event.target.value)}
                  placeholder="Buscar pedido, mesa o producto"
                  className="h-11 rounded-xl pl-10"
                />
              </div>
            </div>

            <div
              className="flex-1 overflow-auto p-4 pb-24"
              onTouchStart={handleInspectorTouchStart}
              onTouchEnd={handleInspectorTouchEnd}
            >
              {selectedWaiter ? (
                <KardexDetail kardex={selectedWaiter} searchTerm={inspectorSearchTerm} />
              ) : (
                <EmptyState title="Selecciona un mozo" subtitle="Vuelve a la tab Mozo y toca una tarjeta." />
              )}
            </div>

            <div className="sticky bottom-0 border-t border-border bg-background/95 p-3 backdrop-blur">
              <Button
                onClick={handleExportPdf}
                disabled={pdfLoading || !selectedWaiter}
                className="h-12 rounded-xl font-semibold w-full"
              >
                <FileDown className="mr-2 h-4 w-4" />
                {pdfLoading ? "Generando..." : "PDF"}
              </Button>
            </div>
          </div>
        </DrawerContent>
      </Drawer>

      <div className="hidden">
        {selectedWaiter && <PrintReport ref={printRef} kardex={selectedWaiter} />}
      </div>
    </div>
  )
}

function GlobalStats({
  totalVentas,
  totalPedidos,
  totalMozos,
  ticketPromedio,
}: {
  totalVentas: number
  totalPedidos: number
  totalMozos: number
  ticketPromedio: number
}) {
  return (
    <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
      <StatCard icon={Trophy} label="Ventas" value={`S/ ${totalVentas.toFixed(2)}`} />
      <StatCard icon={ShoppingBag} label="Pedidos" value={totalPedidos.toString()} />
      <StatCard icon={Users} label="Mozos" value={totalMozos.toString()} />
      <StatCard icon={Trophy} label="Ticket" value={`S/ ${ticketPromedio.toFixed(2)}`} />
    </div>
  )
}

function StatCard({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ElementType
  label: string
  value: string
}) {
  return (
    <Card className="border-border shadow-card">
      <CardContent className="p-4">
        <div className="mb-1 flex items-center gap-2">
          <span className="rounded-lg bg-primary/10 p-1.5 text-primary"><Icon className="h-4 w-4" /></span>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</p>
        </div>
        <p className="text-lg font-bold text-foreground">{value}</p>
      </CardContent>
    </Card>
  )
}

function BottomStickyTabs({
  activeTab,
  onChange,
}: {
  activeTab: string
  onChange: (tab: string) => void
}) {
  const tabs = [
    { id: TAB_MOZO, label: "Mozo" },
    { id: TAB_KARDEX, label: "Kardex" },
    { id: TAB_PDF, label: "PDF" },
  ]

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 p-2 backdrop-blur lg:static lg:border-t-0 lg:bg-transparent lg:p-0">
      <div className="mx-auto grid max-w-xl grid-cols-3 gap-2 lg:max-w-none">
        {tabs.map((tab) => (
          <Button
            key={tab.id}
            variant={activeTab === tab.id ? "default" : "outline"}
            className="h-12 rounded-xl text-sm font-semibold"
            onClick={() => onChange(tab.id)}
          >
            {tab.label}
          </Button>
        ))}
      </div>
    </div>
  )
}

function EmptyState({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <Card className="border-border border-dashed">
      <CardContent className="flex flex-col items-center justify-center gap-2 p-10 text-center">
        <Users className="h-10 w-10 text-muted-foreground/40" />
        <p className="text-base font-semibold text-foreground">{title}</p>
        <p className="max-w-md text-sm text-muted-foreground">{subtitle}</p>
      </CardContent>
    </Card>
  )
}

function resolveSemaforoGeneral(waiter: WaiterKardex): SemaforoEstado {
  const estados = [waiter.alertas.semaforoVentas, waiter.alertas.semaforoTicket, waiter.alertas.semaforoRitmo]
  if (estados.includes("ROJO")) return "ROJO"
  if (estados.includes("AMARILLO")) return "AMARILLO"
  return "VERDE"
}

function getSemaforoLabel(estado: SemaforoEstado) {
  if (estado === "ROJO") {
    return { label: "Critico", className: "bg-destructive/10 text-destructive border border-destructive/30" }
  }

  if (estado === "AMARILLO") {
    return { label: "Atencion", className: "bg-warning/15 text-warning-foreground border border-warning/35" }
  }

  return { label: "Estable", className: "bg-success/10 text-success border border-success/30" }
}
