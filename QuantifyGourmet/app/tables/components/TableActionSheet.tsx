"use client"

import { useState } from "react"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet"
import { Button } from "@/components/ui/button"
import { Plus, Clock, X, AlertTriangle, CreditCard, Receipt } from "lucide-react"

interface TableActionSheetProps {
  isOpen: boolean
  onClose: () => void
  tableLabel: string
  tableStatus: "available" | "reserved" | "occupied" | "advance_paid"
  onTakeOrder: () => void
  onReserve: () => void
  onRelease?: () => void // Para liberar reserva
  canTakeOrder: boolean
  takeOrderDisabledMessage?: string
  onAdvancePayment?: () => void // Para cobrar anticipado
  onCloseAccount?: () => void // Para cerrar cuenta después de anticipado
  hasAdvancePaid?: boolean // Indica si tiene pago anticipado
}

export function TableActionSheet({
  isOpen,
  onClose,
  tableLabel,
  tableStatus,
  onTakeOrder,
  onReserve,
  onRelease,
  canTakeOrder,
  takeOrderDisabledMessage,
  onAdvancePayment,
  onCloseAccount,
  hasAdvancePaid,
}: TableActionSheetProps) {
  const [showReserveConfirm, setShowReserveConfirm] = useState(false)

  const handleReserveClick = () => {
    setShowReserveConfirm(true)
  }

  const handleConfirmReserve = () => {
    onReserve()
    setShowReserveConfirm(false)
    onClose()
  }

  const handleCancelConfirm = () => {
    setShowReserveConfirm(false)
  }

  // Si estamos en modo confirmación, mostrar diálogo simple
  if (showReserveConfirm) {
    return (
      <Sheet open={isOpen} onOpenChange={onClose}>
        <SheetContent side="bottom" className="sm:max-w-md mx-auto">
          <div className="py-6 space-y-6">
            <div className="text-center space-y-3">
              <div className="w-12 h-12 bg-amber-100 rounded-full flex items-center justify-center mx-auto">
                <AlertTriangle className="w-6 h-6 text-amber-600" />
              </div>
              <div>
                <h3 className="font-semibold text-lg">
                  ¿Reservar Mesa {tableLabel}?
                </h3>
                <p className="text-muted-foreground text-sm mt-1">
                  Esta acción marcará la mesa como reservada.
                </p>
              </div>
            </div>

            <div className="flex gap-3">
              <Button
                variant="outline"
                className="flex-1"
                onClick={handleCancelConfirm}
              >
                Cancelar
              </Button>
              <Button
                variant="default"
                className="flex-1"
                onClick={handleConfirmReserve}
              >
                Confirmar
              </Button>
            </div>
          </div>
        </SheetContent>
      </Sheet>
    )
  }

  // Determinar qué botones mostrar según el estado
  const isAvailable = tableStatus === "available"
  const isReserved = tableStatus === "reserved"
  const isOccupied = tableStatus === "occupied"
  const isAdvancePaid = tableStatus === "advance_paid"

  return (
    <Sheet open={isOpen} onOpenChange={onClose}>
      <SheetContent 
        side="bottom" 
        className="sm:max-w-md mx-auto rounded-t-2xl"
      >
        {/* Handle indicator */}
        <div className="w-full flex justify-center pt-2 pb-4">
          <div className="w-12 h-1.5 bg-muted-foreground/20 rounded-full" />
        </div>

        <SheetHeader className="text-center pb-4">
          <SheetTitle className="text-2xl font-bold">
            Mesa {tableLabel}
          </SheetTitle>
          <SheetDescription>
            {isAvailable && "Selecciona una acción para esta mesa"}
            {isReserved && "Esta mesa está reservada"}
            {isAdvancePaid && "Mesa con pago anticipado"}
          </SheetDescription>
        </SheetHeader>

        <div className="space-y-4 pb-6">
          {/* Mesa Disponible */}
          {isAvailable && (
            <>
              {/* Botón Tomar Pedido - Principal */}
              <Button
                variant="default"
                size="lg"
                className="w-full h-14 text-lg gap-3 bg-primary hover:bg-primary/90"
                onClick={() => {
                  onClose()
                  onTakeOrder()
                }}
                disabled={!canTakeOrder}
                title={!canTakeOrder ? takeOrderDisabledMessage : undefined}
              >
                <Plus className="w-6 h-6" />
                Tomar Pedido
              </Button>

              {/* Botón Reservar - Secundario */}
              <Button
                variant="outline"
                size="lg"
                className="w-full h-14 text-lg gap-3 border-2"
                onClick={handleReserveClick}
              >
                <Clock className="w-6 h-6" />
                Reservar Mesa
              </Button>
            </>
          )}

          {/* Mesa Reservada */}
          {isReserved && (
            <>
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-center">
                <Clock className="w-8 h-8 text-amber-600 mx-auto mb-2" />
                <p className="text-amber-800 font-medium">
                  Mesa reservada
                </p>
                <p className="text-amber-700 text-sm mt-1">
                  Puedes liberar la reserva para atender clientes
                </p>
              </div>

              <Button
                variant="default"
                size="lg"
                className="w-full h-14 text-lg gap-3"
                onClick={() => {
                  onClose()
                  onTakeOrder()
                }}
                disabled={!canTakeOrder}
              >
                <Plus className="w-6 h-6" />
                Tomar Pedido
              </Button>

              {onRelease && (
                <Button
                  variant="outline"
                  size="lg"
                  className="w-full h-14 text-lg gap-3 border-2 text-amber-700 border-amber-300 hover:bg-amber-50"
                  onClick={() => {
                    onRelease()
                    onClose()
                  }}
                >
                  <Clock className="w-6 h-6" />
                  Liberar Reserva
                </Button>
              )}
            </>
          )}

          {/* Mesa con Pago Anticipado */}
          {isAdvancePaid && (
            <>
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-center">
                <CreditCard className="w-8 h-8 text-amber-600 mx-auto mb-2" />
                <p className="text-amber-800 font-medium">
                  Pago Anticipado
                </p>
                <p className="text-amber-700 text-sm mt-1">
                  Esta mesa tiene un pago anticipado registrado
                </p>
              </div>

              <Button
                variant="default"
                size="lg"
                className="w-full h-14 text-lg gap-3"
                onClick={() => {
                  onClose()
                  onTakeOrder()
                }}
                disabled={!canTakeOrder}
              >
                <Plus className="w-6 h-6" />
                Tomar Pedido
              </Button>

              {onCloseAccount && (
                <Button
                  variant="outline"
                  size="lg"
                  className="w-full h-14 text-lg gap-3 border-2 text-amber-700 border-amber-300 hover:bg-amber-50"
                  onClick={() => {
                    onCloseAccount()
                    onClose()
                  }}
                >
                  <Receipt className="w-6 h-6" />
                  Cerrar Cuenta
                </Button>
              )}
            </>
          )}

          {/* Botón Cancelar */}
          <Button
            variant="ghost"
            size="sm"
            className="w-full"
            onClick={onClose}
          >
            <X className="w-4 h-4 mr-1" />
            Cancelar
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  )
}
