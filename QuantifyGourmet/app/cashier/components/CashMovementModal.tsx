import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { ArrowDownCircle, ArrowUpCircle } from "lucide-react"
import type { MovementType, MovementCategory } from "../types/cashier.types"

interface CashMovementModalProps {
    isOpen: boolean
    onClose: () => void
    onConfirm: (data: CashMovementData) => Promise<boolean> | boolean
}

export interface CashMovementData {
    tipo: MovementType
    categoria: MovementCategory
    concepto: string
    monto: number
    notas?: string
}

const CATEGORIES: Record<MovementType, { value: MovementCategory; label: string }[]> = {
    ENTRADA: [
        { value: "AJUSTE", label: "Ajuste de Caja" },
        { value: "OTRO", label: "Otro Ingreso" },
    ],
    SALIDA: [
        { value: "GASTO_OPERATIVO", label: "Gasto Operativo" },
        { value: "RETIRO_PROVEEDOR", label: "Pago a Proveedor" },
        { value: "COMPRA_URGENTE", label: "Compra Urgente" },
        { value: "DEPOSITO_BANCO", label: "Depósito en Banco" },
        { value: "OTRO", label: "Otro Egreso" },
    ],
}

export function CashMovementModal({ isOpen, onClose, onConfirm }: CashMovementModalProps) {
    const [tipo, setTipo] = useState<MovementType>("SALIDA")
    const [categoria, setCategoria] = useState<MovementCategory>("GASTO_OPERATIVO")
    const [concepto, setConcepto] = useState("")
    const [monto, setMonto] = useState("")
    const [notas, setNotas] = useState("")
    const [submitting, setSubmitting] = useState(false)
    const [error, setError] = useState<string | null>(null)

    const resetForm = () => {
        setConcepto("")
        setMonto("")
        setNotas("")
        setTipo("SALIDA")
        setCategoria("GASTO_OPERATIVO")
        setError(null)
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()

        const parsedMonto = Number(monto)
        if (!Number.isFinite(parsedMonto) || parsedMonto <= 0) {
            setError("Ingresa un monto valido mayor a 0")
            return
        }

        if (!concepto.trim()) {
            setError("El concepto es obligatorio")
            return
        }

        setSubmitting(true)
        setError(null)

        const success = await onConfirm({
            tipo,
            categoria,
            concepto: concepto.trim(),
            monto: parsedMonto,
            notas: notas.trim() || undefined,
        })

        setSubmitting(false)
        if (!success) {
            setError("No se pudo registrar el movimiento")
            return
        }

        resetForm()
        onClose()
    }

    const handleClose = () => {
        if (submitting) return
        setError(null)
        onClose()
    }

    return (
        <Dialog open={isOpen} onOpenChange={handleClose}>
            <DialogContent className="sm:max-w-[500px] border-border/50 bg-card/95 backdrop-blur-xl">
                <DialogHeader>
                    <DialogTitle className="text-xl font-bold flex items-center gap-2">
                        {tipo === "ENTRADA" ? (
                            <ArrowDownCircle className="text-green-500 h-6 w-6" />
                        ) : (
                            <ArrowUpCircle className="text-red-500 h-6 w-6" />
                        )}
                        Registrar Movimiento
                    </DialogTitle>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-6 py-4">
                    <div className="grid grid-cols-2 gap-4">
                        <button
                            type="button"
                            onClick={() => { setTipo("ENTRADA"); setCategoria("AJUSTE") }}
                            disabled={submitting}
                            className={`p-4 rounded-xl border-2 flex flex-col items-center gap-2 transition-all ${tipo === "ENTRADA"
                                    ? "border-green-500 bg-green-500/10 text-green-500"
                                    : "border-border hover:border-green-500/50 hover:bg-green-500/5"
                                }`}
                        >
                            <ArrowDownCircle className="h-6 w-6" />
                            <span className="font-bold">Entrada</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => { setTipo("SALIDA"); setCategoria("GASTO_OPERATIVO") }}
                            disabled={submitting}
                            className={`p-4 rounded-xl border-2 flex flex-col items-center gap-2 transition-all ${tipo === "SALIDA"
                                    ? "border-red-500 bg-red-500/10 text-red-500"
                                    : "border-border hover:border-red-500/50 hover:bg-red-500/5"
                                }`}
                        >
                            <ArrowUpCircle className="h-6 w-6" />
                            <span className="font-bold">Salida</span>
                        </button>
                    </div>

                    <div className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label>Categoría</Label>
                                <Select
                                    value={categoria}
                                    onValueChange={(v) => setCategoria(v as MovementCategory)}
                                    disabled={submitting}
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {CATEGORIES[tipo].map((cat) => (
                                            <SelectItem key={cat.value} value={cat.value}>
                                                {cat.label}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <Label>Monto (S/)</Label>
                                <Input
                                    type="number"
                                    step="0.01"
                                    required
                                    value={monto}
                                    onChange={(e) => {
                                        setMonto(e.target.value)
                                        setError(null)
                                    }}
                                    className="text-right font-mono text-lg"
                                    placeholder="0.00"
                                    disabled={submitting}
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label>Concepto</Label>
                            <Input
                                required
                                value={concepto}
                                onChange={(e) => {
                                    setConcepto(e.target.value)
                                    setError(null)
                                }}
                                placeholder="Ej: Compra de limones"
                                disabled={submitting}
                            />
                        </div>

                        <div className="space-y-2">
                            <Label>Notas (Opcional)</Label>
                            <Textarea
                                value={notas}
                                onChange={(e) => setNotas(e.target.value)}
                                placeholder="Detalles adicionales..."
                                className="resize-none"
                                disabled={submitting}
                            />
                        </div>

                        {error && (
                            <p className="text-sm text-destructive bg-destructive/10 border border-destructive/20 rounded-lg px-3 py-2">
                                {error}
                            </p>
                        )}
                    </div>

                    <DialogFooter>
                        <Button type="button" variant="ghost" onClick={handleClose} disabled={submitting}>
                            Cancelar
                        </Button>
                        <Button
                            type="submit"
                            disabled={submitting}
                            className={tipo === "ENTRADA" ? "bg-green-600 hover:bg-green-700" : "bg-red-600 hover:bg-red-700"}
                        >
                            {submitting ? "Registrando..." : `Registrar ${tipo === "ENTRADA" ? "Ingreso" : "Egreso"}`}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}
