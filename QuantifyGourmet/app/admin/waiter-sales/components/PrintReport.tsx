"use client"

import { forwardRef } from "react"
import type { WaiterKardex } from "../types/waiter.types"
import { format } from "date-fns"
import { es } from "date-fns/locale"

interface PrintReportProps {
  kardex: WaiterKardex
}

export const PrintReport = forwardRef<HTMLDivElement, PrintReportProps>(
  ({ kardex }, ref) => {
    const horasTrabajadas = Math.floor(kardex.duracionMinutos / 60)
    const minutosRestantes = kardex.duracionMinutos % 60

    return (
      <div ref={ref} className="hidden print:block p-8 max-w-3xl mx-auto">
        {/* Header */}
        <div className="text-center border-b-2 border-black pb-4 mb-6">
          <h1 className="text-2xl font-bold uppercase tracking-wide">
            Quantify Gourmet
          </h1>
          <p className="text-sm text-gray-600">{kardex.sedeNombre}</p>
          <p className="text-xs text-gray-500 mt-1">
            RUC: 20123456789
          </p>
        </div>

        {/* Título */}
        <div className="text-center mb-6">
          <h2 className="text-xl font-bold uppercase">
            Reporte de Ventas por Mozo
          </h2>
          <p className="text-lg font-medium mt-1">
            {kardex.mozoNombre}
          </p>
          <p className="text-sm text-gray-600">
            {format(new Date(kardex.fechaInicio), "dd/MM/yyyy", { locale: es })} - {format(new Date(kardex.fechaFin), "dd/MM/yyyy", { locale: es })}
          </p>
        </div>

        {/* Resumen */}
        <div className="bg-gray-50 p-4 rounded-lg mb-6">
          <h3 className="font-bold text-sm uppercase tracking-wide mb-3 border-b border-gray-300 pb-1">
            Resumen del Turno
          </h3>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-xs text-gray-500">Total Ventas</p>
              <p className="text-xl font-bold">S/ {kardex.totalVentas.toFixed(2)}</p>
            </div>
            <div>
              <p className="text-xs text-gray-500">Cantidad de Pedidos</p>
              <p className="text-xl font-bold">{kardex.cantidadPedidos}</p>
            </div>
            <div>
              <p className="text-xs text-gray-500">Ticket Promedio</p>
              <p className="text-xl font-bold">S/ {kardex.ticketPromedio.toFixed(2)}</p>
            </div>
            <div>
              <p className="text-xs text-gray-500">Horas Trabajadas</p>
              <p className="text-xl font-bold">{horasTrabajadas}h {minutosRestantes}m</p>
            </div>
          </div>
        </div>

        {/* Desglose */}
        <div className="mb-6">
          <h3 className="font-bold text-sm uppercase tracking-wide mb-3 border-b border-gray-300 pb-1">
            Desglose por Tipo
          </h3>
          <div className="space-y-1">
            <div className="flex justify-between">
              <span>Mesa:</span>
              <span className="font-medium">{kardex.pedidosPorTipo.MESA} pedidos</span>
            </div>
            <div className="flex justify-between">
              <span>Para Llevar:</span>
              <span className="font-medium">{kardex.pedidosPorTipo.LLEVAR} pedidos</span>
            </div>
            <div className="flex justify-between">
              <span>Delivery:</span>
              <span className="font-medium">{kardex.pedidosPorTipo.DELIVERY} pedidos</span>
            </div>
          </div>
        </div>

        {/* Tabla de pedidos */}
        <div className="mb-6">
          <h3 className="font-bold text-sm uppercase tracking-wide mb-3 border-b border-gray-300 pb-1">
            Detalle de Pedidos
          </h3>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-black">
                <th className="text-left py-2">Hora</th>
                <th className="text-left py-2">Código</th>
                <th className="text-left py-2">Tipo</th>
                <th className="text-right py-2">Total</th>
              </tr>
            </thead>
            <tbody>
              {kardex.pedidos.map((pedido) => (
                <tr key={pedido.id} className="border-b border-gray-200">
                  <td className="py-1.5">
                    {format(new Date(pedido.horaCreacion), "HH:mm")}
                  </td>
                  <td className="py-1.5">{pedido.codigo}</td>
                  <td className="py-1.5">{pedido.tipo}</td>
                  <td className="py-1.5 text-right">S/ {pedido.total.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot className="border-t-2 border-black font-bold">
              <tr>
                <td className="py-2" colSpan={3}>TOTAL</td>
                <td className="py-2 text-right">S/ {kardex.totalVentas.toFixed(2)}</td>
              </tr>
            </tfoot>
          </table>
        </div>

        {/* Footer */}
        <div className="mt-12 pt-4 border-t border-gray-300 text-center text-xs text-gray-500">
          <p>Documento generado el {format(new Date(), "dd/MM/yyyy HH:mm")}</p>
          <p className="mt-4">_______________________</p>
          <p className="mt-1">Firma del Mozo</p>
        </div>
      </div>
    )
  }
)

PrintReport.displayName = "PrintReport"
