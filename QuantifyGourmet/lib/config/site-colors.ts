export type SedeKey = "sede-polleria" | "sede-restaurante";

export type SedeColors = {
  primary: string;
  secondary: string;
  accent: string;
  gradient: string;
  icon: string;
  name: string;
};

export const SEDE_COLORS: Record<SedeKey, SedeColors> = {
  "sede-polleria": {
    primary: "#F97316",
    secondary: "#FED7AA",
    accent: "#EA580C",
    gradient: "from-orange-500 to-red-500",
    icon: "🍗",
    name: "Pollería Principal",
  },
  "sede-restaurante": {
    primary: "#10B981",
    secondary: "#A7F3D0",
    accent: "#059669",
    gradient: "from-emerald-500 to-teal-500",
    icon: "🍽️",
    name: "Restaurante",
  },
};

export function inferSedeKeyFromNombre(nombre?: string | null): SedeKey {
  const n = (nombre ?? "").toLowerCase();
  if (n.includes("poller") || n.includes("pollo")) return "sede-polleria";
  return "sede-restaurante";
}
