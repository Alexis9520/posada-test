"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Circle,
  Clock,
  CreditCard,
  Loader2,
  Minus,
  Plus,
  Printer,
  Trash2,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { usePerformance } from "@/app/contexts/PerformanceContext";
import { useOrderDetail } from "@/hooks/useOrderDetail";
import { usePOSStore } from "@/lib/store";
import {
  MetodoPago,
  MetodoPagoDetalleRequest,
  PagoParcialResponse,
  PedidoDetalleResponse,
} from "@/app/tables/types/pedido";
import { toast } from "react-hot-toast";
import { API_URL } from "@/lib/config";
import { AdvancePaymentModal } from "./AdvancePaymentModal";

interface OrderDetailModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  pedidoId: string;
  mesaNumero?: string;
  onAddMoreItems: () => void;
  onGoToCashier?: (pedidoId: string) => void;
  onOrderUpdated?: () => void;
}

const PAYMENT_METHODS: MetodoPago[] = ["EFECTIVO", "YAPE", "PLIN", "PAGO_CONTRA_ENTREGA"];

const METHOD_LABEL: Record<MetodoPago, string> = {
  EFECTIVO: "Efectivo",
  YAPE: "Yape",
  PLIN: "Plin",
  PAGO_CONTRA_ENTREGA: "Contra entrega",
};

type ItemFilter = "TODOS" | "PENDIENTE" | "ENTREGADO";
type ViewMode = "DETALLE" | "COBRO";
type PaymentStep = 1 | 2 | 3;

const ITEM_FILTERS: Array<{ id: ItemFilter; label: string }> = [
  { id: "TODOS", label: "Todos" },
  { id: "PENDIENTE", label: "Pendientes" },
  { id: "ENTREGADO", label: "Entregados" },
];

const money = (value: number) => `S/ ${value.toFixed(2)}`;

