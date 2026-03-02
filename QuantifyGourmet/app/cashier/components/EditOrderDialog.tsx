import { useEffect, useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import type { Order } from "../types/cashier.types"

interface EditOrderDialogProps {
  isOpen: boolean
  onClose: () => void
  order: Order
  onConfirm: (data: {
    clienteNombre?: string
    clienteTelefono?: string
    clienteDireccion?: string
    notas?: string
  }) => Promise<boolean> | boolean
}

export function EditOrderDialog({ isOpen, onClose, order, onConfirm }: EditOrderDialogProps) {
  const [clienteNombre, setClienteNombre] = useState("")
  const [clienteTelefono, setClienteTelefono] = useState("")
  const [clienteDireccion, setClienteDireccion] = useState("")
  const [notas, setNotas] = useState("")
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!isOpen) return
    setClienteNombre(order.clienteNombre || "")
    setClienteTelefono(order.clienteTelefono || "")
    setClienteDireccion(order.clienteDireccion || "")
    setNotas(order.notas || "")
  }, [isOpen, order])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    const ok = await onConfirm({ clienteNombre, clienteTelefono, clienteDireccion, notas })
    setSaving(false)
    if (ok) onClose()
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle>Editar Pedido</DialogTitle>
          <DialogDescription>Actualiza datos del cliente y notas del pedido.</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-3">
          <Input
            placeholder="Nombre del cliente"
            value={clienteNombre}
            onChange={(e) => setClienteNombre(e.target.value)}
          />
          <Input
            placeholder="Telefono"
            value={clienteTelefono}
            onChange={(e) => setClienteTelefono(e.target.value)}
          />
          <Input
            placeholder="Direccion"
            value={clienteDireccion}
            onChange={(e) => setClienteDireccion(e.target.value)}
          />
          <Textarea
            placeholder="Notas del pedido"
            value={notas}
            onChange={(e) => setNotas(e.target.value)}
            className="min-h-[90px]"
          />

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={saving}>
              Cancelar
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Guardando..." : "Guardar Cambios"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
