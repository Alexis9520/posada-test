"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, DollarSign, FileText } from "lucide-react";
import { usePerformance } from "@/app/contexts/PerformanceContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

interface CambiarPrecioModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (nuevoPrecio: number, motivo: string) => void;
  productoNombre: string;
  precioActual: number;
}

export function CambiarPrecioModal({
  isOpen,
  onClose,
  onSubmit,
  productoNombre,
  precioActual,
}: CambiarPrecioModalProps) {
  const [nuevoPrecio, setNuevoPrecio] = useState(precioActual);
  const [motivo, setMotivo] = useState("");
  const { isPerformanceMode } = usePerformance();

  const OverlayWrapper = isPerformanceMode ? "div" : motion.div;
  const ModalWrapper = isPerformanceMode ? "div" : motion.div;
  const AnimatePresenceWrapper = isPerformanceMode ? "div" : AnimatePresence;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (nuevoPrecio > 0 && motivo.trim()) {
      onSubmit(nuevoPrecio, motivo.trim());
    }
  };

  const handleClose = () => {
    setNuevoPrecio(precioActual);
    setMotivo("");
    onClose();
  };

  if (!isOpen) return null;

  return (
    <AnimatePresenceWrapper>
      {isOpen && (
        <>
          <OverlayWrapper
            {...(!isPerformanceMode && { 
              initial: { opacity: 0 },
              animate: { opacity: 1 },
              exit: { opacity: 0 }
            })}
            onClick={handleClose}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50"
          />

          <ModalWrapper
            {...(!isPerformanceMode && { 
              initial: { opacity: 0, scale: 0.95, y: 20 },
              animate: { opacity: 1, scale: 1, y: 0 },
              exit: { opacity: 0, scale: 0.95, y: 20 }
            })}
            className="fixed inset-0 flex items-center justify-center z-50 p-4 pointer-events-none"
          >
            <div className="bg-card border border-border rounded-2xl shadow-xl w-full max-w-md pointer-events-auto">
              <div className="flex items-center justify-between px-6 py-4 border-b border-border">
                <h2 className="text-xl font-bold text-foreground">
                  Cambiar Precio
                </h2>
                <button
                  onClick={handleClose}
                  className="p-2 rounded-lg hover:bg-accent text-muted-foreground hover:text-foreground transition-colors"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-6 space-y-6">
                <div className="bg-muted rounded-xl p-4">
                  <p className="text-sm text-muted-foreground mb-1">Producto</p>
                  <p className="font-semibold text-foreground">{productoNombre}</p>
                  <p className="text-sm text-muted-foreground mt-2">
                    Precio actual: {" "}
                    <span className="font-medium text-foreground">
                      S/ {precioActual.toFixed(2)}
                    </span>
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="nuevoPrecio" className="flex items-center gap-2">
                    <DollarSign className="h-4 w-4 text-muted-foreground" />
                    Nuevo Precio *
                  </Label>
                  <Input
                    id="nuevoPrecio"
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={nuevoPrecio}
                    onChange={(e) => setNuevoPrecio(parseFloat(e.target.value))}
                    placeholder="0.00"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="motivo" className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-muted-foreground" />
                    Motivo del Cambio *
                  </Label>
                  <Textarea
                    id="motivo"
                    value={motivo}
                    onChange={(e) => setMotivo(e.target.value)}
                    placeholder="Ej: Aumento de costos de materia prima..."
                    rows={3}
                    required
                  />
                  <p className="text-xs text-muted-foreground">
                    Este motivo se registrará en el historial de precios para auditoría.
                  </p>
                </div>

                <div className="flex gap-3 pt-4 border-t border-border">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleClose}
                    className="flex-1"
                  >
                    Cancelar
                  </Button>
                  <Button
                    type="submit"
                    className="flex-1 bg-primary hover:bg-primary/90"
                    disabled={nuevoPrecio <= 0 || !motivo.trim()}
                  >
                    Guardar Cambio
                  </Button>
                </div>
              </form>
            </div>
          </ModalWrapper>
        </>
      )}
    </AnimatePresenceWrapper>
  );
}