export function OrderDetailModal({
  open,
  onOpenChange,
  pedidoId,
  mesaNumero,
  onAddMoreItems,
  onGoToCashier,
  onOrderUpdated,
}: OrderDetailModalProps) {
  const { pedido, loading, error, clearPedido, fetchPedido, markItemAsDelivered, markAllItemsAsDelivered, printPrecuenta, printSaleTicket, printOperationTicket, registerPartialPayment, registerAdvancePayment, cancelOrderItem } =
    useOrderDetail();
  const { currentUser } = usePOSStore();
  const { isPerformanceMode } = usePerformance();

  const [activeFilter, setActiveFilter] = useState<ItemFilter>("TODOS");
  const [viewMode, setViewMode] = useState<ViewMode>("DETALLE");
  const [printing, setPrinting] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const [markingItems, setMarkingItems] = useState<Set<string>>(new Set());
  const [paying, setPaying] = useState(false);
  const [isAdvancePaymentMode, setIsAdvancePaymentMode] = useState(false);
  const [advancePaymentSuccess, setAdvancePaymentSuccess] = useState(false);
  const [printingTicket, setPrintingTicket] = useState(false);
  const [isAdvancePaymentModalOpen, setIsAdvancePaymentModalOpen] = useState(false);
  const [paymentStep, setPaymentStep] = useState<PaymentStep>(1);
  const [isCancelItemModalOpen, setIsCancelItemModalOpen] = useState(false);
  const [isCancelOrderModalOpen, setIsCancelOrderModalOpen] = useState(false);
  const [selectedItemToCancel, setSelectedItemToCancel] = useState<PedidoDetalleResponse | null>(null);
  const [cancelItemQuantity, setCancelItemQuantity] = useState<string>("1");
  const [cancelReason, setCancelReason] = useState("");
  const [cancelOrderReason, setCancelOrderReason] = useState("");
  const [cancellingItem, setCancellingItem] = useState(false);
  const [cancellingOrder, setCancellingOrder] = useState(false);

  const [itemQuantities, setItemQuantities] = useState<Record<string, number>>({});
  const [paymentType, setPaymentType] = useState<"SIMPLE" | "MIXTO">("SIMPLE");
  const [simpleMethod, setSimpleMethod] = useState<MetodoPago>("EFECTIVO");
  const [simpleReceived, setSimpleReceived] = useState<string>("");

  const [mixRows, setMixRows] = useState<MetodoPagoDetalleRequest[]>([
    { metodoPago: "EFECTIVO", monto: 0, montoRecibido: 0 },
    { metodoPago: "YAPE", monto: 0 },
  ]);
  const [lastPayment, setLastPayment] = useState<{
    pago: PagoParcialResponse;
    isOrderFullyPaid: boolean;
    amountPaid: number;
  } | null>(null);

  const canManageCancellations =
    currentUser?.backendRole === "MOZO" ||
    currentUser?.backendRole === "ADMIN_SISTEMA" ||
    currentUser?.role === "waiter";

  const activeItems = useMemo(() => {
    if (!pedido) return [];
    return pedido.items.filter((item) => !item.anulado);
  }, [pedido]);

  const cancelledItems = useMemo(() => {
    if (!pedido) return [];
    return pedido.items.filter((item) => !!item.anulado);
  }, [pedido]);

  useEffect(() => {
    if (!open) {
      clearPedido();
      return;
    }

    if (!pedidoId) {
      clearPedido();
      return;
    }

    fetchPedido(pedidoId);
  }, [clearPedido, fetchPedido, open, pedidoId]);

  useEffect(() => {
    if (!open) return;
    setItemQuantities({});
    setViewMode("DETALLE");
    setPaymentStep(1);
    setPaymentType("SIMPLE");
    setSimpleMethod("EFECTIVO");
    setSimpleReceived("");
    setMixRows([
      { metodoPago: "EFECTIVO", monto: 0, montoRecibido: 0 },
      { metodoPago: "YAPE", monto: 0 },
    ]);
    setLastPayment(null);
    setIsAdvancePaymentMode(false);
    setAdvancePaymentSuccess(false);
    setIsCancelItemModalOpen(false);
    setIsCancelOrderModalOpen(false);
    setSelectedItemToCancel(null);
    setCancelItemQuantity("1");
    setCancelReason("");
    setCancelOrderReason("");
  }, [open, pedidoId]);

  useEffect(() => {
    if (!pedido) return;
    setItemQuantities((prev) => {
      const next: Record<string, number> = {};
      activeItems.forEach((item) => {
        next[item.id] = prev[item.id] ?? 0;
      });
      return next;
    });
  }, [activeItems, pedido]);

  // Verificar automáticamente si todos los items están entregados para habilitar cobro
  useEffect(() => {
    if (!pedido) return;
    
    // Solo para pedidos de tipo MESA en estado PENDIENTE
    // (cuando todos los items ya fueron entregados y esperamos transición a ENTREGADO)
    if (pedido.tipo === "MESA" && pedido.estado === "PENDIENTE") {
      const allItemsDelivered = activeItems.every(
        (item) => item.estadoCocina === "ENTREGADO"
      );
      
      // Si todos los items están entregados pero el pedido no está en estado ENTREGADO,
      // forzar un refetch para actualizar el estado
      if (allItemsDelivered) {
        fetchPedido(pedido.id);
      }
    }
  }, [activeItems, pedido, fetchPedido]);

  const filteredItems = useMemo(() => {
    if (!pedido) return [];
    return activeItems.filter((item) => {
      if (activeFilter === "TODOS") return true;
      return item.estadoCocina === activeFilter;
    });
  }, [activeFilter, activeItems, pedido]);

  const pendingItemsCount = activeItems.filter((item) => item.estadoCocina !== "ENTREGADO").length;
  
  // Items que ya están ENTREGADOS y se pueden cobrar
  const payableItems = useMemo(() => {
    if (!pedido) return [];
    return activeItems.filter(
      (item) => item.estadoCocina === "ENTREGADO" && (item.cantidadPendiente || 0) > 0
    );
  }, [activeItems, pedido]);
  
  // Items que NO están entregados (no se pueden cobrar aún)
  const notDeliveredItems = useMemo(() => {
    if (!pedido) return [];
    return activeItems.filter(
      (item) => item.estadoCocina !== "ENTREGADO" && (item.cantidadPendiente || 0) > 0
    );
  }, [activeItems, pedido]);

  // All pending items for advance payment (including not yet delivered)
  const advancePaymentItems = useMemo(() => {
    if (!pedido) return [];
    return activeItems.filter((item) => (item.cantidadPendiente || 0) > 0);
  }, [activeItems, pedido]);

  const selectedItems = useMemo(() => {
    if (!pedido) return [];
    return activeItems
      .map((item) => ({ item, qty: itemQuantities[item.id] ?? 0 }))
      .filter((entry) => entry.qty > 0);
  }, [itemQuantities, activeItems, pedido]);

  const selectedTotal = useMemo(() => {
    return selectedItems.reduce((sum, current) => sum + current.qty * current.item.productoPrecio, 0);
  }, [selectedItems]);

  const hasCashMethod = useMemo(() => mixRows.some((row) => row.metodoPago === "EFECTIVO"), [mixRows]);
  const mixNonCashTotal = useMemo(
    () => mixRows.filter((row) => row.metodoPago !== "EFECTIVO").reduce((sum, row) => sum + (Number(row.monto) || 0), 0),
    [mixRows]
  );
  const mixAutoCashAmount = useMemo(() => {
    if (!hasCashMethod) return 0;
    return Number(Math.max(0, selectedTotal - mixNonCashTotal).toFixed(2));
  }, [hasCashMethod, mixNonCashTotal, selectedTotal]);

  const resolvedMixRows = useMemo(() => {
    let cashDistributed = false;
    return mixRows.map((row) => {
      if (row.metodoPago !== "EFECTIVO") {
        return {
          ...row,
          monto: Number(row.monto) || 0,
          montoRecibido: undefined,
        };
      }

      const cashAmount = cashDistributed ? 0 : mixAutoCashAmount;
      cashDistributed = true;
      return {
        ...row,
        monto: cashAmount,
        montoRecibido: Number(row.montoRecibido ?? cashAmount) || 0,
      };
    });
  }, [mixRows, mixAutoCashAmount]);

  const mixTotal = useMemo(
    () => resolvedMixRows.reduce((sum, row) => sum + (Number(row.monto) || 0), 0),
    [resolvedMixRows]
  );
  const mixDiff = selectedTotal - mixTotal;
  const mixCashAmount = useMemo(
    () => resolvedMixRows.filter((row) => row.metodoPago === "EFECTIVO").reduce((sum, row) => sum + (Number(row.monto) || 0), 0),
    [resolvedMixRows]
  );
  const mixCashReceived = useMemo(
    () =>
      resolvedMixRows
        .filter((row) => row.metodoPago === "EFECTIVO")
        .reduce((sum, row) => sum + (Number(row.montoRecibido ?? row.monto) || 0), 0),
    [resolvedMixRows]
  );
  const mixCashChange = useMemo(() => Math.max(0, mixCashReceived - mixCashAmount), [mixCashAmount, mixCashReceived]);
  const hasAnyMixAmount = useMemo(() => resolvedMixRows.some((row) => Number(row.monto) > 0), [resolvedMixRows]);
  const hasValidMixTotals = Math.abs(mixDiff) < 0.01;
  const hasValidMixCashReceived = useMemo(
    () =>
      resolvedMixRows
        .filter((row) => row.metodoPago === "EFECTIVO" && Number(row.monto) > 0)
        .every((row) => Number(row.montoRecibido ?? row.monto) >= Number(row.monto)),
    [resolvedMixRows]
  );

  const simpleReceivedAmount = useMemo(() => {
    if (simpleMethod !== "EFECTIVO") return 0;
    return simpleReceived ? Number(simpleReceived) : selectedTotal;
  }, [selectedTotal, simpleMethod, simpleReceived]);
  const simpleChange = useMemo(() => {
    if (simpleMethod !== "EFECTIVO") return 0;
    return Math.max(0, simpleReceivedAmount - selectedTotal);
  }, [selectedTotal, simpleMethod, simpleReceivedAmount]);
  // Para mixto: el monto por metodos debe cuadrar exacto; el vuelto sale de EFECTIVO.montoRecibido
  const canContinueToConfirm =
    paymentType === "SIMPLE"
      ? simpleMethod !== "EFECTIVO" || !simpleReceived || Number(simpleReceived) >= selectedTotal
      : hasAnyMixAmount && hasValidMixTotals && hasValidMixCashReceived;

  // Validación del estado del pedido para cobro según reglas del backend
  const canOrderBePaid = useMemo(() => {
    if (!pedido) return false;
    // Para LLEVAR/DELIVERY: permite PENDIENTE o ENTREGADO
    if (pedido.tipo === "LLEVAR" || pedido.tipo === "DELIVERY") {
      return pedido.estado === "PENDIENTE" || pedido.estado === "ENTREGADO";
    }
    // Para MESA: solo permite ENTREGADO (todos los items deben estar entregados)
    return pedido.estado === "ENTREGADO";
  }, [pedido]);

  const orderPaymentBlockedReason = useMemo(() => {
    if (!pedido) return null;
    if (pedido.estado === "ENTREGADO") return null;
    if (pedido.tipo === "LLEVAR" || pedido.tipo === "DELIVERY") {
      return null; // Estos sí pueden pagar en PENDIENTE
    }
    // Es MESA y no está ENTREGADO
    const pendingCount = activeItems.filter(i => i.estadoCocina !== "ENTREGADO").length;
    return pendingCount > 0
      ? `Faltan ${pendingCount} plato(s) por entregar. El pedido debe estar ENTREGADO completo para cobrar.`
      : "El pedido debe marcarse como ENTREGADO antes de cobrar.";
  }, [activeItems, pedido]);

  const quickSelectAll = () => {
    if (!pedido) return;
    const next: Record<string, number> = {};
    // Solo seleccionar items que están ENTREGADOS
    activeItems.forEach((item) => {
      if (item.estadoCocina === "ENTREGADO" && (item.cantidadPendiente || 0) > 0) {
        next[item.id] = item.cantidadPendiente || 0;
      } else {
        next[item.id] = 0;
      }
    });
    setItemQuantities(next);
  };

  const updateQty = (item: PedidoDetalleResponse, next: number) => {
    const max = item.cantidadPendiente || 0;
    const safe = Math.max(0, Math.min(max, next));
    setItemQuantities((prev) => ({ ...prev, [item.id]: safe }));
  };

  const setMixRowAmount = (index: number, value: string) => {
    const amount = Number(value || 0);
    setMixRows((prev) =>
      prev.map((row, idx) => {
        if (idx !== index) return row;
        const safeAmount = Number.isFinite(amount) ? amount : 0;
        if (row.metodoPago === "EFECTIVO") {
          return {
            ...row,
            montoRecibido: Number(row.montoRecibido ?? 0),
          };
        }
        return {
          ...row,
          monto: safeAmount,
          montoRecibido: undefined,
        };
      })
    );
  };

  const setMixRowReceived = (index: number, value: string) => {
    const received = Number(value || 0);
    setMixRows((prev) =>
      prev.map((row, idx) => {
        if (idx !== index || row.metodoPago !== "EFECTIVO") return row;
        return {
          ...row,
          montoRecibido: Number.isFinite(received) ? received : 0,
        };
      })
    );
  };

  const setMixRowMethod = (index: number, method: MetodoPago) => {
    setMixRows((prev) => {
      const duplicate = prev.some((row, idx) => idx !== index && row.metodoPago === method);
      if (duplicate) return prev;

      return prev.map((row, idx) =>
        idx === index
          ? {
              ...row,
              metodoPago: method,
              monto: method === "EFECTIVO" ? 0 : row.monto,
              montoRecibido: method === "EFECTIVO" ? Number(row.montoRecibido ?? 0) : undefined,
            }
          : row
      );
    });
  };

  const handleQuickMixPreset = () => {
    const half = Number((selectedTotal / 2).toFixed(2));
    const rest = Number((selectedTotal - half).toFixed(2));
    setMixRows([
      { metodoPago: "EFECTIVO", monto: 0, montoRecibido: half },
      { metodoPago: "YAPE", monto: rest },
    ]);
  };

  const handlePay = async () => {
    if (!pedido) return;
    if (selectedItems.length === 0 || selectedTotal <= 0) return;

    // If advance payment mode, use that function instead
    if (isAdvancePaymentMode) {
      await handleAdvancePayment();
      return;
    }
  
    setPaying(true);
    const requestBase = {
      items: selectedItems.map(({ item, qty }) => ({ pedidoDetalleId: item.id, cantidad: qty })),
      propina: 0,
    };

    const payment =
      paymentType === "SIMPLE"
        ? await registerPartialPayment(pedido.id, {
            ...requestBase,
            metodoPago: simpleMethod,
            montoRecibido: simpleMethod === "EFECTIVO" && simpleReceived ? Number(simpleReceived) : undefined,
          })
        : await registerPartialPayment(pedido.id, {
            ...requestBase,
            metodosPago: resolvedMixRows
              .filter((row) => row.monto > 0)
              .map((row) => ({
                metodoPago: row.metodoPago,
                monto: Number(Number(row.monto).toFixed(2)),
                referencia: row.referencia,
                montoRecibido: row.metodoPago === "EFECTIVO" ? Number((row.montoRecibido ?? row.monto).toFixed(2)) : undefined,
              })),
          });

    if (payment) {
      const updatedPedido = await fetchPedido(pedido.id);
      onOrderUpdated?.();
      const pendingAfterPayment = updatedPedido?.totalPendiente ?? Math.max(0, pedido.totalPendiente - selectedTotal);
      const isOrderFullyPaid = pendingAfterPayment <= 0.009;
      setLastPayment({
        pago: payment,
        isOrderFullyPaid,
        amountPaid: selectedTotal,
      });

      const resetQuantities: Record<string, number> = {};
      (updatedPedido?.items ?? activeItems).forEach((item) => {
        if (item.anulado) return;
        resetQuantities[item.id] = 0;
      });
      setItemQuantities(resetQuantities);

      setSimpleReceived("");
      setSimpleMethod("EFECTIVO");
      setPaymentType("SIMPLE");
      setMixRows([
        { metodoPago: "EFECTIVO", monto: 0, montoRecibido: 0 },
        { metodoPago: "YAPE", monto: 0 },
      ]);
      setPaymentStep(3);
    }

    setPaying(false);
  };

  const handleAdvancePayment = async () => {
    if (!pedido) return;
    if (selectedItems.length === 0 || selectedTotal <= 0) return;

    setPaying(true);
    
    const success = paymentType === "SIMPLE"
      ? await registerAdvancePayment(pedido.id, {
          metodoPago: simpleMethod,
          montoRecibido: simpleMethod === "EFECTIVO" && simpleReceived ? Number(simpleReceived) : undefined,
        })
      : await registerAdvancePayment(pedido.id, {
          metodosPago: resolvedMixRows
            .filter((row) => row.monto > 0)
            .map((row) => ({
              metodoPago: row.metodoPago,
              monto: Number(Number(row.monto).toFixed(2)),
              referencia: row.referencia,
              montoRecibido: row.metodoPago === "EFECTIVO" ? Number((row.montoRecibido ?? row.monto).toFixed(2)) : undefined,
            })),
        });

    if (success) {
      await fetchPedido(pedido.id);
      onOrderUpdated?.();
      setAdvancePaymentSuccess(true);
      setViewMode("DETALLE");
    }

    setPaying(false);
  };

  const handlePrintLastTicket = async (type: "FINAL" | "OPERACION") => {
    if (!lastPayment) return;
    setPrintingTicket(true);
    try {
      if (type === "FINAL") {
        await printSaleTicket(lastPayment.pago.pedidoId, lastPayment.pago.pedidoCodigo);
        return;
      }

      if (!lastPayment.pago.operacionPagoId) {
        return;
      }

      await printOperationTicket(lastPayment.pago.operacionPagoId);
    } finally {
      setPrintingTicket(false);
    }
  };

  const resetAfterTicketStep = () => {
    setLastPayment(null);
    setViewMode("DETALLE");
    setPaymentStep(1);
  };

  const openCancelItemModal = (item: PedidoDetalleResponse) => {
    const pending = Math.max(0, item.cantidadPendiente || 0);
    if (pending <= 0) {
      toast.error("Este item ya no tiene cantidad pendiente por anular");
      return;
    }
    setSelectedItemToCancel(item);
    setCancelItemQuantity(String(Math.min(1, pending)));
    setCancelReason("");
    setIsCancelItemModalOpen(true);
  };

  const handleConfirmCancelItem = async () => {
    if (!pedido || !selectedItemToCancel) return;
    const qty = Number(cancelItemQuantity || 0);
    const maxQty = Math.max(0, selectedItemToCancel.cantidadPendiente || 0);
    const reason = cancelReason.trim();

    if (!Number.isFinite(qty) || qty <= 0 || qty > maxQty) {
      toast.error(`Cantidad inválida. Máximo permitido: ${maxQty}`);
      return;
    }
    if (reason.length < 8) {
      toast.error("El motivo debe tener al menos 8 caracteres");
      return;
    }

    setCancellingItem(true);
    const updatedPedido = await cancelOrderItem(pedido.id, {
      itemId: selectedItemToCancel.id,
      cantidad: qty,
      motivo: reason,
    });
    setCancellingItem(false);

    if (!updatedPedido) return;
    setIsCancelItemModalOpen(false);
    setSelectedItemToCancel(null);
    setCancelItemQuantity("1");
    setCancelReason("");
    await fetchPedido(pedido.id);
    onOrderUpdated?.();
  };

  const handleConfirmCancelOrder = async () => {
    if (!pedido) return;
    const reason = cancelOrderReason.trim();
    if (reason.length < 8) {
      toast.error("El motivo debe tener al menos 8 caracteres");
      return;
    }

    setCancellingOrder(true);
    try {
      const token = localStorage.getItem("auth_token");
      const response = await fetch(`${API_URL}/pedidos/${pedido.id}/anular`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ motivo: reason }),
      });
      if (!response.ok) {
        let message = `Error ${response.status}`;
        try {
          const errorData = await response.json();
          message = errorData?.message || errorData?.error || message;
        } catch {
          message = await response.text();
        }
        throw new Error(message || `Error ${response.status}`);
      }

      toast.success("Pedido anulado correctamente");
      setIsCancelOrderModalOpen(false);
      setCancelOrderReason("");
      onOrderUpdated?.();
      onOpenChange(false);
    } catch (err: any) {
      toast.error(err?.message || "No se pudo anular el pedido");
    } finally {
      setCancellingOrder(false);
    }
  };

  // Para confirmar el pago: mismo criterio que canContinueToConfirm
  const canPay =
    selectedTotal > 0 &&
    (paymentType === "SIMPLE"
      ? simpleMethod !== "EFECTIVO" || !simpleReceived || Number(simpleReceived) >= selectedTotal
      : hasAnyMixAmount && hasValidMixTotals && hasValidMixCashReceived);

  // Formatear hora de creación del pedido
  const horaFormateada = pedido?.horaCreacion
    ? new Date(pedido.horaCreacion).toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit", hour12: false })
    : "--:--";

  // Calcular tiempo transcurrido y estilo según duración
  const getTimeInfo = () => {
    if (!pedido?.horaCreacion) {
      return { elapsed: "--", status: "neutral", minutes: 0 };
    }
    
    const created = new Date(pedido.horaCreacion);
    const now = new Date();
    const diffMs = now.getTime() - created.getTime();
    const minutes = Math.floor(diffMs / 60000);
    
    let elapsed = "";
    if (minutes < 1) {
      elapsed = "Ahora";
    } else if (minutes < 60) {
      elapsed = `${minutes} min`;
    } else {
      const hours = Math.floor(minutes / 60);
      const mins = minutes % 60;
      elapsed = mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
    }
    
    // Determinar estado por tiempo
    let status: "fresh" | "normal" | "warning" | "urgent" = "fresh";
    if (minutes >= 45) {
      status = "urgent";
    } else if (minutes >= 30) {
      status = "warning";
    } else if (minutes >= 15) {
      status = "normal";
    }
    
    return { elapsed, status, minutes };
  };

  const timeInfo = getTimeInfo();

  // Estilos según estado del tiempo
  const timeStatusStyles = {
    fresh: {
      badge: "bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-900/40 dark:text-emerald-300 dark:border-emerald-800",
      icon: "text-emerald-500",
    },
    normal: {
      badge: "bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-900/40 dark:text-blue-300 dark:border-blue-800",
      icon: "text-blue-500",
    },
    warning: {
      badge: "bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-900/40 dark:text-amber-300 dark:border-amber-800",
      icon: "text-amber-500",
    },
    urgent: {
      badge: "bg-red-100 text-red-700 border-red-200 dark:bg-red-900/40 dark:text-red-300 dark:border-red-800",
      icon: "text-red-500",
    },
    neutral: {
      badge: "bg-muted text-muted-foreground border-border",
      icon: "text-muted-foreground",
    },
  };

  const currentStyle = timeStatusStyles[timeInfo.status];

  if (!open) return null;

  const Wrapper = isPerformanceMode ? "div" : motion.div;

  return (
    <>
      <AnimatePresence>
      {open && (
        <Wrapper
          key="order-detail-modal"
          {...(!isPerformanceMode && { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } })}
          className="fixed inset-0 z-50 bg-background flex flex-col"
        >
          <header className="shrink-0 z-40 bg-card/95 backdrop-blur border-b border-border">
            <div className="flex items-center justify-between px-4 py-3">
              {/* Izquierda: Flecha atrás + Info */}
              <div className="flex items-center gap-3">
                <Button 
                  variant="ghost" 
                  size="icon" 
                  onClick={() => onOpenChange(false)}
                  className="hover:bg-accent h-10 w-10"
                >
                  <ArrowLeft className="h-5 w-5" />
                </Button>
                <div>
                  {/* Título del pedido */}
                  <h1 className="text-lg font-bold text-foreground flex items-center gap-2">
                    Pedido {pedido?.codigo || "..."}
                    {mesaNumero ? <span className="text-orange-500">- Mesa {mesaNumero}</span> : null}
                  </h1>
                  
                  {/* Hora prominente con badge de estado */}
                  <div className="flex items-center gap-2 mt-1">
                    <div className={cn(
                      "flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-sm font-semibold",
                      currentStyle.badge
                    )}>
                      <Clock className={cn("w-4 h-4", currentStyle.icon)} />
                      <span>{horaFormateada}</span>
                      <span className="opacity-75">•</span>
                      <span>{timeInfo.elapsed}</span>
                    </div>
                    
                    <span className="text-muted-foreground text-sm">
                      👤 {pedido?.mozoNombre}
                    </span>
                  </div>
                </div>
              </div>

              {/* Derecha: Imprimir + X para cerrar */}
              <div className="flex items-center gap-1">
                <Button 
                  variant="ghost" 
                  size="icon" 
                  onClick={async () => {
                    setPrinting(true);
                    await printPrecuenta(pedidoId, pedido?.codigo);
                    setPrinting(false);
                  }} 
                  disabled={printing || loading}
                  className="hover:bg-accent"
                >
                  {printing ? <Loader2 className="h-5 w-5 animate-spin" /> : <Printer className="h-5 w-5" />}
                </Button>
                
                {/* BOTÓN X PARA CERRAR */}
                <Button 
                  variant="ghost" 
                  size="icon" 
                  onClick={() => onOpenChange(false)}
                  className="hover:bg-red-50 hover:text-red-500 ml-1"
                >
                  <X className="h-6 w-6" />
                </Button>
              </div>
            </div>
          </header>

          {/* HEADER CON RESUMEN - Solo visible en modo COBRO */}
          {viewMode === "COBRO" && (
            <div className="shrink-0 z-30 bg-card border-b border-orange-200 dark:border-orange-800 p-4 shadow-sm">
              <div className="flex justify-between items-center">
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wider font-medium">Total a cobrar</p>
                  <p className="text-3xl font-black text-orange-600">{money(selectedTotal)}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-muted-foreground uppercase tracking-wider font-medium">Items</p>
                  <p className="font-bold text-foreground text-lg">
                    {selectedItems.reduce((sum, { qty }) => sum + qty, 0)} <span className="text-muted-foreground font-normal">platos</span>
                  </p>
                </div>
              </div>
              
              {/* Indicador de paso visual */}
              <div className="flex gap-2 mt-4">
                {[1, 2, 3].map(step => (
                  <div 
                    key={step}
                    className={cn(
                      "h-1.5 flex-1 rounded-full transition-all duration-300",
                      step === paymentStep 
                        ? "bg-orange-500" 
                        : step < paymentStep 
                          ? "bg-orange-300" 
                          : "bg-muted"
                    )}
                  />
                ))}
              </div>
            </div>
          )}

          <main className={cn("flex-1 overflow-y-auto pb-64", viewMode === "COBRO" && "pt-4")}>
            <div className="p-4 space-y-4">
                {loading && !pedido ? (
                  <div className="h-60 flex items-center justify-center text-zinc-500">
                    <Loader2 className="h-8 w-8 animate-spin" />
                  </div>
                ) : error ? (
                  <div className="h-60 flex flex-col items-center justify-center text-red-500 gap-3">
                    <AlertCircle className="h-10 w-10" />
                    <p>{error}</p>
                    <Button variant="outline" onClick={() => fetchPedido(pedidoId)}>Reintentar</Button>
                  </div>
                ) : null}

                {pedido && viewMode === "DETALLE" ? (
                  <>
                    <div className="grid grid-cols-3 gap-2 text-xs">
                      <InfoTile label="Total" value={money(pedido.total)} />
                      <InfoTile label="Pagado" value={money(pedido.totalPagado)} tone="ok" />
                      <InfoTile label="Pendiente" value={money(pedido.totalPendiente)} tone="warn" />
                    </div>

                    {/* RESUMEN VISUAL DE ESTADOS */}
                    <div className="grid grid-cols-3 gap-2">
                      {(() => {
                        const items = activeItems;
                        const pendientesEntrega = items.filter(i => i.estadoCocina !== "ENTREGADO" && (i.cantidadPendiente || 0) > 0).length;
                        const entregadosSinPagar = items.filter(i => i.estadoCocina === "ENTREGADO" && (i.cantidadPendiente || 0) > 0 && (i.cantidadPagada || 0) === 0).length;
                        const parcialPagados = items.filter(i => (i.cantidadPagada || 0) > 0 && (i.cantidadPendiente || 0) > 0).length;
                        const pagadosCompletos = items.filter(i => (i.cantidadPendiente || 0) <= 0).length;

                        return (
                          <>
                            {pendientesEntrega > 0 && (
                              <div className="col-span-3 sm:col-span-1 rounded-xl border-2 border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/30 p-3 flex items-center gap-3">
                                <div className="w-10 h-10 rounded-lg bg-amber-100 dark:bg-amber-900 flex items-center justify-center text-2xl">⏳</div>
                                <div>
                                  <p className="text-2xl font-black text-amber-700 dark:text-amber-400">{pendientesEntrega}</p>
                                  <p className="text-xs text-amber-600 dark:text-amber-400 font-medium">En cocina</p>
                                </div>
                              </div>
                            )}
                            {entregadosSinPagar > 0 && (
                              <div className="col-span-3 sm:col-span-1 rounded-xl border-2 border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/30 p-3 flex items-center gap-3">
                                <div className="w-10 h-10 rounded-lg bg-emerald-100 dark:bg-emerald-900 flex items-center justify-center text-2xl">✓</div>
                                <div>
                                  <p className="text-2xl font-black text-emerald-700 dark:text-emerald-400">{entregadosSinPagar}</p>
                                  <p className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">Listos para cobrar</p>
                                </div>
                              </div>
                            )}
                            {(parcialPagados > 0 || pagadosCompletos > 0) && (
                              <div className="col-span-3 sm:col-span-1 rounded-xl border-2 border-blue-300 dark:border-blue-700 bg-blue-50 dark:bg-blue-950/30 p-3 flex items-center gap-3">
                                <div className="w-10 h-10 rounded-lg bg-blue-100 dark:bg-blue-900 flex items-center justify-center text-2xl">💰</div>
                                <div>
                                  <p className="text-2xl font-black text-blue-700 dark:text-blue-400">{parcialPagados + pagadosCompletos}</p>
                                  <p className="text-xs text-blue-600 dark:text-blue-400 font-medium">
                                    {parcialPagados > 0 ? `${parcialPagados} parcial / ` : ''}{pagadosCompletos} pagados
                                  </p>
                                </div>
                              </div>
                            )}
                          </>
                        );
                      })()}
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <h2 className="font-semibold">Items ({filteredItems.length})</h2>
                      <div className="flex items-center gap-2">
                        {pendingItemsCount > 0 ? (
                          <Button variant="outline" size="sm" onClick={async () => {
                            setMarkingAll(true);
                            const ok = await markAllItemsAsDelivered(pedidoId);
                            if (ok) {
                              await fetchPedido(pedidoId);
                              onOrderUpdated?.();
                            }
                            setMarkingAll(false);
                          }} disabled={markingAll}>
                            {markingAll ? <Loader2 className="h-4 w-4 animate-spin" /> : "Marcar todos"}
                          </Button>
                        ) : null}
                        {canManageCancellations ? (
                          <Button
                            variant="outline"
                            size="sm"
                            className="border-red-200 text-red-700 hover:bg-red-50"
                            onClick={() => setIsCancelOrderModalOpen(true)}
                            disabled={activeItems.length === 0 || cancellingOrder}
                          >
                            <Trash2 className="w-4 h-4 mr-1" />
                            Anular pedido
                          </Button>
                        ) : null}
                      </div>
                    </div>

                    <div className="flex gap-2 overflow-x-auto pb-1">
                      {ITEM_FILTERS.map((filter) => (
                        <button
                          key={filter.id}
                          type="button"
                          onClick={() => setActiveFilter(filter.id)}
                          className={cn(
                            "px-3 py-2 rounded-full border text-xs font-semibold",
                            activeFilter === filter.id ? "bg-orange-500 text-white border-orange-500" : "bg-card border-border"
                          )}
                        >
                          {filter.label}
                        </button>
                      ))}
                    </div>

                    <div className="space-y-3">
                      {filteredItems.map((item) => (
                        <ItemCard
                          key={item.id}
                          item={item}
                          isMarking={markingItems.has(item.id)}
                          canCancel={canManageCancellations}
                          onCancelItem={openCancelItemModal}
                          onMarkDelivered={async (itemId) => {
                            setMarkingItems((prev) => new Set(prev).add(itemId));
                            const ok = await markItemAsDelivered(pedidoId, itemId);
                            if (ok) {
                              await fetchPedido(pedidoId);
                              onOrderUpdated?.();
                            }
                            setMarkingItems((prev) => {
                              const next = new Set(prev);
                              next.delete(itemId);
                              return next;
                            });
                          }}
                        />
                      ))}
                    </div>

                    {cancelledItems.length > 0 ? (
                      <div className="rounded-xl border border-red-200 bg-red-50/60 p-3">
                        <p className="text-sm font-semibold text-red-800 mb-2">Items anulados ({cancelledItems.length})</p>
                        <div className="space-y-2">
                          {cancelledItems.map((item) => (
                            <div key={item.id} className="rounded-lg border border-red-200 bg-white/80 p-2">
                              <p className="text-sm font-semibold text-red-900">{item.cantidad}x {item.productoNombre}</p>
                              <p className="text-xs text-red-700 mt-0.5">Motivo: {item.motivoAnulacion || "Sin motivo"}</p>
                              <p className="text-[11px] text-red-600 mt-0.5">
                                {item.anuladoPorNombre || "Usuario"} · {item.anuladoEn ? new Date(item.anuladoEn).toLocaleString("es-PE") : "Sin fecha"}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : null}
                  </>
                ) : null}

                {pedido && viewMode === "COBRO" ? (
                  <>
                    <div className="rounded-xl border border-orange-200 dark:border-orange-800 bg-gradient-to-r from-orange-50 to-amber-50 dark:from-orange-950 dark:to-amber-950 p-3">
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-semibold">Cobro guiado</span>
                        <Badge variant="outline" className="bg-card">Paso {paymentStep}/3</Badge>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        {paymentStep === 1 && (
                          notDeliveredItems.length > 0 
                            ? `Solo platos entregados pueden cobrarse (${notDeliveredItems.length} en cocina)`
                            : "Selecciona los platos entregados para cobrar"
                        )}
                        {paymentStep === 2 && "Define metodo de pago simple o mixto"}
                        {paymentStep === 3 && "Revisa el resumen final antes de confirmar"}
                      </p>
                    </div>

                    {paymentStep === 1 ? (
                      <div className="space-y-4">
                        {/* ALERTA: Items pendientes de entrega */}
                        {notDeliveredItems.length > 0 && (
                          <div className="rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-4">
                            <div className="flex items-start gap-3">
                              <div className="w-10 h-10 rounded-full bg-amber-100 dark:bg-amber-900 flex items-center justify-center shrink-0">
                                <Clock className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                              </div>
                              <div className="flex-1">
                                <p className="font-semibold text-amber-900 dark:text-amber-300">
                                  {notDeliveredItems.length} {notDeliveredItems.length === 1 ? 'plato pendiente' : 'platos pendientes'} de entrega
                                </p>
                                <p className="text-sm text-amber-700 dark:text-amber-400 mt-1">
                                  Los platos no entregados no se pueden cobrar hasta que cocina los termine.
                                </p>
                                <Button 
                                  variant="outline" 
                                  size="sm"
                                  className="mt-3 bg-card border-amber-300 dark:border-amber-700 text-amber-700 dark:text-amber-400 hover:bg-amber-100 dark:hover:bg-amber-900/30"
                                  onClick={async () => {
                                    setMarkingAll(true);
                                    const ok = await markAllItemsAsDelivered(pedidoId);
                                    if (ok) {
                                      await fetchPedido(pedidoId);
                                      onOrderUpdated?.();
                                      toast.success("Todos los platos marcados como entregados");
                                    }
                                    setMarkingAll(false);
                                  }}
                                  disabled={markingAll}
                                >
                                  {markingAll ? (
                                    <Loader2 className="w-4 h-4 mr-1 animate-spin" />
                                  ) : (
                                    <CheckCircle2 className="w-4 h-4 mr-1" />
                                  )}
                                  Marcar todos entregados
                                </Button>
                              </div>
                            </div>
                          </div>
                        )}

                        {/* PRESETS RÁPIDOS */}
                        {payableItems.length > 0 && (
                          <div className="grid grid-cols-2 gap-2">
                            <Button 
                              variant="outline" 
                              size="sm"
                              onClick={quickSelectAll}
                              className="text-sm h-11 border-orange-300 text-orange-700 hover:bg-orange-50"
                            >
                              <CheckCircle2 className="w-4 h-4 mr-1" />
                              Todo entregado
                            </Button>
                            <Button 
                              variant="outline" 
                              size="sm"
                                  onClick={() => {
                                    const reset: Record<string, number> = {};
                                    activeItems.forEach(item => { reset[item.id] = 0; });
                                    setItemQuantities(reset);
                                  }}
                              className="text-sm h-11"
                            >
                              <Circle className="w-4 h-4 mr-1" />
                              Ninguno
                            </Button>
                          </div>
                        )}

                        {/* SECCIÓN: Items listos para cobrar (ENTREGADOS) */}
                        {payableItems.length > 0 ? (
                          <div className="space-y-3">
                            <p className="text-sm font-semibold text-foreground flex items-center gap-2">
                              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                              Listos para cobrar
                            </p>
                            
                            {payableItems.map((item) => {
                              const selected = itemQuantities[item.id] ?? 0;
                              const isFullySelected = selected === item.cantidadPendiente;
                              const isPartiallySelected = selected > 0 && !isFullySelected;
                              
                              return (
                                <div 
                                  key={item.id}
                                  onClick={() => {
                                    // Toggle selección: si tiene algo seleccionado, deselecciona todo. Si no, selecciona todo
                                    updateQty(item, selected > 0 ? 0 : (item.cantidadPendiente || 0));
                                  }}
                                  className={cn(
                                    "rounded-xl border-2 p-4 transition-all select-none cursor-pointer active:scale-[0.98]",
                                    isFullySelected 
                                      ? "border-orange-500 bg-orange-50 shadow-sm" 
                                      : isPartiallySelected
                                        ? "border-orange-300 bg-orange-50/50"
                                        : "border-border bg-card hover:border-orange-300 dark:hover:border-orange-700 hover:shadow-sm"
                                  )}
                                >
                                  {/* Header del item */}
                                  <div className="flex justify-between items-start mb-3">
                                    <div className="flex-1 pr-2">
                                      <h4 className="font-bold text-base text-foreground leading-tight">{item.productoNombre}</h4>
                                      <p className="text-sm text-muted-foreground mt-1">
                                        {money(item.productoPrecio)} c/u
                                      </p>
                                    </div>
                                    <Badge 
                                      variant={isFullySelected ? "default" : "outline"} 
                                      className={cn(
                                        "text-sm px-3 py-1.5 h-auto pointer-events-none",
                                        isFullySelected && "bg-orange-500"
                                      )}
                                    >
                                      {isFullySelected ? (
                                        <><Check className="w-3.5 h-3.5 mr-1" /> Todo</>
                                      ) : selected > 0 ? (
                                        `${selected}/${item.cantidadPendiente}`
                                      ) : (
                                        `${item.cantidadPendiente} pend.`
                                      )}
                                    </Badge>
                                  </div>

                                  {/* Info de montos */}
                                  <div className="flex justify-between items-center mb-3 text-sm">
                                    <span className="text-muted-foreground">Pendiente:</span>
                                    <span className="font-bold text-orange-600 text-lg">{money(item.subtotalPendiente)}</span>
                                  </div>

                                  {/* Barra de progreso visual */}
                                  <div className="h-2.5 bg-muted rounded-full overflow-hidden">
                                    <div 
                                      className={cn(
                                        "h-full rounded-full transition-all duration-300",
                                        isFullySelected ? "bg-orange-500" : "bg-orange-400"
                                      )}
                                      style={{ width: `${(selected / (item.cantidadPendiente || 1)) * 100}%` }}
                                    />
                                  </div>

                                  {/* Controles de cantidad (aparecen cuando hay selección) */}
                                  {selected > 0 && (
                                    <div 
                                      className="flex items-center justify-center gap-6 mt-4 pt-4 border-t border-orange-200 cursor-default"
                                      onClick={(e) => e.stopPropagation()}
                                    >
                                      <button 
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          updateQty(item, Math.max(0, selected - 1));
                                        }}
                                        className="w-12 h-12 rounded-full bg-muted hover:bg-muted/80 flex items-center justify-center text-muted-foreground active:scale-95 transition-transform"
                                      >
                                        <Minus className="w-5 h-5" />
                                      </button>
                                      <span className="text-2xl font-bold w-16 text-center">{selected}</span>
                                      <button 
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          updateQty(item, Math.min(item.cantidadPendiente || 0, selected + 1));
                                        }}
                                        className="w-12 h-12 rounded-full bg-orange-500 hover:bg-orange-600 flex items-center justify-center text-white active:scale-95 transition-transform"
                                      >
                                        <Plus className="w-5 h-5" />
                                      </button>
                                    </div>
                                  )}
                                  
                                  {/* Texto hint */}
                                  {selected === 0 && (
                                    <p className="text-center text-sm text-orange-600 mt-3 font-medium">
                                      Toca para seleccionar
                                    </p>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        ) : (
                          /* No hay items entregados para cobrar */
                          notDeliveredItems.length === 0 && (
                            <div className="rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 p-6 text-center">
                              <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto mb-2" />
                              <p className="font-semibold text-emerald-900 dark:text-emerald-300">Todo cobrado</p>
                              <p className="text-sm text-emerald-700 dark:text-emerald-400 mt-1">
                                Este pedido ya no tiene items pendientes de cobro.
                              </p>
                            </div>
                          )
                        )}

                        {/* SECCIÓN: Items NO entregados (bloqueados) */}
                        {notDeliveredItems.length > 0 && (
                          <div className="space-y-3 pt-4 border-t border-border">
                            <p className="text-sm font-semibold text-muted-foreground flex items-center gap-2">
                              <Clock className="w-4 h-4" />
                              En cocina (no disponibles para cobro)
                            </p>
                            
                            {notDeliveredItems.map((item) => (
                              <div
                                key={item.id}
                                className="rounded-xl border border-border bg-muted p-4 opacity-70"
                              >
                                <div className="flex justify-between items-start mb-2">
                                  <div className="flex-1 pr-2">
                                    <h4 className="font-semibold text-base text-muted-foreground">{item.productoNombre}</h4>
                                    <p className="text-sm text-muted-foreground/70 mt-1">
                                      {money(item.productoPrecio)} c/u
                                    </p>
                                  </div>
                                  <Badge variant="outline" className="bg-card text-muted-foreground">
                                    {item.estadoCocina === "PENDIENTE" ? "⏳ Pendiente" : "👨‍🍳 En preparación"}
                                  </Badge>
                                </div>
                                
                                <div className="flex justify-between items-center text-sm">
                                  <span className="text-zinc-400">
                                    {item.cantidad} unidad{item.cantidad > 1 ? 'es' : ''} - {money(item.subtotalPendiente)}
                                  </span>
                                  <span className="text-xs text-amber-600 font-medium bg-amber-100 px-2 py-1 rounded-full">
                                    Esperando entrega
                                  </span>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ) : null}

{paymentStep === 2 ? (
                      <div className="rounded-xl border border-border bg-card p-3 space-y-3">
                        <div className="grid grid-cols-2 gap-2">
                          <Button variant={paymentType === "SIMPLE" ? "default" : "outline"} onClick={() => setPaymentType("SIMPLE")}>
                            Simple
                          </Button>
                          <Button
                            variant={paymentType === "MIXTO" ? "default" : "outline"}
                            onClick={() => {
                              setPaymentType("MIXTO");
                              handleQuickMixPreset();
                            }}
                          >
                            Mixto rapido
                          </Button>
                        </div>

                        {paymentType === "SIMPLE" ? (
                          <>
                            <div className="grid grid-cols-2 gap-2">
                              {PAYMENT_METHODS.map((method) => (
                                <button
                                  key={method}
                                  type="button"
                                  onClick={() => setSimpleMethod(method)}
                                  className={cn(
                                    "h-10 rounded-lg border text-sm font-semibold",
                                    simpleMethod === method ? "bg-orange-500 text-white border-orange-500" : "bg-card border-border"
                                  )}
                                >
                                  {METHOD_LABEL[method]}
                                </button>
                              ))}
                            </div>
                            {simpleMethod === "EFECTIVO" ? (
                              <div className="space-y-3">
                                {/* Input de monto recibido */}
                                <div>
                                  <p className="text-xs text-muted-foreground mb-1">Monto recibido</p>
                                  <div className="relative">
                                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground font-bold">S/</span>
                                    <input
                                      type="number"
                                      inputMode="decimal"
                                      className="w-full h-12 pl-10 pr-3 rounded-lg border border-input bg-background text-lg font-semibold"
                                      value={simpleReceived}
                                      onChange={(event) => setSimpleReceived(event.target.value)}
                                      placeholder={`${selectedTotal.toFixed(2)}`}
                                    />
                                  </div>
                                </div>

                                {/* BOTONES DE BILLETES RÁPIDOS */}
                                <div className="grid grid-cols-5 gap-2">
                                  {[10, 20, 50, 100, 200].map((bill) => {
                                    const isSelected = Number(simpleReceived) === bill;
                                    return (
                                      <button
                                        key={bill}
                                        type="button"
                                        onClick={() => setSimpleReceived(bill.toString())}
                                        className={cn(
                                          "py-3 px-1 rounded-xl border-2 text-sm font-bold transition-all active:scale-95",
                                          isSelected
                                            ? "bg-emerald-500 text-white border-emerald-500 shadow-lg"
                                            : "bg-card border-border text-foreground hover:border-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950"
                                        )}
                                      >
                                        {bill}
                                      </button>
                                    );
                                  })}
                                </div>

                                {/* VUELTO CALCULADO AUTOMÁTICO */}
                                {Number(simpleReceived) > selectedTotal && (
                                  <div className="rounded-xl bg-emerald-500 text-white p-4 text-center shadow-lg animate-in fade-in slide-in-from-top-2">
                                    <p className="text-xs uppercase tracking-wider font-semibold opacity-90">Vuelto a dar</p>
                                    <p className="text-5xl font-black mt-1">
                                      {money(Number(simpleReceived) - selectedTotal)}
                                    </p>
                                    <p className="text-sm mt-1 opacity-80">
                                      De S/ {simpleReceived} - {money(selectedTotal)}
                                    </p>
                                  </div>
                                )}

                                {Number(simpleReceived) === selectedTotal && Number(simpleReceived) > 0 && (
                                  <div className="rounded-xl bg-emerald-100 border-2 border-emerald-300 p-4 text-center">
                                    <p className="text-2xl font-bold text-emerald-700">✓ Pago exacto</p>
                                  </div>
                                )}

                                {Number(simpleReceived) > 0 && Number(simpleReceived) < selectedTotal && (
                                  <div className="rounded-xl bg-amber-100 border-2 border-amber-300 p-3 text-center">
                                    <p className="text-sm text-amber-800">
                                      Faltan: <span className="font-bold text-lg">{money(selectedTotal - Number(simpleReceived))}</span>
                                    </p>
                                  </div>
                                )}
                              </div>
                            ) : null}
                          </>
                        ) : (
                          <div className="space-y-4">
                            {/* RESUMEN CLARO DEL MIXTO */}
                            <div className="rounded-xl border-2 border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/30 p-4">
                              <div className="flex justify-between items-center mb-3 pb-3 border-b border-blue-200 dark:border-blue-800">
                                <span className="text-sm text-blue-700 dark:text-blue-400 font-medium">Total a pagar:</span>
                                <span className="text-2xl font-black text-blue-900 dark:text-blue-200">{money(selectedTotal)}</span>
                              </div>
                              
                              <div className="flex justify-between items-center mb-3">
                                <span className="text-sm text-blue-700 dark:text-blue-400">Total ingresado:</span>
                                <span className={cn(
                                  "text-xl font-bold",
                                  hasValidMixTotals ? "text-blue-900 dark:text-blue-300" : "text-amber-600"
                                )}>
                                  {money(mixTotal)}
                                </span>
                              </div>

                              {/* ESTADO DEL PAGO */}
                              {mixTotal === 0 ? (
                                <div className="rounded-lg bg-card border border-blue-200 dark:border-blue-800 p-3 text-center">
                                  <p className="text-sm text-blue-600 dark:text-blue-400">Ingresa los montos por método de pago</p>
                                </div>
                              ) : hasValidMixTotals && hasValidMixCashReceived ? (
                                <div className="rounded-lg bg-emerald-100 dark:bg-emerald-900/30 border-2 border-emerald-300 dark:border-emerald-700 p-3 text-center">
                                  <p className="text-lg font-bold text-emerald-700 dark:text-emerald-300">✓ Montos correctos</p>
                                  <p className="text-xs text-emerald-600 dark:text-emerald-400 mt-1">El pago está completo</p>
                                </div>
                              ) : !hasValidMixCashReceived ? (
                                <div className="rounded-lg bg-amber-50 dark:bg-amber-900/30 border-2 border-amber-300 dark:border-amber-700 p-3">
                                  <div className="flex items-center gap-2">
                                    <AlertCircle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
                                    <div>
                                      <p className="font-bold text-amber-800 dark:text-amber-300">Efectivo recibido insuficiente</p>
                                      <p className="text-xs text-amber-600 dark:text-amber-400">Recibido debe ser mayor o igual al monto en efectivo</p>
                                    </div>
                                  </div>
                                </div>
                              ) : mixDiff > 0 ? (
                                <div className="rounded-lg bg-amber-50 dark:bg-amber-900/30 border-2 border-amber-300 dark:border-amber-700 p-3">
                                  <div className="flex items-center gap-2">
                                    <AlertCircle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
                                    <div>
                                      <p className="font-bold text-amber-800 dark:text-amber-300">Falta: {money(mixDiff)}</p>
                                      <p className="text-xs text-amber-600 dark:text-amber-400">El cliente debe pagar {money(mixDiff)} más</p>
                                    </div>
                                  </div>
                                </div>
                              ) : (
                                <div className="rounded-lg bg-amber-50 dark:bg-amber-900/30 border-2 border-amber-300 dark:border-amber-700 p-3">
                                  <div className="flex items-center gap-2">
                                    <AlertCircle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
                                    <div>
                                      <p className="font-bold text-amber-800 dark:text-amber-300">Excede: {money(Math.abs(mixDiff))}</p>
                                      <p className="text-xs text-amber-600 dark:text-amber-400">Ajusta los montos para cuadrar exacto</p>
                                    </div>
                                  </div>
                                </div>
                              )}

                              {mixCashChange > 0.009 && (
                                <div className="rounded-lg bg-emerald-500 text-white p-4 text-center shadow-lg mt-3">
                                  <p className="text-xs uppercase tracking-wider font-semibold opacity-90">Vuelto a dar</p>
                                  <p className="text-4xl font-black mt-1">{money(mixCashChange)}</p>
                                  <p className="text-sm mt-1 opacity-80">Calculado desde efectivo recibido</p>
                                </div>
                              )}
                            </div>

                            {/* BOTONES DE MÉTODOS */}
                            <div className="space-y-3">
                              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Métodos de pago</p>
                              
                              {mixRows.map((row, index) => {
                                const resolvedRow = resolvedMixRows[index];
                                const selectedElsewhere = mixRows
                                  .filter((_, idx) => idx !== index)
                                  .map((item) => item.metodoPago);

                                return (
                                  <div
                                    key={`${row.metodoPago}-${index}`}
                                    className="rounded-xl border border-border bg-card p-3 space-y-2"
                                  >
                                    <div className="flex items-center gap-2">
                                      <select
                                        className="flex-1 h-11 rounded-lg border border-input px-3 bg-background"
                                        value={row.metodoPago}
                                        onChange={(event) => setMixRowMethod(index, event.target.value as MetodoPago)}
                                      >
                                        {PAYMENT_METHODS.map((method) => (
                                          <option key={method} value={method} disabled={selectedElsewhere.includes(method)}>
                                            {METHOD_LABEL[method]}
                                          </option>
                                        ))}
                                      </select>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          if (mixRows.length > 1) {
                                            setMixRows((prev) => prev.filter((_, i) => i !== index));
                                          }
                                        }}
                                        disabled={mixRows.length <= 1}
                                        className="h-11 w-11 rounded-lg border border-red-200 dark:border-red-800 text-red-500 hover:bg-red-50 dark:hover:bg-red-950 disabled:opacity-30"
                                      >
                                        ×
                                      </button>
                                    </div>

                                    {row.metodoPago === "EFECTIVO" ? (
                                      <div className="space-y-2">
                                        <div className="rounded-lg border border-dashed border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/20 px-3 py-2 text-sm flex items-center justify-between">
                                          <span className="text-emerald-700 dark:text-emerald-300">Monto efectivo auto</span>
                                          <span className="font-black text-emerald-700 dark:text-emerald-300">{money(resolvedRow?.monto || 0)}</span>
                                        </div>
                                        <div className="relative">
                                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground font-bold">S/</span>
                                          <input
                                            type="number"
                                            inputMode="decimal"
                                            className="w-full h-12 pl-10 pr-3 rounded-lg border border-input bg-background text-lg font-semibold"
                                            value={(row.montoRecibido ?? resolvedRow?.monto ?? 0) || ""}
                                            onChange={(event) => setMixRowReceived(index, event.target.value)}
                                            placeholder="Recibido"
                                          />
                                        </div>
                                      </div>
                                    ) : (
                                      <div className="relative">
                                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground font-bold">S/</span>
                                        <input
                                          type="number"
                                          inputMode="decimal"
                                          className="w-full h-12 pl-10 pr-3 rounded-lg border border-input bg-background text-lg font-semibold"
                                          value={row.monto || ""}
                                          onChange={(event) => setMixRowAmount(index, event.target.value)}
                                          placeholder="Monto"
                                        />
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                              
                              {/* Botón agregar método */}
                              <Button 
                                variant="outline" 
                                size="sm"
                                onClick={() => {
                                  setMixRows((prev) => {
                                    const used = new Set(prev.map((row) => row.metodoPago));
                                    const nextMethod = PAYMENT_METHODS.find((method) => !used.has(method));
                                    if (!nextMethod) return prev;
                                    return [
                                      ...prev,
                                      {
                                        metodoPago: nextMethod,
                                        monto: 0,
                                        montoRecibido: nextMethod === "EFECTIVO" ? 0 : undefined,
                                      },
                                    ];
                                  });
                                }}
                                className="w-full"
                                disabled={mixRows.length >= PAYMENT_METHODS.length}
                              >
                                + Agregar otro método
                              </Button>
                            </div>
                          </div>
                        )}
                      </div>
                    ) : null}

{paymentStep === 3 ? (
                      <div className="space-y-3">
                        {lastPayment ? (
                          <div className="rounded-xl border-2 border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/30 p-4 text-center">
                            <p className="text-xs uppercase tracking-wider text-emerald-700 dark:text-emerald-300 font-semibold">Cobro registrado</p>
                            <p className="text-3xl font-black text-emerald-700 dark:text-emerald-300 mt-1">{money(lastPayment.amountPaid)}</p>
                            <p className="text-sm text-emerald-700/80 dark:text-emerald-300/80 mt-2">
                              {lastPayment.isOrderFullyPaid
                                ? "El pedido quedó pagado completo. Puedes imprimir solo este último cobro o el ticket final completo."
                                : "Pago parcial registrado. Puedes imprimir comprobante de esta operación."}
                            </p>
                          </div>
                        ) : (
                          <>
                            <div className="rounded-xl border border-orange-200 dark:border-orange-800 bg-gradient-to-br from-orange-100 via-amber-50 to-white dark:from-orange-950 dark:via-amber-950 dark:to-background p-3">
                              <p className="text-xs uppercase tracking-wider text-orange-700 dark:text-orange-400 font-semibold">Resumen</p>
                              <p className="text-xl font-black text-foreground mt-1">{money(selectedTotal)}</p>
                              <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
                                <div className="rounded-lg bg-card/80 p-2 border border-orange-100 dark:border-orange-900">
                                  <p className="text-muted-foreground">Items</p>
                                  <p className="font-semibold">{selectedItems.length} seleccionados</p>
                                </div>
                                <div className="rounded-lg bg-card/80 p-2 border border-orange-100 dark:border-orange-900">
                                  <p className="text-muted-foreground">Modo</p>
                                  <p className="font-semibold">{paymentType === "SIMPLE" ? "Simple" : "Mixto"}</p>
                                </div>
                              </div>
                            </div>

                            <div className="rounded-xl border border-border bg-card p-3">
                              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Detalle de items</p>
                              <div className="space-y-2">
                                {selectedItems.map(({ item, qty }) => (
                                  <div key={item.id} className="flex items-center justify-between text-sm">
                                    <span className="font-medium">
                                      {qty}x {item.productoNombre}
                                    </span>
                                    <span className="font-semibold">{money(qty * item.productoPrecio)}</span>
                                  </div>
                                ))}
                              </div>
                            </div>

                            <div className="rounded-xl border border-border bg-card p-3">
                              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Metodos de pago</p>
                              {paymentType === "SIMPLE" ? (
                                <div className="space-y-1 text-sm">
                                  <div className="flex items-center justify-between">
                                    <span>{METHOD_LABEL[simpleMethod]}</span>
                                    <span className="font-semibold">{money(selectedTotal)}</span>
                                  </div>
                                  {simpleMethod === "EFECTIVO" ? (
                                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                                      <span>Vuelto estimado</span>
                                      <span>{money(simpleChange)}</span>
                                    </div>
                                  ) : null}
                                </div>
                              ) : (
                                <div className="space-y-2">
                                  {resolvedMixRows
                                    .filter((row) => row.monto > 0)
                                    .map((row, idx) => (
                                      <div key={`${row.metodoPago}-summary-${idx}`} className="flex items-center justify-between">
                                        <span>{METHOD_LABEL[row.metodoPago]}</span>
                                        <span className="font-semibold">{money(row.monto)}</span>
                                      </div>
                                    ))}
                                  {mixCashChange > 0.009 && (
                                    <div className="flex items-center justify-between pt-2 border-t border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400">
                                      <span className="font-medium">Vuelto a dar</span>
                                      <span className="font-black text-lg">{money(mixCashChange)}</span>
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          </>
                        )}
                      </div>
                    ) : null}
                  </>
                ) : null}
              </div>
          </main>

          {/* BOTONES DE ACCIÓN - MÁS GRANDES PARA TÁCTIL */}
          <div className="fixed bottom-0 left-0 right-0 border-t border-border bg-card/95 backdrop-blur p-4 safe-area-pb">
            {viewMode === "DETALLE" ? (
              <div className="space-y-3">
                {/* Alerta de bloqueo si no se puede cobrar */}
                {!canOrderBePaid && orderPaymentBlockedReason && (
                  <div className="rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-3 text-sm text-amber-800 dark:text-amber-300">
                    <div className="flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-amber-600 dark:text-amber-400" />
                      <p>{orderPaymentBlockedReason}</p>
                    </div>
                  </div>
                )}
                
                <div className="grid grid-cols-2 gap-3">
                  <Button 
                    variant="outline" 
                    className="h-14 text-base font-semibold"
                    onClick={() => {
                      onOpenChange(false);
                      onAddMoreItems();
                    }} 
                    disabled={loading}
                  >
                    <Plus className="w-5 h-5 mr-2" />
                    Agregar
                  </Button>
                  {pedido?.estado !== "PAGO_ADELANTADO" ? (
                    <div className="grid grid-cols-2 gap-2">
                      <Button
                        className="h-14 text-base font-bold bg-orange-600 hover:bg-orange-700 disabled:bg-muted disabled:text-muted-foreground"
                        onClick={() => {
                          setIsAdvancePaymentMode(false);
                          setLastPayment(null);
                          setViewMode("COBRO");
                          setPaymentStep(1);
                        }}
                        disabled={!pedido || pedido.totalPendiente <= 0 || !canOrderBePaid}
                      >
                        <CreditCard className="w-5 h-5 mr-2" />
                        Cobrar
                      </Button>
                      <Button
                        variant="outline"
                        className="h-14 text-base font-semibold border-amber-500 text-amber-700 hover:bg-amber-50"
                        onClick={() => setIsAdvancePaymentModalOpen(true)}
                        disabled={!pedido || pedido.totalPendiente <= 0}
                      >
                        <CreditCard className="w-5 h-5 mr-2" />
                        Pago Adelantado
                      </Button>
                    </div>
                  ) : (
                    <Button
                      className="h-14 text-base font-bold bg-emerald-600 hover:bg-emerald-700"
                      onClick={() => {
                        // Cerrar cuenta - call /cerrar-cuenta endpoint
                        void (async () => {
                          try {
                            const token = localStorage.getItem("auth_token");
                            const response = await fetch(`${API_URL}/pedidos/${pedido.id}/cerrar-cuenta`, {
                              method: "POST",
                              headers: { "Authorization": `Bearer ${token}`, "Content-Type": "application/json" }
                            });
                            if (response.ok) {
                              toast.success("Cuenta cerrada correctamente");
                              onOpenChange(false);
                              onOrderUpdated?.();
                            } else {
                              toast.error("Error al cerrar cuenta");
                            }
                          } catch (e) {
                            toast.error("Error al cerrar cuenta");
                          }
                        })();
                      }}
                    >
                      <CreditCard className="w-5 h-5 mr-2" />
                      Cerrar Cuenta
                    </Button>
                  )}
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {lastPayment ? (
                  lastPayment.isOrderFullyPaid ? (
                    <div className="space-y-2">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <Button
                          variant="outline"
                          className="h-12 text-sm font-semibold"
                          disabled={printingTicket || !lastPayment.pago.operacionPagoId}
                          onClick={() => handlePrintLastTicket("OPERACION")}
                        >
                          {printingTicket ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Printer className="h-4 w-4 mr-2" />}
                          Imprimir últimos items
                        </Button>
                        <Button
                          className="h-12 text-sm font-bold bg-emerald-600 hover:bg-emerald-700"
                          disabled={printingTicket}
                          onClick={() => handlePrintLastTicket("FINAL")}
                        >
                          {printingTicket ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Printer className="h-4 w-4 mr-2" />}
                          Imprimir ticket final
                        </Button>
                      </div>
                      <Button
                        variant="outline"
                        className="w-full h-12 text-sm"
                        onClick={resetAfterTicketStep}
                      >
                        Listo
                      </Button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-3">
                      <Button
                        variant="outline"
                        className="h-14 text-base"
                        onClick={resetAfterTicketStep}
                      >
                        Listo
                      </Button>
                      <Button
                        className="h-14 text-base font-bold bg-emerald-600 hover:bg-emerald-700"
                        disabled={printingTicket || !lastPayment.pago.operacionPagoId}
                        onClick={() => handlePrintLastTicket("OPERACION")}
                      >
                        {printingTicket ? (
                          <Loader2 className="h-5 w-5 animate-spin mr-2" />
                        ) : (
                          <Printer className="h-5 w-5 mr-2" />
                        )}
                        Imprimir comprobante
                      </Button>
                    </div>
                  )
                ) : (
                  <div className="grid grid-cols-2 gap-3">
                    {paymentStep === 1 ? (
                      <Button
                        variant="outline"
                        className="h-14 text-base"
                        onClick={() => setViewMode("DETALLE")}
                      >
                        Cancelar
                      </Button>
                    ) : (
                      <Button
                        variant="outline"
                        className="h-14 text-base"
                        onClick={() => setPaymentStep((prev) => (Math.max(1, prev - 1) as PaymentStep))}
                      >
                        ← Atrás
                      </Button>
                    )}

                    {paymentStep < 3 ? (
                      <Button
                        className="h-14 text-base font-bold bg-orange-600 hover:bg-orange-700"
                        disabled={
                          paymentStep === 1
                            ? selectedTotal <= 0
                            : selectedTotal <= 0 || !canContinueToConfirm
                        }
                        onClick={() => setPaymentStep((prev) => (Math.min(3, prev + 1) as PaymentStep))}
                      >
                        {paymentStep === 1 ? "Continuar →" : "Revisar →"}
                      </Button>
                    ) : (
                      <Button
                        className="h-14 text-base font-bold bg-emerald-600 hover:bg-emerald-700"
                        disabled={!canPay || paying}
                        onClick={handlePay}
                      >
                        {paying ? (
                          <Loader2 className="h-5 w-5 animate-spin mr-2" />
                        ) : (
                          <CheckCircle2 className="h-5 w-5 mr-2" />
                        )}
                        Confirmar {money(selectedTotal)}
                      </Button>
                    )}
                  </div>
                )}
              </div>
            )}

            {onGoToCashier ? (
              <Button 
                variant="ghost" 
                className="w-full mt-3 text-sm text-zinc-500" 
                onClick={() => onGoToCashier(pedidoId)}
              >
                Ir a caja completa →
              </Button>
            ) : null}
          </div>
        </Wrapper>
      )}
    </AnimatePresence>

    <AnimatePresence>
      {isCancelItemModalOpen && selectedItemToCancel ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[60] bg-black/40 flex items-end sm:items-center justify-center"
        >
          <motion.div
            initial={{ y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 24, opacity: 0 }}
            className="w-full sm:max-w-md bg-card border-t sm:border rounded-t-2xl sm:rounded-2xl p-4 space-y-3"
          >
            <h3 className="text-base font-bold text-foreground">Eliminar item del pedido</h3>
            <p className="text-sm text-muted-foreground">
              {selectedItemToCancel.productoNombre} · pendiente: {selectedItemToCancel.cantidadPendiente}
            </p>

            <div>
              <label className="text-xs font-semibold text-muted-foreground">Cantidad a eliminar</label>
              <input
                type="number"
                min={1}
                max={Math.max(1, selectedItemToCancel.cantidadPendiente || 1)}
                value={cancelItemQuantity}
                onChange={(event) => setCancelItemQuantity(event.target.value)}
                className="w-full mt-1 h-11 rounded-lg border border-border px-3 bg-background"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-muted-foreground">Motivo (mínimo 8 caracteres)</label>
              <textarea
                value={cancelReason}
                onChange={(event) => setCancelReason(event.target.value)}
                rows={3}
                className="w-full mt-1 rounded-lg border border-border px-3 py-2 bg-background"
                placeholder="Ej: Cliente cambio de pedido"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <Button
                variant="outline"
                onClick={() => {
                  setIsCancelItemModalOpen(false);
                  setSelectedItemToCancel(null);
                }}
                disabled={cancellingItem}
              >
                Cancelar
              </Button>
              <Button
                className="bg-red-600 hover:bg-red-700"
                onClick={handleConfirmCancelItem}
                disabled={cancellingItem}
              >
                {cancellingItem ? <Loader2 className="w-4 h-4 animate-spin" /> : "Confirmar"}
              </Button>
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>

    <AnimatePresence>
      {isCancelOrderModalOpen ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[60] bg-black/40 flex items-end sm:items-center justify-center"
        >
          <motion.div
            initial={{ y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 24, opacity: 0 }}
            className="w-full sm:max-w-md bg-card border-t sm:border rounded-t-2xl sm:rounded-2xl p-4 space-y-3"
          >
            <h3 className="text-base font-bold text-foreground">Anular pedido completo</h3>
            <p className="text-sm text-muted-foreground">
              Esta acción anulará todos los items del pedido y quedará auditada.
            </p>
            <div>
              <label className="text-xs font-semibold text-muted-foreground">Motivo (mínimo 8 caracteres)</label>
              <textarea
                value={cancelOrderReason}
                onChange={(event) => setCancelOrderReason(event.target.value)}
                rows={3}
                className="w-full mt-1 rounded-lg border border-border px-3 py-2 bg-background"
                placeholder="Ej: Cliente se retiró del local"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Button
                variant="outline"
                onClick={() => setIsCancelOrderModalOpen(false)}
                disabled={cancellingOrder}
              >
                Cancelar
              </Button>
              <Button
                className="bg-red-600 hover:bg-red-700"
                onClick={handleConfirmCancelOrder}
                disabled={cancellingOrder}
              >
                {cancellingOrder ? <Loader2 className="w-4 h-4 animate-spin" /> : "Anular pedido"}
              </Button>
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>

    {/* Modal de Pago Adelantado separado */}
    <AdvancePaymentModal
      pedido={pedido}
      isOpen={isAdvancePaymentModalOpen}
      onClose={() => setIsAdvancePaymentModalOpen(false)}
      onSuccess={() => {
        if (pedido) {
          fetchPedido(pedido.id);
        }
        onOrderUpdated?.();
        toast.success("Pago adelantado registrado correctamente");
      }}
    />
    </>
  );
}

function InfoTile({ label, value, tone = "base" }: { label: string; value: string; tone?: "base" | "ok" | "warn" }) {
  return (
    <div
      className={cn(
        "rounded-lg border p-2",
        tone === "ok" && "border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30",
        tone === "warn" && "border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30",
        tone === "base" && "border-border bg-card"
      )}
    >
      <p className="text-[11px] text-muted-foreground">{label}</p>
      <p className="font-semibold text-sm text-foreground">{value}</p>
    </div>
  );
}

function ItemCard({
  item,
  onMarkDelivered,
  isMarking,
  canCancel,
  onCancelItem,
}: {
  item: PedidoDetalleResponse;
  onMarkDelivered: (itemId: string) => void;
  isMarking: boolean;
  canCancel: boolean;
  onCancelItem: (item: PedidoDetalleResponse) => void;
}) {
  const isEntregado = item.estadoCocina === "ENTREGADO";
  const cantidadPagada = item.cantidadPagada || 0;
  const cantidadPendientePago = item.cantidadPendiente || 0;
  
  // Determinar el estado visual principal
  const getEstadoVisual = () => {
    if (cantidadPendientePago <= 0) return "PAGADO_COMPLETO";
    if (cantidadPagada > 0) return "PARCIAL";
    if (isEntregado) return "ENTREGADO_SIN_PAGAR";
    return "PENDIENTE_ENTREGA";
  };
  
  const estadoVisual = getEstadoVisual();
  
  // Configuración visual según estado
  const config = {
    PENDIENTE_ENTREGA: {
      cardBg: "bg-amber-50 dark:bg-amber-950/30",
      cardBorder: "border-amber-300 dark:border-amber-800",
      iconBg: "bg-amber-100 dark:bg-amber-900",
      iconColor: "text-amber-600 dark:text-amber-400",
      estadoTexto: "⏳ En cocina",
      estadoColor: "text-amber-700 dark:text-amber-300 bg-amber-100 dark:bg-amber-900/50 border-amber-200 dark:border-amber-800",
      descripcion: "Pendiente de entrega",
      opacity: "opacity-90",
    },
    ENTREGADO_SIN_PAGAR: {
      cardBg: "bg-emerald-50/50 dark:bg-emerald-950/20",
      cardBorder: "border-emerald-300 dark:border-emerald-800",
      iconBg: "bg-emerald-500",
      iconColor: "text-white",
      estadoTexto: "✓ Entregado",
      estadoColor: "text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-900/50 border-emerald-200 dark:border-emerald-800",
      descripcion: "Listo para cobrar",
      opacity: "opacity-100",
    },
    PARCIAL: {
      cardBg: "bg-blue-50 dark:bg-blue-950/30",
      cardBorder: "border-blue-300 dark:border-blue-800",
      iconBg: "bg-blue-500",
      iconColor: "text-white",
      estadoTexto: "💰 Parcial",
      estadoColor: "text-blue-700 dark:text-blue-300 bg-blue-100 dark:bg-blue-900/50 border-blue-200 dark:border-blue-800",
      descripcion: `Pagado: ${cantidadPagada} / Pendiente: ${cantidadPendientePago}`,
      opacity: "opacity-100",
    },
    PAGADO_COMPLETO: {
      cardBg: "bg-muted/50 dark:bg-muted/30",
      cardBorder: "border-border",
      iconBg: "bg-muted-foreground/50",
      iconColor: "text-white",
      estadoTexto: "✓✓ Pagado",
      estadoColor: "text-muted-foreground bg-muted border-border",
      descripcion: "Completamente pagado",
      opacity: "opacity-60",
    },
  }[estadoVisual];

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        "rounded-xl border-2 p-4 transition-all",
        config.cardBg,
        config.cardBorder,
        config.opacity
      )}
    >
      <div className="flex items-start gap-3">
        {/* Icono de estado - Click para marcar entregado */}
        <div className="flex flex-col items-center gap-1">
          <button
            onClick={() => !isEntregado && onMarkDelivered(item.id)}
            disabled={isEntregado || isMarking || estadoVisual === "PAGADO_COMPLETO"}
            className={cn(
              "w-12 h-12 rounded-xl flex items-center justify-center shrink-0 transition-all",
              config.iconBg,
              config.iconColor,
              !isEntregado && estadoVisual !== "PAGADO_COMPLETO" && "hover:scale-105 active:scale-95 cursor-pointer shadow-md hover:shadow-lg",
              (isEntregado || estadoVisual === "PAGADO_COMPLETO") && "cursor-default"
            )}
          >
            {isMarking ? (
              <Loader2 className="h-6 w-6 animate-spin" />
            ) : estadoVisual === "PAGADO_COMPLETO" ? (
              <Check className="h-6 w-6" />
            ) : estadoVisual === "PARCIAL" ? (
              <span className="text-lg font-bold">{Math.round((cantidadPagada / item.cantidad) * 100)}%</span>
            ) : isEntregado ? (
              <Check className="h-6 w-6" />
            ) : (
              <Clock className="h-6 w-6" />
            )}
          </button>
          {/* Texto indicador para items pendientes */}
          {estadoVisual === "PENDIENTE_ENTREGA" && (
            <span className="text-[9px] font-semibold text-amber-600 uppercase tracking-wide">
              Click para entregar
            </span>
          )}
        </div>

        <div className="flex-1 min-w-0">
          {/* Nombre y precio */}
          <div className="flex justify-between gap-2 mb-2">
            <h4 className={cn(
              "font-bold text-base leading-tight",
              estadoVisual === "PAGADO_COMPLETO" && "line-through text-zinc-500"
            )}>
              {item.cantidad}x {item.productoNombre}
            </h4>
            <span className={cn(
              "font-black text-lg shrink-0",
              estadoVisual === "PAGADO_COMPLETO" ? "text-muted-foreground" : "text-foreground"
            )}>
              {money(item.subtotal)}
            </span>
          </div>
          
          {/* Notas si existen */}
          {item.notas ? (
            <p className="text-xs text-zinc-500 mb-2 italic">&quot;{item.notas}&quot;</p>
          ) : null}
          
          {/* Badges de estado */}
          <div className="flex flex-wrap gap-2 items-center">
            <Badge className={cn("text-xs font-semibold px-2.5 py-1 border", config.estadoColor)}>
              {config.estadoTexto}
            </Badge>
            
            {estadoVisual === "PARCIAL" && (
              <div className="flex-1 min-w-[100px]">
                <div className="h-2 bg-zinc-200 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-blue-500 rounded-full"
                    style={{ width: `${(cantidadPagada / item.cantidad) * 100}%` }}
                  />
                </div>
                <p className="text-[10px] text-zinc-500 mt-0.5">
                  {cantidadPagada} pagados / {cantidadPendientePago} pendientes
                </p>
              </div>
            )}
            
            {estadoVisual === "PENDIENTE_ENTREGA" && (
              <span className="text-xs text-amber-600 font-medium">
                S/ {item.productoPrecio} c/u
              </span>
            )}

            {canCancel && estadoVisual === "PENDIENTE_ENTREGA" && cantidadPendientePago > 0 && (
              <Button
                variant="outline"
                size="sm"
                className="h-7 text-xs border-red-200 text-red-700 hover:bg-red-50"
                onClick={() => onCancelItem(item)}
                disabled={isMarking}
              >
                <Trash2 className="w-3 h-3 mr-1" />
                Eliminar
              </Button>
            )}
          </div>
          
          {/* Descripción adicional */}
          <p className="text-xs text-zinc-500 mt-2">
            {config.descripcion}
            {estadoVisual === "ENTREGADO_SIN_PAGAR" && (
              <span className="text-emerald-600 font-semibold ml-1">
                → Listo para cobrar
              </span>
            )}
          </p>
        </div>
      </div>
    </motion.div>
  );
}
