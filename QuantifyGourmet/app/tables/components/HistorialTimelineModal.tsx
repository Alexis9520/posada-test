"use client";

import React, { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  Search,
  RefreshCw,
  History,
  Armchair,
  Package,
  Bike,
  Clock,
  User,
  Phone,
  MapPin,
  CreditCard,
  CheckCircle2,
  Ban,
  Flame,
  ChevronRight,
  Filter,
  TrendingUp,
  Receipt,
  AlertCircle,
} from "lucide-react";
import { HistorialPedidoDetail } from "./HistorialPedidoDetail";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { useHistorialPedidos } from "@/app/tables/hooks/useHistorialPedidos";
import {
  ESTADO_CONFIG,
  TIPO_CONFIG,
  type PedidoHistorialCompleto,
  type TipoPedidoHistorial,
  type EstadoPedidoHistorial,
} from "@/app/tables/types/historial";

interface HistorialTimelineModalProps {
  isOpen: boolean;
  onClose: () => void;
  sedeId: string | null;
}

// Format helpers
function formatHora(fecha: string): string {
  return new Date(fecha).toLocaleTimeString("es-PE", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatMonto(monto: number): string {
  return `S/${monto.toFixed(2)}`;
}

// Get icon for tipo
function TipoIcon({
  tipo,
  className,
}: {
  tipo: TipoPedidoHistorial;
  className?: string;
}) {
  switch (tipo) {
    case "MESA":
      return <Armchair className={className} />;
    case "LLEVAR":
      return <Package className={className} />;
    case "DELIVERY":
      return <Bike className={className} />;
    default:
      return <Package className={className} />;
  }
}

// Timeline Card Component
function TimelineCard({
  pedido,
  onClick,
}: {
  pedido: PedidoHistorialCompleto;
  onClick: () => void;
}) {
  const estadoConfig = ESTADO_CONFIG[pedido.estado];
  const tipoConfig = TIPO_CONFIG[pedido.tipo];
  const isAnulado = pedido.estado === "ANULADO";

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      whileHover={{ scale: 1.01 }}
      whileTap={{ scale: 0.99 }}
      onClick={onClick}
      className={cn(
        "relative bg-card border rounded-xl p-4 cursor-pointer",
        "transition-all duration-200 hover:shadow-md",
        "border-l-4",
        isAnulado && "opacity-70",
        estadoConfig.borderColor.replace("border", "border-l"),
        "hover:border-primary/30"
      )}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            {/* Icono tipo */}
            <div
              className={cn(
                "p-1.5 rounded-lg",
                tipoConfig.color.replace("text", "bg").replace("600", "100")
              )}
            >
              <TipoIcon tipo={pedido.tipo} className={cn("w-4 h-4", tipoConfig.color)} />
            </div>

            {/* Código */}
            <span className="font-bold text-base">{pedido.codigo}</span>

            {/* Badge estado */}
            <Badge
              variant="outline"
              className={cn(
                "text-[10px] h-5 px-1.5 gap-1 font-medium",
                estadoConfig.bgColor,
                estadoConfig.color,
                estadoConfig.borderColor
              )}
            >
              {pedido.estado === "PENDIENTE" && <Clock className="w-3 h-3" />}
              {pedido.estado === "EN_PREPARACION" && <Flame className="w-3 h-3" />}
              {pedido.estado === "ENTREGADO" && <CheckCircle2 className="w-3 h-3" />}
              {pedido.estado === "PAGADO" && <CreditCard className="w-3 h-3" />}
              {pedido.estado === "ANULADO" && <Ban className="w-3 h-3" />}
              {estadoConfig.label}
            </Badge>
          </div>

          {/* Mesa o Cliente */}
          <div className="mt-2 space-y-1">
            {pedido.tipo === "MESA" && pedido.mesaNumero && (
              <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <Armchair className="w-3.5 h-3.5" />
                <span>Mesa {pedido.mesaNumero}</span>
              </div>
            )}

            {pedido.clienteNombre && (
              <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <User className="w-3.5 h-3.5" />
                <span className="truncate">{pedido.clienteNombre}</span>
              </div>
            )}

            {pedido.clienteTelefono && (
              <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <Phone className="w-3.5 h-3.5" />
                <span>{pedido.clienteTelefono}</span>
              </div>
            )}

            {pedido.clienteDireccion && (
              <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <MapPin className="w-3.5 h-3.5" />
                <span className="truncate">{pedido.clienteDireccion}</span>
              </div>
            )}
          </div>

          {/* Info extra */}
          <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {formatHora(pedido.horaCreacion)}
            </span>
            <span className="flex items-center gap-1">
              <User className="w-3 h-3" />
              {pedido.mozoIniciales}
            </span>
            {pedido.tiempoPreparacionMinutos && (
              <span className="flex items-center gap-1">
                <Flame className="w-3 h-3" />
                {pedido.tiempoPreparacionMinutos} min
              </span>
            )}
          </div>
        </div>

        {/* Monto */}
        <div className="text-right shrink-0">
          <span
            className={cn(
              "font-bold text-lg",
              isAnulado && "line-through text-muted-foreground"
            )}
          >
            {formatMonto(pedido.total)}
          </span>
          <div className="text-xs text-muted-foreground mt-1">
            {pedido.totalItems} ítems
          </div>
          {pedido.descuento > 0 && (
            <div className="text-[10px] text-amber-600 mt-0.5">
              -{formatMonto(pedido.descuento)}
            </div>
          )}
        </div>
      </div>

      {/* Preview items */}
      {pedido.items.length > 0 && !isAnulado && (
        <div className="mt-3 pt-3 border-t border-border/50">
          <p className="text-xs text-muted-foreground line-clamp-1">
            {pedido.items
              .filter((i) => !i.anulado)
              .slice(0, 3)
              .map((i) => `${i.cantidad}x ${i.productoNombre}`)
              .join(", ")}
            {pedido.items.filter((i) => !i.anulado).length > 3 && "..."}
          </p>
        </div>
      )}

      {/* Motivo anulación */}
      {isAnulado && pedido.motivoAnulacion && (
        <div className="mt-3 pt-3 border-t border-border/50">
          <p className="text-xs text-muted-foreground">
            <span className="font-medium">Motivo:</span> {pedido.motivoAnulacion}
          </p>
        </div>
      )}

      {/* Chevron indicator */}
      <div className="absolute right-4 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity">
        <ChevronRight className="w-5 h-5 text-muted-foreground" />
      </div>
    </motion.div>
  );
}

// Timeline Marker
function TimelineMarker({ hora }: { hora: string }) {
  return (
    <div className="flex items-center gap-3 my-6">
      <div className="w-2 h-2 rounded-full bg-primary" />
      <div className="flex-1 h-px bg-border" />
      <span className="text-xs font-medium text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
        {hora}
      </span>
      <div className="flex-1 h-px bg-border" />
      <div className="w-2 h-2 rounded-full bg-primary" />
    </div>
  );
}

// Filtros Component
function FiltrosPanel({
  filtros,
  toggleTipo,
  toggleEstado,
  limpiarFiltros,
}: {
  filtros: {
    tipos: TipoPedidoHistorial[];
    estados: EstadoPedidoHistorial[];
  };
  toggleTipo: (tipo: TipoPedidoHistorial) => void;
  toggleEstado: (estado: EstadoPedidoHistorial) => void;
  limpiarFiltros: () => void;
}) {
  const [isExpanded, setIsExpanded] = useState(false);

  const todosLosTipos: TipoPedidoHistorial[] = ["MESA", "LLEVAR", "DELIVERY"];
  const todosLosEstados: EstadoPedidoHistorial[] = [
    "PENDIENTE",
    "EN_PREPARACION",
    "ENTREGADO",
    "PAGO_ADELANTADO",
    "PAGADO",
    "ANULADO",
  ];

  const hasFiltros =
    filtros.tipos.length > 0 || filtros.estados.length > 0;

  return (
    <div className="border-b border-border/50 bg-muted/30">
      {/* Toggle button */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full flex items-center justify-between px-4 py-2 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
      >
        <div className="flex items-center gap-2">
          <Filter className="w-3.5 h-3.5" />
          <span>Filtros</span>
          {hasFiltros && (
            <Badge variant="secondary" className="h-4 text-[10px] px-1">
              {filtros.tipos.length + filtros.estados.length}
            </Badge>
          )}
        </div>
        <div className="flex items-center gap-2">
          {hasFiltros && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                limpiarFiltros();
              }}
              className="text-[10px] text-primary hover:underline"
            >
              Limpiar
            </button>
          )}
          <ChevronRight
            className={cn(
              "w-4 h-4 transition-transform",
              isExpanded && "rotate-90"
            )}
          />
        </div>
      </button>

      {/* Filtros expandibles */}
      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="px-4 pb-3 space-y-3">
              {/* Tipos */}
              <div>
                <p className="text-[10px] font-medium text-muted-foreground mb-1.5 uppercase tracking-wider">
                  Tipo
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {todosLosTipos.map((tipo) => {
                    const config = TIPO_CONFIG[tipo];
                    const isActive = filtros.tipos.includes(tipo);
                    return (
                      <button
                        key={tipo}
                        onClick={() => toggleTipo(tipo)}
                        className={cn(
                          "flex items-center gap-1 px-2 py-1 rounded-md text-xs transition-all",
                          isActive
                            ? "bg-primary text-primary-foreground"
                            : "bg-muted text-muted-foreground hover:bg-muted/80"
                        )}
                      >
                        <TipoIcon tipo={tipo} className="w-3 h-3" />
                        {config.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Estados */}
              <div>
                <p className="text-[10px] font-medium text-muted-foreground mb-1.5 uppercase tracking-wider">
                  Estado
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {todosLosEstados.map((estado) => {
                    const config = ESTADO_CONFIG[estado];
                    const isActive = filtros.estados.includes(estado);
                    return (
                      <button
                        key={estado}
                        onClick={() => toggleEstado(estado)}
                        className={cn(
                          "px-2 py-1 rounded-md text-[10px] font-medium transition-all border",
                          isActive
                            ? cn(config.bgColor, config.color, config.borderColor)
                            : "bg-muted text-muted-foreground border-transparent hover:bg-muted/80"
                        )}
                      >
                        {config.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// Main Modal Component
export function HistorialTimelineModal({
  isOpen,
  onClose,
  sedeId,
}: HistorialTimelineModalProps) {
  const {
    pedidosFiltrados,
    resumen,
    loading,
    error,
    filtros,
    refetch,
    setBusqueda,
    toggleTipo,
    toggleEstado,
    limpiarFiltros,
  } = useHistorialPedidos(sedeId);

  const [pedidoSeleccionado, setPedidoSeleccionado] =
    useState<PedidoHistorialCompleto | null>(null);

  // Agrupar pedidos por hora
  const pedidosAgrupados = useMemo(() => {
    const grupos: Record<string, PedidoHistorialCompleto[]> = {};

    pedidosFiltrados.forEach((pedido) => {
      const hora = formatHora(pedido.horaCreacion);
      if (!grupos[hora]) grupos[hora] = [];
      grupos[hora].push(pedido);
    });

    return Object.entries(grupos).sort((a, b) => {
      // Ordenar por hora descendente (más reciente primero)
      return new Date(b[1][0].horaCreacion).getTime() - new Date(a[1][0].horaCreacion).getTime();
    });
  }, [pedidosFiltrados]);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50"
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className={cn(
              "fixed inset-0 sm:inset-4 md:inset-8 z-50",
              "bg-background sm:rounded-2xl sm:shadow-2xl",
              "flex flex-col overflow-hidden",
              "border-0 sm:border"
            )}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b bg-card shrink-0">
              <div className="flex items-center gap-3">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={onClose}
                  className="h-9 w-9 -ml-1"
                >
                  <X className="w-5 h-5" />
                </Button>
                <div>
                  <h2 className="font-semibold text-base flex items-center gap-2">
                    <History className="w-4 h-4 text-primary" />
                    Historial del Día
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    {new Date().toLocaleDateString("es-PE", {
                      weekday: "long",
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    })}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => refetch()}
                  disabled={loading}
                  className="h-9 w-9"
                >
                  <RefreshCw className={cn("w-4 h-4", loading && "animate-spin")} />
                </Button>
              </div>
            </div>

            {/* Resumen */}
            {resumen && (
              <div className="px-4 py-3 bg-muted/30 border-b shrink-0">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="bg-card rounded-lg p-2.5 border">
                    <div className="flex items-center gap-1.5 text-muted-foreground mb-1">
                      <TrendingUp className="w-3.5 h-3.5" />
                      <span className="text-[10px] uppercase tracking-wider font-medium">
                        Total Vendido
                      </span>
                    </div>
                    <p className="text-lg font-bold text-emerald-600">
                      {formatMonto(resumen.totalVendido)}
                    </p>
                  </div>

                  <div className="bg-card rounded-lg p-2.5 border">
                    <div className="flex items-center gap-1.5 text-muted-foreground mb-1">
                      <Receipt className="w-3.5 h-3.5" />
                      <span className="text-[10px] uppercase tracking-wider font-medium">
                        Pedidos
                      </span>
                    </div>
                    <p className="text-lg font-bold">{resumen.totalPedidos}</p>
                    <p className="text-[10px] text-muted-foreground">
                      {resumen.pedidosPagados} pagados · {resumen.pedidosAnulados} anulados
                    </p>
                  </div>

                  <div className="bg-card rounded-lg p-2.5 border">
                    <div className="flex items-center gap-1.5 text-muted-foreground mb-1">
                      <CreditCard className="w-3.5 h-3.5" />
                      <span className="text-[10px] uppercase tracking-wider font-medium">
                        Ticket Promedio
                      </span>
                    </div>
                    <p className="text-lg font-bold">
                      {formatMonto(resumen.ticketPromedio)}
                    </p>
                  </div>

                  <div className="bg-card rounded-lg p-2.5 border">
                    <div className="flex items-center gap-1.5 text-muted-foreground mb-1">
                      <AlertCircle className="w-3.5 h-3.5" />
                      <span className="text-[10px] uppercase tracking-wider font-medium">
                        Activos
                      </span>
                    </div>
                    <p className="text-lg font-bold text-amber-600">
                      {resumen.pedidosActivos}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Search */}
            <div className="px-4 py-3 border-b shrink-0">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  value={filtros.busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                  placeholder="Buscar por código, cliente, mesa..."
                  className="pl-9 h-10"
                />
                {filtros.busqueda && (
                  <button
                    onClick={() => setBusqueda("")}
                    className="absolute right-3 top-1/2 -translate-y-1/2"
                  >
                    <X className="w-4 h-4 text-muted-foreground" />
                  </button>
                )}
              </div>
            </div>

            {/* Filtros */}
            <FiltrosPanel
              filtros={filtros}
              toggleTipo={toggleTipo}
              toggleEstado={toggleEstado}
              limpiarFiltros={limpiarFiltros}
            />

            {/* Content */}
            <ScrollArea className="flex-1">
              <div className="p-4">
                {loading ? (
                  <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
                    <RefreshCw className="w-8 h-8 animate-spin mb-3" />
                    <p>Cargando historial...</p>
                  </div>
                ) : error ? (
                  <div className="flex flex-col items-center justify-center py-16 text-destructive">
                    <AlertCircle className="w-10 h-10 mb-3" />
                    <p className="text-center">{error}</p>
                    <Button variant="outline" onClick={() => refetch()} className="mt-3">
                      Reintentar
                    </Button>
                  </div>
                ) : pedidosFiltrados.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
                    <History className="w-16 h-16 opacity-30 mb-4" />
                    <p className="text-lg font-medium">Sin pedidos</p>
                    <p className="text-sm">
                      {filtros.busqueda
                        ? "No se encontraron resultados para tu búsqueda"
                        : "No hay pedidos registrados hoy"}
                    </p>
                    {(filtros.tipos.length > 0 || filtros.estados.length > 0) && (
                      <Button
                        variant="outline"
                        onClick={limpiarFiltros}
                        className="mt-3"
                      >
                        Limpiar filtros
                      </Button>
                    )}
                  </div>
                ) : (
                  <div className="space-y-2">
                    {pedidosAgrupados.map(([hora, pedidosGrupo]) => (
                      <React.Fragment key={hora}>
                        <TimelineMarker hora={hora} />
                        <div className="space-y-3">
                          {pedidosGrupo.map((pedido) => (
                            <TimelineCard
                              key={pedido.id}
                              pedido={pedido}
                              onClick={() => setPedidoSeleccionado(pedido)}
                            />
                          ))}
                        </div>
                      </React.Fragment>
                    ))}
                  </div>
                )}
              </div>
            </ScrollArea>
          </motion.div>

          {/* Detalle de pedido */}
          <HistorialPedidoDetail
            pedido={pedidoSeleccionado}
            isOpen={!!pedidoSeleccionado}
            onClose={() => setPedidoSeleccionado(null)}
          />
        </>
      )}
    </AnimatePresence>
  );
}
