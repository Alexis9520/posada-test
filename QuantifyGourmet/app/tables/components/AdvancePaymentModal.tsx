"use client";

import React, { useState, useMemo, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Banknote, Smartphone, CreditCard, Loader2, CheckCircle2, AlertCircle, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { API_URL } from "@/lib/config";
import { usePOSStore } from "@/lib/store";
import { toast } from "react-hot-toast";
import {
  MetodoPago,
  MetodoPagoDetalleRequest,
  PedidoResponse,
} from "@/app/tables/types/pedido";

interface AdvancePaymentModalProps {
  pedido: PedidoResponse | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

type PaymentType = "SIMPLE" | "MIXTO";
type PaymentStep = "METHOD" | "CONFIRM" | "SUCCESS";

const PAYMENT_METHODS: MetodoPago[] = ["EFECTIVO", "YAPE", "PLIN"];

const METHOD_CONFIG: Record<MetodoPago, { label: string; icon: React.ElementType; color: string; bgColor: string }> = {
  EFECTIVO: {
    label: "Efectivo",
    icon: Banknote,
    color: "text-emerald-600",
    bgColor: "bg-emerald-50 border-emerald-200 hover:bg-emerald-100",
  },
  YAPE: {
    label: "Yape",
    icon: Smartphone,
    color: "text-purple-600",
    bgColor: "bg-purple-50 border-purple-200 hover:bg-purple-100",
  },
  PLIN: {
    label: "Plin",
    icon: CreditCard,
    color: "text-blue-600",
    bgColor: "bg-blue-50 border-blue-200 hover:bg-blue-100",
  },
  PAGO_CONTRA_ENTREGA: {
    label: "Contra entrega",
    icon: CreditCard,
    color: "text-gray-600",
    bgColor: "bg-gray-50 border-gray-200 hover:bg-gray-100",
  },
};

const money = (value: number) => `S/ ${value.toFixed(2)}`;

export function AdvancePaymentModal({
  pedido,
  isOpen,
  onClose,
  onSuccess,
}: AdvancePaymentModalProps) {
  const { currentUser } = usePOSStore();
  const token = currentUser?.token;

  const [step, setStep] = useState<PaymentStep>("METHOD");
  const [paymentType, setPaymentType] = useState<PaymentType>("SIMPLE");
  const [simpleMethod, setSimpleMethod] = useState<MetodoPago>("EFECTIVO");
  const [simpleReceived, setSimpleReceived] = useState<string>("");
  const [mixRows, setMixRows] = useState<MetodoPagoDetalleRequest[]>([
    { metodoPago: "EFECTIVO", monto: 0, montoRecibido: 0 },
  ]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Calcular el total a pagar (siempre el total completo del pedido)
  const totalAmount = useMemo(() => {
    return pedido?.totalPendiente || pedido?.total || 0;
  }, [pedido]);

  // Reset state when modal opens
  useEffect(() => {
    if (isOpen) {
      setStep("METHOD");
      setPaymentType("SIMPLE");
      setSimpleMethod("EFECTIVO");
      setSimpleReceived("");
      setMixRows([{ metodoPago: "EFECTIVO", monto: 0, montoRecibido: 0 }]);
      setError(null);
      setIsProcessing(false);
    }
  }, [isOpen]);

  // Calcular vuelto para pago simple con efectivo
  const simpleChange = useMemo(() => {
    if (simpleMethod !== "EFECTIVO") return 0;
    const received = Number(simpleReceived) || 0;
    return Math.max(0, received - totalAmount);
  }, [simpleMethod, simpleReceived, totalAmount]);

  // Validar si se puede continuar a confirmación
  const canContinueToConfirm = useMemo(() => {
    if (paymentType === "SIMPLE") {
      // Para efectivo, debe ingresar monto recibido >= total
      if (simpleMethod === "EFECTIVO") {
        const received = Number(simpleReceived) || 0;
        return received >= totalAmount;
      }
      // Para YAPE/PLIN siempre se puede continuar
      return true;
    }
    // Para mixto: debe haber al menos un método y el total debe cuadrar
    const mixTotal = mixRows.reduce((sum, row) => sum + (Number(row.monto) || 0), 0);
    const hasValidTotals = Math.abs(mixTotal - totalAmount) < 0.01;
    const hasAnyAmount = mixRows.some((row) => Number(row.monto) > 0);
    
    // Validar que efectivo tenga monto recibido >= monto
    const hasValidCash = mixRows
      .filter((row) => row.metodoPago === "EFECTIVO" && Number(row.monto) > 0)
      .every((row) => Number(row.montoRecibido ?? row.monto) >= Number(row.monto));
    
    return hasAnyAmount && hasValidTotals && hasValidCash;
  }, [paymentType, simpleMethod, simpleReceived, totalAmount, mixRows]);

  // Calcular total de mixto
  const mixTotal = useMemo(() => {
    return mixRows.reduce((sum, row) => sum + (Number(row.monto) || 0), 0);
  }, [mixRows]);

  const mixDiff = totalAmount - mixTotal;

  // Handlers para pago mixto
  const addMixRow = () => {
    const usedMethods = mixRows.map((r) => r.metodoPago);
    const availableMethod = PAYMENT_METHODS.find((m) => !usedMethods.includes(m));
    if (availableMethod) {
      setMixRows([...mixRows, { metodoPago: availableMethod, monto: 0, montoRecibido: availableMethod === "EFECTIVO" ? 0 : undefined }]);
    }
  };

  const removeMixRow = (index: number) => {
    if (mixRows.length > 1) {
      setMixRows(mixRows.filter((_, i) => i !== index));
    }
  };

  const updateMixRowMethod = (index: number, method: MetodoPago) => {
    // Verificar que no esté duplicado
    if (mixRows.some((row, i) => i !== index && row.metodoPago === method)) {
      return;
    }
    setMixRows(
      mixRows.map((row, i) =>
        i === index
          ? {
              ...row,
              metodoPago: method,
              montoRecibido: method === "EFECTIVO" ? Number(row.montoRecibido ?? 0) : undefined,
            }
          : row
      )
    );
  };

  const updateMixRowAmount = (index: number, value: string) => {
    const amount = Number(value) || 0;
    setMixRows(
      mixRows.map((row, i) =>
        i === index
          ? {
              ...row,
              monto: amount,
            }
          : row
      )
    );
  };

  const updateMixRowReceived = (index: number, value: string) => {
    const received = Number(value) || 0;
    setMixRows(
      mixRows.map((row, i) =>
        i === index && row.metodoPago === "EFECTIVO"
          ? { ...row, montoRecibido: received }
          : row
      )
    );
  };

  // Calcular vuelto para fila de efectivo en mixto
  const getMixRowChange = (row: MetodoPagoDetalleRequest) => {
    if (row.metodoPago !== "EFECTIVO") return 0;
    const received = Number(row.montoRecibido) || Number(row.monto) || 0;
    const amount = Number(row.monto) || 0;
    return Math.max(0, received - amount);
  };

  // Realizar el pago adelantado
  const handlePayment = async () => {
    if (!pedido || !token) {
      setError("No hay pedido seleccionado o sesión no disponible");
      return;
    }

    setIsProcessing(true);
    setError(null);

    try {
      let requestBody;

      if (paymentType === "SIMPLE") {
        requestBody = {
          metodoPago: simpleMethod,
          montoRecibido:
            simpleMethod === "EFECTIVO" && simpleReceived
              ? Number(simpleReceived)
              : undefined,
        };
      } else {
        requestBody = {
          metodosPago: mixRows
            .filter((row) => Number(row.monto) > 0)
            .map((row) => ({
              metodoPago: row.metodoPago,
              monto: Number(Number(row.monto).toFixed(2)),
              montoRecibido:
                row.metodoPago === "EFECTIVO"
                  ? Number(Number(row.montoRecibido ?? row.monto).toFixed(2))
                  : undefined,
            })),
        };
      }

      const response = await fetch(`${API_URL}/pedidos/${pedido.id}/pago-adelantado`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        let message = `Error ${response.status}`;
        try {
          const errorData = await response.json();
          message = errorData?.message || errorData?.error || message;
        } catch {
          message = await response.text();
        }
        throw new Error(message);
      }

      setStep("SUCCESS");
      toast.success("Pago adelantado registrado exitosamente");
    } catch (err: any) {
      const message = err?.message || "Error al procesar el pago";
      setError(message);
      toast.error(message);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSuccessClose = () => {
    onSuccess();
    onClose();
  };

  const handleClose = () => {
    if (!isProcessing) {
      onClose();
    }
  };

  if (!pedido) return null;

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            <Banknote className="h-5 w-5 text-primary" />
            Pago Adelantado
          </DialogTitle>
        </DialogHeader>

        <AnimatePresence mode="wait">
          {step === "METHOD" && (
            <motion.div
              key="method"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="space-y-6"
            >
              {/* Total a pagar */}
              <div className="rounded-xl bg-gradient-to-br from-primary/10 to-primary/5 border-2 border-primary/20 p-6 text-center">
                <p className="text-sm text-muted-foreground mb-1">Total a Pagar</p>
                <p className="text-4xl font-bold text-primary">{money(totalAmount)}</p>
                <p className="text-xs text-muted-foreground mt-2">
                  Pedido {pedido.codigo} • {pedido.tipo === "MESA" ? `Mesa ${pedido.mesaNumero}` : pedido.tipo}
                </p>
              </div>

              {/* Selector de tipo de pago */}
              <div className="space-y-3">
                <Label className="text-sm font-semibold">Tipo de Pago</Label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={() => setPaymentType("SIMPLE")}
                    className={cn(
                      "flex items-center justify-center gap-2 px-4 py-3 rounded-lg border-2 font-medium transition-all",
                      paymentType === "SIMPLE"
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border bg-card hover:bg-accent"
                    )}
                  >
                    Simple
                  </button>
                  <button
                    onClick={() => setPaymentType("MIXTO")}
                    className={cn(
                      "flex items-center justify-center gap-2 px-4 py-3 rounded-lg border-2 font-medium transition-all",
                      paymentType === "MIXTO"
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border bg-card hover:bg-accent"
                    )}
                  >
                    Mixto
                  </button>
                </div>
              </div>

              {/* Pago Simple */}
              {paymentType === "SIMPLE" && (
                <div className="space-y-4">
                  <Label className="text-sm font-semibold">Método de Pago</Label>
                  <div className="grid grid-cols-3 gap-3">
                    {PAYMENT_METHODS.map((method) => {
                      const config = METHOD_CONFIG[method];
                      const Icon = config.icon;
                      return (
                        <button
                          key={method}
                          onClick={() => setSimpleMethod(method)}
                          className={cn(
                            "flex flex-col items-center gap-2 p-4 rounded-lg border-2 transition-all",
                            simpleMethod === method
                              ? `border-primary bg-primary/10 ${config.color}`
                              : `border-border ${config.bgColor}`
                          )}
                        >
                          <Icon className={cn("h-6 w-6", simpleMethod === method ? config.color : "text-muted-foreground")} />
                          <span className={cn("text-sm font-medium", simpleMethod === method ? config.color : "text-muted-foreground")}>
                            {config.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Monto recibido para efectivo */}
                  {simpleMethod === "EFECTIVO" && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      className="space-y-3"
                    >
                      <Label className="text-sm font-semibold">Monto Recibido</Label>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground font-medium">
                          S/
                        </span>
                        <Input
                          type="number"
                          step="0.01"
                          min={totalAmount}
                          placeholder="0.00"
                          value={simpleReceived}
                          onChange={(e) => setSimpleReceived(e.target.value)}
                          className="pl-8 text-lg font-semibold"
                        />
                      </div>
                      
                      {/* Botones rápidos */}
                      <div className="flex flex-wrap gap-2">
                        {[10, 20, 50, 100, 200].map((amount) => (
                          <button
                            key={amount}
                            onClick={() => setSimpleReceived((prev) => {
                              const current = Number(prev) || 0;
                              return (current + amount).toString();
                            })}
                            className="px-3 py-1.5 text-sm bg-secondary hover:bg-secondary/80 rounded-full font-medium transition-colors"
                          >
                            +S/{amount}
                          </button>
                        ))}
                        <button
                          onClick={() => setSimpleReceived(totalAmount.toString())}
                          className="px-3 py-1.5 text-sm bg-primary/10 hover:bg-primary/20 text-primary rounded-full font-medium transition-colors"
                        >
                          Exacto
                        </button>
                      </div>

                      {/* Vuelto */}
                      {simpleChange > 0 && (
                        <div className="flex items-center justify-between p-3 bg-emerald-50 border border-emerald-200 rounded-lg">
                          <span className="text-emerald-700 font-medium">Vuelto:</span>
                          <span className="text-emerald-700 font-bold text-lg">{money(simpleChange)}</span>
                        </div>
                      )}
                    </motion.div>
                  )}
                </div>
              )}

              {/* Pago Mixto */}
              {paymentType === "MIXTO" && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <Label className="text-sm font-semibold">Métodos de Pago</Label>
                    <span
                      className={cn(
                        "text-sm font-medium",
                        Math.abs(mixDiff) < 0.01 ? "text-emerald-600" : "text-amber-600"
                      )}
                    >
                      Total: {money(mixTotal)} / {money(totalAmount)}
                    </span>
                  </div>

                  <div className="space-y-3">
                    {mixRows.map((row, index) => {
                      const config = METHOD_CONFIG[row.metodoPago];
                      const Icon = config.icon;
                      const change = getMixRowChange(row);

                      return (
                        <motion.div
                          key={index}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="p-4 border rounded-lg space-y-3 bg-card"
                        >
                          <div className="flex items-center gap-2">
                            <select
                              value={row.metodoPago}
                              onChange={(e) => updateMixRowMethod(index, e.target.value as MetodoPago)}
                              className="flex-1 h-9 rounded-md border border-input bg-transparent px-3 text-sm"
                            >
                              {PAYMENT_METHODS.map((m) => (
                                <option key={m} value={m}>
                                  {METHOD_CONFIG[m].label}
                                </option>
                              ))}
                            </select>
                            {mixRows.length > 1 && (
                              <button
                                onClick={() => removeMixRow(index)}
                                className="p-2 text-destructive hover:bg-destructive/10 rounded-md transition-colors"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            )}
                          </div>

                          <div className="space-y-2">
                            <Label className="text-xs text-muted-foreground">Monto</Label>
                            <div className="relative">
                              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">
                                S/
                              </span>
                              <Input
                                type="number"
                                step="0.01"
                                min={0}
                                placeholder="0.00"
                                value={row.monto || ""}
                                onChange={(e) => updateMixRowAmount(index, e.target.value)}
                                className="pl-8"
                              />
                            </div>
                          </div>

                          {row.metodoPago === "EFECTIVO" && (
                            <div className="space-y-2">
                              <Label className="text-xs text-muted-foreground">Recibido</Label>
                              <div className="relative">
                                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">
                                  S/
                                </span>
                                <Input
                                  type="number"
                                  step="0.01"
                                  min={row.monto}
                                  placeholder="0.00"
                                  value={row.montoRecibido || ""}
                                  onChange={(e) => updateMixRowReceived(index, e.target.value)}
                                  className="pl-8"
                                />
                              </div>
                              {change > 0 && (
                                <p className="text-xs text-emerald-600 font-medium">
                                  Vuelto: {money(change)}
                                </p>
                              )}
                            </div>
                          )}
                        </motion.div>
                      );
                    })}
                  </div>

                  {mixRows.length < PAYMENT_METHODS.length && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={addMixRow}
                      className="w-full"
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Agregar método
                    </Button>
                  )}
                </div>
              )}

              {/* Error message */}
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex items-center gap-2 p-3 bg-destructive/10 border border-destructive/20 rounded-lg text-destructive text-sm"
                >
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  {error}
                </motion.div>
              )}

              {/* Actions */}
              <div className="flex gap-3 pt-2">
                <Button variant="outline" onClick={handleClose} className="flex-1" disabled={isProcessing}>
                  Cancelar
                </Button>
                <Button
                  onClick={() => setStep("CONFIRM")}
                  className="flex-1"
                  disabled={!canContinueToConfirm || isProcessing}
                >
                  Continuar
                </Button>
              </div>
            </motion.div>
          )}

          {step === "CONFIRM" && (
            <motion.div
              key="confirm"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              {/* Resumen */}
              <div className="rounded-xl bg-muted p-6 space-y-4">
                <div className="text-center">
                  <p className="text-sm text-muted-foreground">Total a Pagar</p>
                  <p className="text-3xl font-bold">{money(totalAmount)}</p>
                </div>

                <div className="border-t pt-4 space-y-2">
                  <p className="text-sm font-medium text-muted-foreground">Métodos de pago:</p>
                  {paymentType === "SIMPLE" ? (
                    <div className="flex items-center justify-between p-2 bg-background rounded">
                      <span className="font-medium">{METHOD_CONFIG[simpleMethod].label}</span>
                      <span className="font-semibold">{money(totalAmount)}</span>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {mixRows
                        .filter((row) => Number(row.monto) > 0)
                        .map((row, index) => (
                          <div key={index} className="flex items-center justify-between p-2 bg-background rounded">
                            <span className="font-medium">{METHOD_CONFIG[row.metodoPago].label}</span>
                            <span className="font-semibold">{money(Number(row.monto))}</span>
                          </div>
                        ))}
                    </div>
                  )}
                </div>

                {paymentType === "SIMPLE" && simpleMethod === "EFECTIVO" && simpleChange > 0 && (
                  <div className="border-t pt-4">
                    <div className="flex items-center justify-between text-emerald-600">
                      <span className="font-medium">Vuelto:</span>
                      <span className="font-bold text-lg">{money(simpleChange)}</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Error message */}
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex items-center gap-2 p-3 bg-destructive/10 border border-destructive/20 rounded-lg text-destructive text-sm"
                >
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  {error}
                </motion.div>
              )}

              {/* Actions */}
              <div className="flex gap-3">
                <Button
                  variant="outline"
                  onClick={() => setStep("METHOD")}
                  className="flex-1"
                  disabled={isProcessing}
                >
                  Atrás
                </Button>
                <Button
                  onClick={handlePayment}
                  className="flex-1"
                  disabled={isProcessing}
                >
                  {isProcessing ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Procesando...
                    </>
                  ) : (
                    "Confirmar Pago"
                  )}
                </Button>
              </div>
            </motion.div>
          )}

          {step === "SUCCESS" && (
            <motion.div
              key="success"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center space-y-6 py-4"
            >
              <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mx-auto">
                <CheckCircle2 className="h-10 w-10 text-emerald-600" />
              </div>

              <div>
                <h3 className="text-xl font-bold text-emerald-600 mb-2">¡Pago Exitoso!</h3>
                <p className="text-muted-foreground">
                  El pago adelantado de <strong>{money(totalAmount)}</strong> ha sido registrado correctamente.
                </p>
              </div>

              <div className="bg-muted rounded-lg p-4 text-sm">
                <p className="text-muted-foreground">
                  Pedido: <strong>{pedido.codigo}</strong>
                </p>
                <p className="text-muted-foreground">
                  Estado: <strong className="text-amber-600">Pago Adelantado</strong>
                </p>
              </div>

              <Button onClick={handleSuccessClose} className="w-full">
                Aceptar
              </Button>
            </motion.div>
          )}
        </AnimatePresence>
      </DialogContent>
    </Dialog>
  );
}
