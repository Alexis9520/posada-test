import {
  endOfDay,
  endOfMonth,
  endOfWeek,
  format,
  isWithinInterval,
  parseISO,
  startOfDay,
  startOfMonth,
  startOfWeek,
} from "date-fns";

export function toYmd(date: Date): string {
  return format(date, "yyyy-MM-dd");
}

export function monthRange(date: Date): { desde: string; hasta: string; start: Date; end: Date } {
  const start = startOfMonth(date);
  const end = endOfMonth(date);
  return { start, end, desde: toYmd(start), hasta: toYmd(end) };
}

export function monthGridRange(date: Date, weekStartsOn: 0 | 1 = 1): { start: Date; end: Date } {
  const start = startOfWeek(startOfMonth(date), { weekStartsOn });
  const end = endOfWeek(endOfMonth(date), { weekStartsOn });
  return { start, end };
}

export function weekRange(date: Date, weekStartsOn: 0 | 1 = 1): { desde: string; hasta: string; start: Date; end: Date } {
  const start = startOfWeek(date, { weekStartsOn });
  const end = endOfWeek(date, { weekStartsOn });
  return { start, end, desde: toYmd(start), hasta: toYmd(end) };
}

export function menuCoversDate(menu: { fechaInicio: string; fechaFin?: string | null }, date: Date): boolean {
  const start = startOfDay(parseISO(menu.fechaInicio));
  const end = endOfDay(parseISO(menu.fechaFin ?? menu.fechaInicio));
  return isWithinInterval(date, { start, end });
}
