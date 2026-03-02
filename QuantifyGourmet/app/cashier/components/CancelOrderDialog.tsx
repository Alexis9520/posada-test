import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { AlertTriangle } from "lucide-react"

interface CancelOrderDialogProps {
    isOpen: boolean
    onClose: () => void
    onConfirm: (reason: string) => Promise<boolean> | boolean
    orderCode: string
}

export function CancelOrderDialog({ isOpen, onClose, onConfirm, orderCode }: CancelOrderDialogProps) {
    const [reason, setReason] = useState("")
    const [submitting, setSubmitting] = useState(false)

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setSubmitting(true)
        const ok = await onConfirm(reason)
        setSubmitting(false)
        if (ok) {
            onClose()
            setReason("")
        }
    }

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-[425px] border-red-200 bg-card/95 backdrop-blur-xl">
                <DialogHeader>
                    <DialogTitle className="text-xl font-bold flex items-center gap-2 text-red-600">
                        <AlertTriangle className="h-5 w-5" />
                        Anular Pedido
                    </DialogTitle>
                    <DialogDescription>
                        Estás a punto de anular el pedido <strong>{orderCode}</strong>. Esta acción no se puede deshacer.
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4 py-2">
                    <div className="space-y-2">
                        <label className="text-sm font-medium text-foreground">
                            Motivo de anulación <span className="text-red-500">*</span>
                        </label>
                        <Textarea
                            required
                            placeholder="Ej: Cliente se retiró, Error en pedido..."
                            value={reason}
                            onChange={(e) => setReason(e.target.value)}
                            className="resize-none"
                        />
                    </div>

                    <DialogFooter>
                        <Button type="button" variant="ghost" onClick={onClose} disabled={submitting}>
                            Cancelar
                        </Button>
                        <Button type="submit" variant="destructive" disabled={submitting || !reason.trim()}>
                            {submitting ? "Anulando..." : "Confirmar Anulación"}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}
