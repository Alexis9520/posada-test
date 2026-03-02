// ============================================
// MOCK DATA - Kardex de Mozo
// Datos realistas para testing
// ============================================

import type { WaiterKardex, PedidoKardex, WaiterRankingItem, VentaPorHora } from "../types/waiter.types"

// ============================================
// MOZOS DE PRUEBA
// ============================================

export const MOCK_MOZOS = [
  { id: "moz-001", nombre: "Juan Pérez", avatar: "👨‍🍳", sedeId: "sed-001" },
  { id: "moz-002", nombre: "María García", avatar: "👩‍🍳", sedeId: "sed-001" },
  { id: "moz-003", nombre: "Carlos Rodríguez", avatar: "🤵", sedeId: "sed-001" },
  { id: "moz-004", nombre: "Ana López", avatar: "👩‍💼", sedeId: "sed-001" },
  { id: "moz-005", nombre: "Pedro Díaz", avatar: "🧑‍🍳", sedeId: "sed-002" },
  { id: "moz-006", nombre: "Lucía Mendoza", avatar: "👱‍♀️", sedeId: "sed-002" },
]

// ============================================
// PRODUCTOS PARA ITEMS
// ============================================

const PRODUCTOS = [
  // Pollos
  { id: "p-001", nombre: "Pollo a la Brasa 1/4", precio: 25.00, categoria: "POLLO" },
  { id: "p-002", nombre: "Pollo a la Brasa 1/2", precio: 45.00, categoria: "POLLO" },
  { id: "p-003", nombre: "Pollo a la Brasa Entero", precio: 85.00, categoria: "POLLO" },
  { id: "p-004", nombre: "Pollo Broaster", precio: 28.00, categoria: "POLLO" },

  // Criollos
  { id: "p-005", nombre: "Lomo Saltado", precio: 38.00, categoria: "CRIOLLO" },
  { id: "p-006", nombre: "Aji de Gallina", precio: 32.00, categoria: "CRIOLLO" },
  { id: "p-007", nombre: "Arroz Chaufa", precio: 26.00, categoria: "CRIOLLO" },
  { id: "p-008", nombre: "Tallarines Verdes", precio: 28.00, categoria: "CRIOLLO" },

  // Marinos
  { id: "p-009", nombre: "Ceviche de Pescado", precio: 35.00, categoria: "MARINO" },
  { id: "p-010", nombre: "Ceviche Mixto", precio: 42.00, categoria: "MARINO" },
  { id: "p-011", nombre: "Jalea Mixta", precio: 45.00, categoria: "MARINO" },

  // Bebidas
  { id: "p-012", nombre: "Inca Kola 1.5L", precio: 12.00, categoria: "BEBIDA" },
  { id: "p-013", nombre: "Coca Cola 1.5L", precio: 12.00, categoria: "BEBIDA" },
  { id: "p-014", nombre: "Cerveza Cusqueña", precio: 15.00, categoria: "BEBIDA" },
  { id: "p-015", nombre: "Chicha Morada 1L", precio: 14.00, categoria: "BEBIDA" },
  { id: "p-016", nombre: "Limonada Frozen", precio: 18.00, categoria: "BEBIDA" },

  // Entradas
  { id: "p-017", nombre: "Papa a la Huancaína", precio: 18.00, categoria: "ENTRADA" },
  { id: "p-018", nombre: "Tequeños (6 und)", precio: 22.00, categoria: "ENTRADA" },
  { id: "p-019", nombre: "Anticuchos Corazón", precio: 28.00, categoria: "ENTRADA" },
  { id: "p-020", nombre: "Ensalada Mixta", precio: 16.00, categoria: "ENTRADA" },
]

// ============================================
// GENERADOR DE PEDIDOS
// ============================================

