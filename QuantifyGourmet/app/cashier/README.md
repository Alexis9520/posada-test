# Módulo Cashier - QuantifyGourmet

## 📁 Estructura

```
cashier/
├── page.tsx              # Página principal
├── components/           # Componentes React
│   ├── index.ts         # Exports
│   ├── OpenCashRegister.tsx    # Apertura de caja
│   ├── OrderCard.tsx            # Tarjeta de pedido
│   ├── TicketPreview.tsx        # Pre-cuenta / Ticket
│   ├── PaymentProcessor.tsx     # Procesamiento de pagos
│   ├── OperarView.tsx           # Vista de 3 columnas
│   ├── ResumenView.tsx          # Vista de resumen/reportes
│   └── CloseCashModal.tsx       # Modal de cierre
├── hooks/
│   └── useCashRegister.ts       # Hook principal
├── types/
│   └── cashier.types.ts         # Tipos TypeScript
├── data/
│   └── mockData.ts              # Datos de prueba
└── lib/
    └── utils.ts                 # Utilidades
```

## 🚀 Flujo de Trabajo

### 1. Apertura de Caja
- Usuario ingresa monto inicial
- Se crea sesión en estado "ABIERTA"
- Redirige a vista "Operar"

### 2. Operar (3 Columnas)
```
┌──────────────┬──────────────┬─────────────────┐
│   Pedidos    │   Ticket     │   Procesar      │
│   Activos    │   Preview    │   Pago          │
└──────────────┴──────────────┴─────────────────┘
```

### 3. Resumen (Tabs)
- General: Gráficos y tabla de transacciones
- Por Método: Detalle por tipo de pago
- Arqueo: Conteo físico

### 4. Cierre de Caja
- 2 pasos: Confirmación + Arqueo
- Calcula diferencia automáticamente
- Registra observaciones si hay diferencias

## 🔌 Integración con Backend

### Endpoints Necesarios

```typescript
// POST /api/cash-sessions
{ sedeId, usuarioId, montoApertura }

// PUT /api/cash-sessions/:id/close
{ montoCierre, montoSistema, diferencia, observaciones }

// POST /api/payments
{ pedidoId, cajaSesionId, metodoPago, montoRecibido, comprobante }

// GET /api/cash-sessions/:id/orders
// GET /api/cash-sessions/:id/transactions
```

### Adaptar el Hook

En `hooks/useCashRegister.ts`, reemplazar las secciones marcadas con `TODO:` por llamadas reales a la API.

## 🎨 Tokens de Diseño

- Colores: Usa variables CSS del sistema (`--primary`, `--foreground`, etc.)
- Animaciones: Framer Motion con springs (stiffness: 300-400)
- Espaciado: Sistema de 4px (gap-2 = 8px, gap-4 = 16px)
- Bordes: `rounded-xl` para cards, `rounded-lg` para elementos internos

## 📊 Mock Data

El archivo `data/mockData.ts` contiene:
- 7 pedidos de prueba variados
- 6 transacciones históricas
- Datos de ventas por hora
- Resumen por método de pago

Para desactivar mocks, cambiar `enableMock: false` en el hook.

## 🎯 Features

- ✅ 6 métodos de pago (Efectivo, Yape, Plin, Tarjetas, Transferencia)
- ✅ 3 tipos de comprobante (Boleta, Nota Venta, Sin Doc)
- ✅ Cálculo automático de vuelto
- ✅ Filtros por tipo de pedido
- ✅ Animaciones fluidas
- ✅ Responsive (3 cols → stacked en móvil)
- ✅ Toast notifications
- ✅ Pre-cuenta imprimible
