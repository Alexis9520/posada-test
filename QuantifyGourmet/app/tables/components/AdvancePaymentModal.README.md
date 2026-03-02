# AdvancePaymentModal - Guía de Integración

## Resumen

`AdvancePaymentModal` es un componente modal separado para manejar el flujo de pago adelantado en pedidos. Este componente reemplaza el flujo complejo anterior que estaba integrado en `OrderDetailModal`.

## Características

- ✅ Pago siempre del TOTAL del pedido (no selección de items)
- ✅ Flujo simple: seleccionar método → confirmar → éxito
- ✅ Soporte para pagos simples (EFECTIVO, YAPE, PLIN)
- ✅ Soporte para pagos mixtos (múltiples métodos)
- ✅ Manejo de vuelto para pagos en efectivo
- ✅ Estados de carga y errores
- ✅ UI con Tailwind CSS y componentes shadcn/ui
- ✅ Animaciones con Framer Motion

## Props

```typescript
interface AdvancePaymentModalProps {
  pedido: PedidoResponse | null;  // El pedido a pagar
  isOpen: boolean;                // Controla la visibilidad del modal
  onClose: () => void;            // Función para cerrar el modal
  onSuccess: () => void;          // Callback cuando el pago es exitoso
}
```

## Uso Básico

```tsx
import { AdvancePaymentModal } from "./AdvancePaymentModal";
import { PedidoResponse } from "@/app/tables/types/pedido";

function MiComponente() {
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [selectedPedido, setSelectedPedido] = useState<PedidoResponse | null>(null);

  const handleOpenPayment = (pedido: PedidoResponse) => {
    setSelectedPedido(pedido);
    setIsPaymentModalOpen(true);
  };

  const handleSuccess = () => {
    // Recargar datos del pedido
    fetchPedido(selectedPedido?.id);
    // Notificar al componente padre
    onOrderUpdated?.();
  };

  return (
    <>
      <Button onClick={() => handleOpenPayment(pedido)}>
        Pago Adelantado
      </Button>

      <AdvancePaymentModal
        pedido={selectedPedido}
        isOpen={isPaymentModalOpen}
        onClose={() => setIsPaymentModalOpen(false)}
        onSuccess={handleSuccess}
      />
    </>
  );
}
```

## Integración con OrderDetailModal

Para integrar con el `OrderDetailModal` existente, reemplaza el botón "Pago Adelantado" y elimina la lógica relacionada:

### 1. Agregar el import

```tsx
// En OrderDetailModal.tsx, agregar al inicio
import { AdvancePaymentModal } from "./AdvancePaymentModal";
```

### 2. Agregar estado para el modal

```tsx
// En el componente OrderDetailModal, agregar:
const [isAdvancePaymentModalOpen, setIsAdvancePaymentModalOpen] = useState(false);
```

### 3. Reemplazar el botón de pago adelantado

Busca el botón "Pago Adelantado" (alrededor de la línea 1479) y reemplázalo:

```tsx
// REEMPLAZAR ESTO:
<Button
  variant="outline"
  className="h-14 text-base font-semibold border-amber-500 text-amber-700 hover:bg-amber-50"
  onClick={() => {
    setIsAdvancePaymentMode(true);
    // Auto-select all pending items for advance payment
    if (pedido) {
      const next: Record<string, number> = {};
      pedido.items.forEach((item) => {
        if ((item.cantidadPendiente || 0) > 0) {
          next[item.id] = item.cantidadPendiente || 0;
        } else {
          next[item.id] = 0;
        }
      });
      setItemQuantities(next);
    }
    setLastPayment(null);
    setViewMode("COBRO");
    setPaymentStep(1);
  }}
  disabled={!pedido || pedido.totalPendiente <= 0}
>
  <CreditCard className="w-5 h-5 mr-2" />
  Pago Adelantado
</Button>

// POR ESTO:
<Button
  variant="outline"
  className="h-14 text-base font-semibold border-amber-500 text-amber-700 hover:bg-amber-50"
  onClick={() => setIsAdvancePaymentModalOpen(true)}
  disabled={!pedido || pedido.totalPendiente <= 0}
>
  <CreditCard className="w-5 h-5 mr-2" />
  Pago Adelantado
</Button>
```

### 4. Agregar el modal al final del componente

```tsx
{/* Agregar al final del return, antes del cierre del AnimatePresence */}
<AdvancePaymentModal
  pedido={pedido}
  isOpen={isAdvancePaymentModalOpen}
  onClose={() => setIsAdvancePaymentModalOpen(false)}
  onSuccess={() => {
    fetchPedido(pedidoId);
    onOrderUpdated?.();
    setIsAdvancePaymentModalOpen(false);
  }}
/>
```