function generarPedidos(mozoId: string, cantidad: number, fechaBase: Date): PedidoKardex[] {
  const pedidos: PedidoKardex[] = []
  const horaInicio = 12 // 12pm
  const horaFin = 23 // 11pm

  const metodos = ["EFECTIVO", "YAPE", "TARJETA_DEBITO", "PLIN", "TARJETA_CREDITO"] as const

  for (let i = 0; i < cantidad; i++) {
    // Generación de hora distribuida (más carga en almuerzo y cena)
    let hora = horaInicio + Math.floor(Math.random() * (horaFin - horaInicio))
    // Boostear horas pico (1pm-3pm y 7pm-9pm)
    if (Math.random() > 0.7) {
      hora = Math.random() > 0.5 ? 13 + Math.floor(Math.random() * 2) : 19 + Math.floor(Math.random() * 2)
    }

    const minuto = Math.floor(Math.random() * 60)
    const fechaHora = new Date(fechaBase)
    fechaHora.setHours(hora, minuto)

    const tipo = Math.random() > 0.7 ? "MESA" : Math.random() > 0.5 ? "LLEVAR" : "DELIVERY"
    const numItems = tipo === "MESA" ? 2 + Math.floor(Math.random() * 5) : 1 + Math.floor(Math.random() * 3)
    const items: PedidoKardex["items"] = []

    let subtotal = 0
    for (let j = 0; j < numItems; j++) {
      const prod = PRODUCTOS[Math.floor(Math.random() * PRODUCTOS.length)]
      const cantidad = 1 + Math.floor(Math.random() * 2) // 1 o 2 items usualmente

      items.push({
        id: `item-${mozoId}-${i}-${j}`,
        productoId: prod.id,
        productoNombre: prod.nombre,
        cantidad,
        precioUnitario: prod.precio,
        subtotal: prod.precio * cantidad,
        notas: Math.random() > 0.9 ? "Sin cebolla" : Math.random() > 0.95 ? "Bien cocido" : undefined,
      })
      subtotal += prod.precio * cantidad
    }

    const total = subtotal

    const metodoPago = metodos[Math.floor(Math.random() * metodos.length)]

    // Items anulados (ocasionalmente)
    const itemsAnulados: PedidoKardex["itemsAnulados"] = []
    if (Math.random() > 0.95) {
      const prodAnulado = PRODUCTOS[Math.floor(Math.random() * PRODUCTOS.length)]
      itemsAnulados.push({
        itemId: `item-anulado-${i}`,
        productoNombre: prodAnulado.nombre,
        cantidad: 1,
        monto: prodAnulado.precio,
        motivo: Math.random() > 0.5 ? "Cliente cambió de opinión" : "Error de digitación",
        anuladoEn: new Date(fechaHora.getTime() + 5 * 60000).toISOString(),
      })
    }

    pedidos.push({
      id: `ped-${mozoId}-${i}`,
      codigo: `P-${10234 + i + Math.floor(Math.random() * 1000)}`,
      tipo,
      estado: "PAGADO",
      horaCreacion: fechaHora.toISOString(),
      horaCierre: new Date(fechaHora.getTime() + (30 + Math.random() * 60) * 60000).toISOString(),
      duracionMinutos: 30 + Math.floor(Math.random() * 60),
      mesaNumero: tipo === "MESA" ? `M-${1 + Math.floor(Math.random() * 20)}` : undefined,
      clienteNombre: tipo !== "MESA" ? `Cliente Frecuente ${i + 1}` : undefined,
      subtotal,
      descuento: 0,
      total,
      // propina removed
      metodoPago,
      items,
      itemsAnulados: itemsAnulados.length > 0 ? itemsAnulados : undefined,
      notas: Math.random() > 0.9 ? "Atención especial" : undefined,
    })
  }

  return pedidos.sort((a, b) => new Date(a.horaCreacion).getTime() - new Date(b.horaCreacion).getTime())
}

// ============================================
// GENERAR VENTAS POR HORA
// ============================================

function generarVentasPorHora(pedidos: PedidoKardex[]): VentaPorHora[] {
  const ventasPorHora: Record<number, { ventas: number; pedidos: number }> = {}

  for (let h = 10; h <= 23; h++) {
    ventasPorHora[h] = { ventas: 0, pedidos: 0 }
  }

  pedidos.forEach(p => {
    const hora = new Date(p.horaCreacion).getHours()
    if (ventasPorHora[hora]) {
      ventasPorHora[hora].ventas += p.total
      ventasPorHora[hora].pedidos += 1
    }
  })

  return Object.entries(ventasPorHora).map(([hora, data]) => ({
    hora: parseInt(hora),
    horaLabel: `${hora}:00`,
    ventas: data.ventas,
    pedidos: data.pedidos,
  }))
}

