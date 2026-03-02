"use client"

import { motion } from "framer-motion"
import { CalendarRange, Minus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { format, subDays } from "date-fns"
import { es } from "date-fns/locale"

interface DateFilterProps {
  fechaInicio: string // ISO YYYY-MM-DD
  fechaFin: string // ISO YYYY-MM-DD
  onChange: (range: { fechaInicio: string; fechaFin: string }) => void
}

const quickOptions = [
  { key: "today", label: "Hoy" },
  { key: "yesterday", label: "Ayer" },
  { key: "week", label: "Ultimos 7 dias" },
]

export function DateFilter({ fechaInicio, fechaFin, onChange }: DateFilterProps) {
  const inicioDate = new Date(fechaInicio + "T00:00:00")
  const finDate = new Date(fechaFin + "T00:00:00")
  const today = new Date()
  const yesterday = subDays(today, 1)

  const updateStart = (value: string) => {
    onChange({
      fechaInicio: value,
      fechaFin: value > fechaFin ? value : fechaFin,
    })
  }

  const updateEnd = (value: string) => {
    onChange({
      fechaInicio: value < fechaInicio ? value : fechaInicio,
      fechaFin: value,
    })
  }

  const applyQuickOption = (key: string) => {
    if (key === "today") {
      const now = format(today, "yyyy-MM-dd")
      onChange({ fechaInicio: now, fechaFin: now })
      return
    }

    if (key === "yesterday") {
      const day = format(yesterday, "yyyy-MM-dd")
      onChange({ fechaInicio: day, fechaFin: day })
      return
    }

    const end = format(today, "yyyy-MM-dd")
    const start = format(subDays(today, 6), "yyyy-MM-dd")
    onChange({ fechaInicio: start, fechaFin: end })
  }

  const getActiveOption = () => {
    const start = format(inicioDate, "yyyy-MM-dd")
    const end = format(finDate, "yyyy-MM-dd")
    if (start === format(today, "yyyy-MM-dd") && end === format(today, "yyyy-MM-dd")) return "today"
    if (start === format(yesterday, "yyyy-MM-dd") && end === format(yesterday, "yyyy-MM-dd")) return "yesterday"
    if (start === format(subDays(today, 6), "yyyy-MM-dd") && end === format(today, "yyyy-MM-dd")) return "week"
    return null
  }

  const activeOption = getActiveOption()

  return (
    <div className="w-full rounded-2xl border border-border bg-card p-3 shadow-card">
      <div className="mb-3 flex flex-wrap gap-2">
        {quickOptions.map((opt) => (
          <Button
            key={opt.key}
            variant={activeOption === opt.key ? "default" : "ghost"}
            size="sm"
            onClick={() => applyQuickOption(opt.key)}
            className={cn(
              "h-11 rounded-xl px-4 text-sm",
              activeOption === opt.key && "bg-primary text-primary-foreground"
            )}
          >
            {opt.label}
          </Button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-[1fr_auto_1fr] md:items-end">
        <div className="space-y-1">
          <label htmlFor="fechaInicio" className="text-xs font-semibold text-muted-foreground">
            Desde
          </label>
          <input
            id="fechaInicio"
            type="date"
            value={fechaInicio}
            onChange={(event) => updateStart(event.target.value)}
            className="h-11 w-full rounded-xl border border-border bg-background px-3 text-sm"
          />
        </div>

        <div className="hidden md:flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-secondary text-muted-foreground">
          <Minus className="h-4 w-4" />
        </div>

        <div className="space-y-1">
          <label htmlFor="fechaFin" className="text-xs font-semibold text-muted-foreground">
            Hasta
          </label>
          <input
            id="fechaFin"
            type="date"
            value={fechaFin}
            onChange={(event) => updateEnd(event.target.value)}
            className="h-11 w-full rounded-xl border border-border bg-background px-3 text-sm"
          />
        </div>
      </div>

      <motion.div
        key={`${fechaInicio}-${fechaFin}`}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        className="mt-3 flex items-center gap-2 rounded-xl bg-secondary px-3 py-2 text-sm font-medium text-secondary-foreground"
      >
        <CalendarRange className="h-4 w-4 text-primary" />
        <span>
          {format(inicioDate, "dd MMM yyyy", { locale: es })} - {format(finDate, "dd MMM yyyy", { locale: es })}
        </span>
      </motion.div>
    </div>
  )
}