### 5. Opcional: Eliminar código legacy

Si deseas limpiar el código, puedes eliminar:

```tsx
// Estados que ya no se necesitan:
const [isAdvancePaymentMode, setIsAdvancePaymentMode] = useState(false);
const [advancePaymentSuccess, setAdvancePaymentSuccess] = useState(false);

// El useEffect de advancePaymentItems si ya no se usa
const advancePaymentItems = useMemo(() => {
  ...
}, [pedido]);

// La función handleAdvancePayment
const handleAdvancePayment = async () => {
  ...
};

// Y toda la lógica relacionada en el render del modo COBRO
```

## Flujo del Componente

```
┌─────────────────┐
│  Modal Abierto  │
└────────┬────────┘
         │
         ▼
┌─────────────────────────────────────────┐
│  Paso 1: SELECCIÓN DE MÉTODO            │
│  • Ver total a pagar                    │
│  • Elegir tipo: Simple o Mixto          │
│  • Seleccionar método(s) de pago        │
│  • Ingresar montos (y recibido si       │
│    es efectivo)                         │
└────────┬────────────────────────────────┘
         │ [Continuar]
         ▼
┌─────────────────────────────────────────┐
│  Paso 2: CONFIRMACIÓN                   │
│  • Resumen del pago                     │
│  • Métodos y montos                     │
│  • Vuelto (si aplica)                   │
└────────┬────────────────────────────────┘
         │ [Confirmar Pago]
         ▼
┌─────────────────────────────────────────┐
│  Llamada API: POST                      │
│  /api/v1/pedidos/{id}/pago-adelantado   │
└────────┬────────────────────────────────┘
         │
    ┌────┴────┐
    │         │
    ▼         ▼
┌──────┐  ┌─────────┐
│ Éxito│  │  Error  │
└──┬───┘  └────┬────┘
   │           │
   ▼           ▼
┌──────────┐ ┌──────────┐
│ Paso 3:  │ │ Mostrar  │
│ SUCCESS  │ │ mensaje  │
│          │ │ de error │
└────┬─────┘ └────┬─────┘
     │            │
     ▼            ▼
[onSuccess()]  [Permitir
     │          reintentar]
     ▼            │
[onClose()] ◄─────┘
```

## Endpoints API

El componente utiliza el siguiente endpoint:

### POST /api/v1/pedidos/{id}/pago-adelantado

**Request Body - Pago Simple:**
```json
{
  "metodoPago": "EFECTIVO",
  "montoRecibido": 150.00
}
```

**Request Body - Pago Mixto:**
```json
{
  "metodosPago": [
    { "metodoPago": "EFECTIVO", "monto": 50.00, "montoRecibido": 50.00 },
    { "metodoPago": "YAPE", "monto": 50.00 }
  ]
}
```

**Response:**
- `200 OK` - Pago registrado exitosamente
- `400 Bad Request` - Error en la solicitud
- `404 Not Found` - Pedido no encontrado
- `409 Conflict` - El pedido no puede ser pagado (ya pagado, anulado, etc.)

## Validaciones

### Pago Simple
- **EFECTIVO**: El monto recibido debe ser >= total
- **YAPE/PLIN**: No requiere monto recibido

### Pago Mixto
- Al menos un método debe tener monto > 0
- La suma de todos los montos debe ser igual al total
- Para EFECTIVO: el monto recibido debe ser >= monto del método

## Estilos

El componente utiliza las siguientes clases de Tailwind:

- **Colores principales**: `primary` (naranja del tema)
- **Colores de métodos**:
  - Efectivo: `emerald`
  - Yape: `purple`
  - Plin: `blue`
- **Estados de éxito**: `emerald`
- **Estados de error**: `destructive` (rojo)

## Dependencias

```json
{
  "dependencies": {
    "framer-motion": "^11.x",
    "lucide-react": "^0.x",
    "react-hot-toast": "^2.x"
  }
}
```

## Notas

1. El componente siempre paga el `totalPendiente` del pedido (o `total` si no hay pendiente)
2. No permite selección parcial de items - siempre paga el total completo
3. El modal se cierra automáticamente al hacer clic en "Aceptar" en la pantalla de éxito
4. Usa `toast` para mostrar mensajes de éxito/error
5. Maneja estados de carga con spinners y deshabilitación de botones