// ============================================
// KARDEX COMPLETOS POR MOZO
// ============================================

export function generarMockKardex(fecha: string = new Date().toISOString().split("T")[0]): WaiterKardex[] {
  const fechaBase = new Date(fecha)

  return MOCK_MOZOS.map((mozo) => {
    // Variar cantidad de pedidos por mozo para hacerlo realista
    const basePedidos = Math.random() > 0.5 ? 25 : 15
    const cantidadPedidos = basePedidos + Math.floor(Math.random() * 20)

    const pedidos = generarPedidos(mozo.id, cantidadPedidos, fechaBase)

    const totalVentas = pedidos.reduce((sum, p) => sum + p.total, 0)

    const cantidadItems = pedidos.reduce((sum, p) => sum + p.items.reduce((s, i) => s + i.cantidad, 0), 0)
    const mesasAtendidas = new Set(pedidos.filter(p => p.mesaNumero).map(p => p.mesaNumero)).size

    const horaInicio = pedidos.length > 0 ? pedidos[0].horaCreacion : undefined
    const horaFin = pedidos.length > 0 ? pedidos[pedidos.length - 1].horaCierre : undefined

    // Calcular duración
    let duracionMinutos = 0
    if (horaInicio && horaFin) {
      duracionMinutos = Math.floor((new Date(horaFin).getTime() - new Date(horaInicio).getTime()) / 60000)
    }

    // Pedidos por tipo
    const pedidosPorTipo = {
      MESA: pedidos.filter(p => p.tipo === "MESA").length,
      LLEVAR: pedidos.filter(p => p.tipo === "LLEVAR").length,
      DELIVERY: pedidos.filter(p => p.tipo === "DELIVERY").length,
    }

    return {
      mozoId: mozo.id,
      mozoNombre: mozo.nombre,
      mozoAvatar: mozo.avatar,
      sedeId: mozo.sedeId,
      sedeNombre: "Pollería Principal",
      fecha,
      horaInicio,
      horaFin,
      duracionMinutos,
      totalVentas,
      cantidadPedidos,
      ticketPromedio: totalVentas / (cantidadPedidos || 1),
      cantidadItems,
      mesasAtendidas,

      pedidosPorTipo,
      ventasPorHora: generarVentasPorHora(pedidos),
      pedidos,
    }
  }).sort((a, b) => b.totalVentas - a.totalVentas) // Ordenar por ventas descendente
}

// ============================================
// RANKING DATA
// ============================================

export function generarMockRanking(fecha: string = new Date().toISOString().split("T")[0]): WaiterRankingItem[] {
  const kardex = generarMockKardex(fecha)

  return kardex.map((k, index) => ({
    mozoId: k.mozoId,
    mozoNombre: k.mozoNombre,
    mozoAvatar: k.mozoAvatar,
    posicion: index + 1,
    totalVentas: k.totalVentas,
    cantidadPedidos: k.cantidadPedidos,
    ticketPromedio: k.ticketPromedio,
    cantidadItems: k.cantidadItems,
    tendencia: Math.random() > 0.5 ? "up" : Math.random() > 0.5 ? "down" : "same",
    cambioPorcentaje: Math.floor(Math.random() * 20),
  }))
}

// ============================================
// DATOS ESTÁTICOS PARA FECHA ESPECÍFICA
// ============================================

export const MOCK_KARDEX_HOY = generarMockKardex("2026-02-02")
export const MOCK_RANKING_HOY = generarMockRanking("2026-02-02")

// ============================================
// COMPARATIVA HISTÓRICA
// ============================================

export const MOCK_COMPARATIVA = MOCK_MOZOS.map(mozo => ({
  mozoId: mozo.id,
  mozoNombre: mozo.nombre,
  hoy: {
    ventas: 1200 + Math.floor(Math.random() * 800),
    pedidos: 20 + Math.floor(Math.random() * 15),
  },
  ayer: {
    ventas: 1100 + Math.floor(Math.random() * 700),
    pedidos: 18 + Math.floor(Math.random() * 12),
  },
  promedioSemana: {
    ventas: 1150 + Math.floor(Math.random() * 600),
    pedidos: 19 + Math.floor(Math.random() * 10),
  },
}))
