// ============================================
// UTILIDADES - Módulo Cashier
// ============================================

/**
 * Formatea un número como moneda peruana (PEN)
 */
export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("es-PE", {
    style: "currency",
    currency: "PEN",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount)
}

/**
 * Calcula el tiempo transcurrido desde una fecha
 */
export function getElapsedTime(date: string | Date): string {
  const start = typeof date === "string" ? new Date(date) : date
  const now = new Date()
  const diff = Math.floor((now.getTime() - start.getTime()) / 1000 / 60)
  
  if (diff < 1) return "Ahora"
  if (diff < 60) return `${diff}min`
  
  const hours = Math.floor(diff / 60)
  const mins = diff % 60
  return `${hours}h ${mins}m`
}

/**
 * Genera iniciales de un nombre
 */
export function getInitials(name: string): string {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2)
}

/**
 * Trunca texto con ellipsis
 */
export function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text
  return text.slice(0, maxLength) + "..."
}

/**
 * Genera un código de comprobante
 */
export function generateComprobanteNumber(type: "BOLETA" | "FACTURA" | "NOTA_VENTA"): string {
  const prefix = type === "BOLETA" ? "B001" : type === "FACTURA" ? "F001" : "NV01"
  const number = Math.floor(Math.random() * 999999).toString().padStart(6, "0")
  return `${prefix}-${number}`
}
