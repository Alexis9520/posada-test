"use client";

import { useCallback, useState } from "react";
import { usePOSStore } from "@/lib/store";
import { toast } from "react-hot-toast";
import { API_URL } from "@/lib/config";
import {
  AnularPedidoItemRequest,
  PedidoResponse,
  MarcarItemsEntregadosRequest,
  PagoParcialResponse,
  RegistrarPagoParcialPedidoRequest,
  MetodoPago,
  MetodoPagoDetalleRequest,
} from "@/app/tables/types/pedido";

interface UseOrderDetailState {
  pedido: PedidoResponse | null;
  loading: boolean;
  error: string | null;
}

export function useOrderDetail() {
  const { currentUser, isHydrated } = usePOSStore();
  const token = currentUser?.token;

  const [state, setState] = useState<UseOrderDetailState>({
    pedido: null,
    loading: false,
    error: null,
  });

  const clearPedido = useCallback(() => {
    setState({
      pedido: null,
      loading: false,
      error: null,
    });
  }, []);

  const getHeaders = useCallback(
    () => ({
      Authorization: `Bearer ${token || ""}`,
      "Content-Type": "application/json",
    }),
    [token]
  );

  const printPdfFromEndpoint = useCallback(
    async (url: string, fileName: string, successMessage: string, fallbackMessage: string): Promise<boolean> => {
      if (!isHydrated || !token) {
        toast.error("Sesión no disponible. Inicia sesión nuevamente.");
        return false;
      }

      try {
        const response = await fetch(url, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token || ""}`,
          },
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

        const blob = await response.blob();
        const objectUrl = window.URL.createObjectURL(blob);

        const printWindow = window.open(objectUrl, "_blank");
        if (printWindow) {
          printWindow.onload = () => {
            printWindow.print();
          };
        } else {
          const link = document.createElement("a");
          link.href = objectUrl;
          link.download = fileName;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          toast(fallbackMessage);
        }

        setTimeout(() => window.URL.revokeObjectURL(objectUrl), 60000);
        toast.success(successMessage);
        return true;
      } catch (err: any) {
        const message = err?.message || "Error al imprimir comprobante";
        toast.error(message);
        return false;
      }
    },
    [isHydrated, token]
  );

  const fetchPedido = useCallback(
    async (pedidoId: string): Promise<PedidoResponse | null> => {
      if (!isHydrated || !token) {
        setState({ pedido: null, loading: false, error: "Sesión no disponible" });
        toast.error("Sesión no disponible. Inicia sesión nuevamente.");
        return null;
      }

      setState({ pedido: null, loading: true, error: null });

      try {
        const response = await fetch(`${API_URL}/pedidos/${pedidoId}`, {
          method: "GET",
          headers: getHeaders(),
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

        const pedido: PedidoResponse = await response.json();
        setState({ pedido, loading: false, error: null });
        return pedido;
      } catch (err: any) {
        const message = err?.message || "Error al cargar el pedido";
        setState({ pedido: null, loading: false, error: message });
        toast.error(message);
        return null;
      }
    },
    [getHeaders, isHydrated, token]
  );

  const markItemAsDelivered = useCallback(
    async (pedidoId: string, itemId: string): Promise<boolean> => {
      if (!isHydrated || !token) {
        toast.error("Sesión no disponible. Inicia sesión nuevamente.");
        return false;
      }

      setState((prev) => ({ ...prev, loading: true, error: null }));

      try {
        const request: MarcarItemsEntregadosRequest = {
          itemIds: [itemId],
        };

        const response = await fetch(`${API_URL}/pedidos/${pedidoId}/items/entregar`, {
          method: "POST",
          headers: getHeaders(),
          body: JSON.stringify(request),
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

        const updatedPedido: PedidoResponse = await response.json();
        setState({ pedido: updatedPedido, loading: false, error: null });
        toast.success("Item marcado como entregado");
        return true;
      } catch (err: any) {
        const message = err?.message || "Error al marcar item como entregado";
        setState((prev) => ({ ...prev, loading: false, error: message }));
        toast.error(message);
        return false;
      }
    },
    [getHeaders, isHydrated, token]
  );

  const markAllItemsAsDelivered = useCallback(
    async (pedidoId: string): Promise<boolean> => {
      if (!isHydrated || !token) {
        toast.error("Sesión no disponible. Inicia sesión nuevamente.");
        return false;
      }

      setState((prev) => ({ ...prev, loading: true, error: null }));

      try {
        const request: MarcarItemsEntregadosRequest = {
          itemIds: [], // Vacío marca todos
        };

        const response = await fetch(`${API_URL}/pedidos/${pedidoId}/items/entregar`, {
          method: "POST",
          headers: getHeaders(),
          body: JSON.stringify(request),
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

        const updatedPedido: PedidoResponse = await response.json();
        setState({ pedido: updatedPedido, loading: false, error: null });
        toast.success("Todos los items marcados como entregados");
        return true;
      } catch (err: any) {
        const message = err?.message || "Error al marcar items como entregados";
        setState((prev) => ({ ...prev, loading: false, error: message }));
        toast.error(message);
        return false;
      }
    },
    [getHeaders, isHydrated, token]
  );

  const printPrecuenta = useCallback(
    async (pedidoId: string, pedidoCodigo?: string): Promise<boolean> => {
      const safeCodigo = (pedidoCodigo || pedidoId).replace(/[^a-zA-Z0-9-_]/g, "-");
      return printPdfFromEndpoint(
        `${API_URL}/pedidos/${pedidoId}/precuenta/pdf`,
        `precuenta-${safeCodigo}.pdf`,
        "Pre-cuenta generada",
        "No se pudo abrir la ventana de impresión. Se descargó el PDF."
      );
    },
    [printPdfFromEndpoint]
  );

  const printSaleTicket = useCallback(
    async (pedidoId: string, pedidoCodigo?: string): Promise<boolean> => {
      const safeCodigo = (pedidoCodigo || pedidoId).replace(/[^a-zA-Z0-9-_]/g, "-");
      return printPdfFromEndpoint(
        `${API_URL}/comprobantes/pedido/${pedidoId}/pdf`,
        `ticket-venta-${safeCodigo}.pdf`,
        "Ticket de venta listo para imprimir",
        "No se pudo abrir la ventana de impresión. Se descargó el ticket."
      );
    },
    [printPdfFromEndpoint]
  );

  const printOperationTicket = useCallback(
    async (operacionPagoId: string): Promise<boolean> => {
      const safeId = operacionPagoId.replace(/[^a-zA-Z0-9-_]/g, "-");
      return printPdfFromEndpoint(
        `${API_URL}/comprobantes/operacion/${operacionPagoId}/pdf`,
        `comprobante-operacion-${safeId}.pdf`,
        "Comprobante de pago listo para imprimir",
        "No se pudo abrir la ventana de impresión. Se descargó el comprobante."
      );
    },
    [printPdfFromEndpoint]
  );

  const registerPartialPayment = useCallback(
    async (pedidoId: string, request: RegistrarPagoParcialPedidoRequest): Promise<PagoParcialResponse | null> => {
      if (!isHydrated || !token) {
        toast.error("Sesion no disponible. Inicia sesion nuevamente.");
        return null;
      }

      try {
        const response = await fetch(`${API_URL}/pedidos/${pedidoId}/pagar-parcial`, {
          method: "POST",
          headers: getHeaders(),
          body: JSON.stringify(request),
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

        const payment: PagoParcialResponse = await response.json();
        toast.success("Cobro registrado");
        return payment;
      } catch (err: any) {
        const message = err?.message || "Error al registrar el cobro";
        toast.error(message);
        return null;
      }
    },
    [getHeaders, isHydrated, token]
  );

  const registerAdvancePayment = useCallback(
    async (
      pedidoId: string, 
      request: { metodoPago: MetodoPago; montoRecibido?: number } | { metodosPago: MetodoPagoDetalleRequest[] }
    ): Promise<boolean> => {
      if (!isHydrated || !token) {
        toast.error("Sesión no disponible. Inicia sesión nuevamente.");
        return false;
      }

      try {
        console.log("[Pago Adelantado] Request:", { pedidoId, request });
        const response = await fetch(`${API_URL}/pedidos/${pedidoId}/pago-adelantado`, {
          method: "POST",
          headers: getHeaders(),
          body: JSON.stringify(request),
        });

        if (!response.ok) {
          let message = `Error ${response.status}`;
          let errorData;
          try {
            errorData = await response.json();
            message = errorData?.message || errorData?.error || message;
          } catch {
            message = await response.text();
          }
          console.error("[Pago Adelantado] Error:", { status: response.status, message, errorData });
          throw new Error(message || `Error ${response.status}`);
        }

        toast.success("Pago adelantado registrado");
        return true;
      } catch (err: any) {
        const message = err?.message || "Error al registrar el pago adelantado";
        toast.error(message);
        return false;
      }
    },
    [getHeaders, isHydrated, token]
  );

  const cancelOrderItem = useCallback(
    async (pedidoId: string, request: AnularPedidoItemRequest): Promise<PedidoResponse | null> => {
      if (!isHydrated || !token) {
        toast.error("Sesión no disponible. Inicia sesión nuevamente.");
        return null;
      }

      try {
        const response = await fetch(`${API_URL}/pedidos/${pedidoId}/items/anular`, {
          method: "POST",
          headers: getHeaders(),
          body: JSON.stringify(request),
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

        const updatedPedido: PedidoResponse = await response.json();
        setState((prev) => ({ ...prev, pedido: updatedPedido, loading: false, error: null }));
        toast.success("Item anulado correctamente");
        return updatedPedido;
      } catch (err: any) {
        const message = err?.message || "Error al anular item";
        toast.error(message);
        return null;
      }
    },
    [getHeaders, isHydrated, token]
  );

  return {
    pedido: state.pedido,
    loading: state.loading,
    error: state.error,
    clearPedido,
    fetchPedido,
    markItemAsDelivered,
    markAllItemsAsDelivered,
    printPrecuenta,
    printSaleTicket,
    printOperationTicket,
    registerPartialPayment,
    registerAdvancePayment,
    cancelOrderItem,
  };
}
