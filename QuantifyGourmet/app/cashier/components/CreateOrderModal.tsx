import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ShoppingBag, Truck, User, Phone, MapPin } from "lucide-react"
import type { OrderType } from "../types/cashier.types"

interface CreateOrderModalProps {
    isOpen: boolean
    onClose: () => void
    onConfirm: (data: CreateOrderData) => void
}

export interface CreateOrderData {
    type: OrderType
    customerName?: string
    customerPhone?: string
    customerAddress?: string
}

export function CreateOrderModal({ isOpen, onClose, onConfirm }: CreateOrderModalProps) {
    const [type, setType] = useState<OrderType>("LLEVAR")
    const [name, setName] = useState("")
    const [phone, setPhone] = useState("")
    const [address, setAddress] = useState("")

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault()
        onConfirm({
            type,
            customerName: name,
            customerPhone: phone,
            customerAddress: type === "DELIVERY" ? address : undefined
        })
        onClose()
        setName("")
        setPhone("")
        setAddress("")
    }

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-[425px] border-border/50 bg-card/95 backdrop-blur-xl">
                <DialogHeader>
                    <DialogTitle className="text-xl font-bold flex items-center gap-2">
                        Nuevo Pedido
                    </DialogTitle>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-6 py-4">
                    <Tabs value={type} onValueChange={(v) => setType(v as OrderType)} className="w-full">
                        <TabsList className="grid w-full grid-cols-2">
                            <TabsTrigger value="LLEVAR" className="flex items-center gap-2">
                                <ShoppingBag className="h-4 w-4" />
                                Para Llevar
                            </TabsTrigger>
                            <TabsTrigger value="DELIVERY" className="flex items-center gap-2">
                                <Truck className="h-4 w-4" />
                                Delivery
                            </TabsTrigger>
                        </TabsList>
                    </Tabs>

                    <div className="space-y-4">
                        <div className="space-y-2">
                            <Label className="flex items-center gap-2">
                                <User className="h-4 w-4 text-primary" />
                                Cliente
                            </Label>
                            <Input
                                required
                                placeholder="Nombre del cliente"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                            />
                        </div>

                        <div className="space-y-2">
                            <Label className="flex items-center gap-2">
                                <Phone className="h-4 w-4 text-primary" />
                                Teléfono
                            </Label>
                            <Input
                                placeholder="999 999 999"
                                value={phone}
                                onChange={(e) => setPhone(e.target.value)}
                            />
                        </div>

                        {type === "DELIVERY" && (
                            <div className="space-y-2 animate-in fade-in slide-in-from-top-2">
                                <Label className="flex items-center gap-2">
                                    <MapPin className="h-4 w-4 text-primary" />
                                    Dirección
                                </Label>
                                <Input
                                    required
                                    placeholder="Dirección de entrega"
                                    value={address}
                                    onChange={(e) => setAddress(e.target.value)}
                                />
                            </div>
                        )}
                    </div>

                    <DialogFooter>
                        <Button type="button" variant="ghost" onClick={onClose}>
                            Cancelar
                        </Button>
                        <Button type="submit" className="bg-primary hover:bg-primary/90">
                            Crear Pedido
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}
