# 📊 Módulo Kardex de Mozo

Reporte diario de rendimiento de mozos - QuantifyGourmet

---

## 🎯 Funcionalidades

| Feature | Descripción |
|---------|-------------|
| **Ranking Diario** | Top performers del día con podium animado |
| **Kardex Detallado** | Timeline completo de pedidos por mozo |
| **Búsqueda** | Filtrar pedidos por código, mesa o producto |
| **Heatmap** | Visualización de actividad por hora |
| **Impresión** | Reporte PDF/imprimible profesional |
| **Comparativa** | Vs día anterior y promedio semanal |

---

## 📁 Estructura

```
waiter-sales/
├── page.tsx                 # Página principal
├── components/
│   ├── index.ts            # Exports
│   ├── TopPerformers.tsx   # Podium top 3
│   ├── KardexDetail.tsx    # Vista detallada del mozo
│   ├── TimelineItem.tsx    # Item de pedido expandible
│   ├── DateFilter.tsx      # Selector de fecha
│   └── PrintReport.tsx     # Vista para impresión
├── hooks/
│   └── useWaiterKardex.ts  # Hook principal
├── types/
│   └── waiter.types.ts     # Tipos TypeScript
├── data/
│   └── mockData.ts         # Datos de prueba
├── lib/
│   └── utils.ts            # Helpers
├── BACKEND_GUIDE.md        # Guía para backend
└── README.md               # Este archivo
```

---

## 🚀 Uso

```typescript
import { useWaiterKardex } from "./hooks/useWaiterKardex"

function MyComponent() {
  const {
    kardexList,        // Lista de kardex por mozo
    selectedWaiter,    // Mozo seleccionado (detalle)
    ranking,           // Ranking ordenado por ventas
    statsGlobales,     // Totales del equipo
    selectWaiter,      // Función para seleccionar
    updateFilters,     // Cambiar fecha/sede
  } = useWaiterKardex({ enableMock: true })

  // ...
}
```

---

## 🎨 Diseño

### Vista Principal (Ranking)
```
┌─────────────────────────────────────────────────────────┐
│  🏆 Kardex de Mozos              [📅 Fecha Selector]    │
├─────────────────────────────────────────────────────────┤
│  [💰 Ventas] [📝 Pedidos] [📊 Ticket] [👥 Mozos]       │
├─────────────────────────────────────────────────────────┤
│  🥇 Juan P.      🥈 María G.      🥉 Carlos R.         │
│  S/ 1,240        S/ 980           S/ 845               │
├─────────────────────────────────────────────────────────┤
│  [Lista de Mozos]        │  [Detalle Mozo Seleccionado] │
│  • Juan P.  S/ 1,240     │  👤 Perfil                   │
│  • María G. S/ 980       │  📊 KPIs                     │
│  • Carlos R. S/ 845      │  🔥 Heatmap                  │
│                          │  📋 Timeline de Pedidos      │
└─────────────────────────────────────────────────────────┘
```

### Vista Detalle (Kardex Individual)
```
┌──────────────────────────────────────┐
│  👤 Juan Pérez            [Imprimir]  │
│  🕐 10:30 - 22:15 (11h 45m)          │
├──────────────────────────────────────┤
│  💰 S/ 1,240  📝 23 pedidos          │
│  📊 S/ 54 ticket  🪑 15 mesas        │
├──────────────────────────────────────┤
│  [🔥🔥🔥 Heatmap de actividad 🔥🔥]  │
├──────────────────────────────────────┤
│  📋 Pedidos:                         │
│  10:30 ── P-10234 Mesa 5   S/ 120    │
│  11:15 ── P-10235 Delivery S/ 89     │
│  12:00 ── P-10236 Mesa 12  S/ 245    │
└──────────────────────────────────────┘
```

---

## 🔌 Integración Backend

### 1. Endpoints Necesarios

```
GET /api/waiter-kardex?fecha=2026-02-02&sedeId=xxx
GET /api/waiter-kardex/{mozoId}?fecha=2026-02-02
GET /api/waiter-kardex/{mozoId}/comparison
```

### 2. Desactivar Mocks

En `page.tsx`:
```typescript
const { ... } = useWaiterKardex({ enableMock: false })
```

### 3. Ver guía completa

Ver archivo `BACKEND_GUIDE.md` para:
- Queries SQL optimizados
- Modelo de respuesta JSON
- Índices recomendados
- Ejemplo Spring Boot

---

## 📊 Tipos de Datos

### WaiterKardex (Principal)
```typescript
interface WaiterKardex {
  mozoId: string
  mozoNombre: string
  fecha: string
  totalVentas: number
  cantidadPedidos: number
  ticketPromedio: number
  mesasAtendidas: number
  pedidosPorTipo: { MESA: number, LLEVAR: number, DELIVERY: number }
  ventasPorHora: Array<{ hora: number, ventas: number, pedidos: number }>
  pedidos: PedidoKardex[]
}
```

Ver `types/waiter.types.ts` para tipos completos.

---

## 🧪 Testing

```bash
# Datos mock incluyen:
- 5 mozos de prueba
- 15-35 pedidos por mozo
- Ventas entre S/ 800 - S/ 1,400
- Items variados (pollo, bebidas, entradas)
- Anulaciones ocasionales
```

---

## 🎨 Tokens de Diseño

- Colores: Variables CSS del sistema (`--primary`, `--foreground`)
- Sombras: `shadow-card`, `shadow-card-hover`
- Bordes: `rounded-xl` para cards, `rounded-lg` para items
- Animaciones: Framer Motion con springs

---

## 📝 Changelog

### v1.0 (2026-02-02)
- ✅ MVP completo con ranking y kardex detallado
- ✅ Heatmap de actividad por hora
- ✅ Timeline expandible de pedidos
- ✅ Vista de impresión profesional
- ✅ Guía de backend incluida
