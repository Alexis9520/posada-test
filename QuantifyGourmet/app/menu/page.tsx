"use client";

import { useEffect, useMemo, useState, useRef, useCallback, createContext, useContext } from "react";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import {
  ChefHat,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Coffee,
  Contrast,
  Flame,
  GlassWater,
  Heart,
  Loader2,
  MapPin,
  Moon,
  MoreVertical,
  Pizza,
  Search,
  Soup,
  Sparkles,
  Star,
  Store,
  Sun,
  Timer,
  Type,
  Utensils,
  UtensilsCrossed,
  Wine,
  X,
} from "lucide-react";
import {
  publicMenusApi,
  type PublicMenuResponse,
  type PublicSedeMenuStatus,
} from "@/lib/api/public-menus";
import type { MenuItemResponse } from "@/lib/types/menus";
import { cn } from "@/lib/utils";

// ============================================
// SISTEMA DE TEMAS (Dark/Light/Alto Contraste)
// ============================================

type ThemeMode = "light" | "dark" | "high-contrast";
type FontSize = "small" | "normal" | "large" | "extra-large";

interface ThemeContextType {
  mode: ThemeMode;
  fontSize: FontSize;
  setMode: (mode: ThemeMode) => void;
  setFontSize: (size: FontSize) => void;
  togglePanel: () => void;
  isPanelOpen: boolean;
}

const ThemeContext = createContext<ThemeContextType | null>(null);

function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("useTheme must be used within ThemeProvider");
  return context;
}

// Hook para persistir en localStorage
function usePersistentState<T>(key: string, defaultValue: T): [T, (value: T) => void] {
  const [state, setState] = useState<T>(defaultValue);
  
  useEffect(() => {
    const saved = localStorage.getItem(key);
    if (saved) {
      try {
        setState(JSON.parse(saved));
      } catch {
        setState(defaultValue);
      }
    }
  }, [key, defaultValue]);

  const setPersistentState = useCallback((value: T) => {
    setState(value);
    localStorage.setItem(key, JSON.stringify(value));
  }, [key]);

  return [state, setPersistentState];
}

// Configuración de temas
const THEME_CONFIG = {
  light: {
    bg: "bg-gray-50",
    card: "bg-white",
    cardBorder: "border-gray-200",
    text: "text-gray-900",
    textSecondary: "text-gray-600",
    textMuted: "text-gray-500",
    inputBg: "bg-white",
    inputBorder: "border-gray-200",
    shadow: "shadow-gray-200/50",
    heroGradient: "from-orange-50 to-amber-50",
    filterInactive: "bg-white border-gray-200 text-gray-600",
    filterActiveBg: "",
    availableBadge: "bg-emerald-100 text-emerald-600",
    errorBg: "bg-red-50",
    errorText: "text-red-600",
    errorBorder: "border-red-200",
  },
  dark: {
    bg: "bg-[#0f0f0f]",
    card: "bg-[#1a1a1a]",
    cardBorder: "border-zinc-800",
    text: "text-white",
    textSecondary: "text-zinc-300",
    textMuted: "text-zinc-400",
    inputBg: "bg-zinc-900/80",
    inputBorder: "border-zinc-800",
    shadow: "shadow-black/20",
    heroGradient: "from-zinc-900 via-orange-950/30 to-[#0f0f0f]",
    filterInactive: "bg-zinc-900/50 border-zinc-800 text-zinc-400",
    filterActiveBg: "",
    availableBadge: "bg-emerald-500/20 text-emerald-400",
    errorBg: "bg-red-500/10",
    errorText: "text-red-400",
    errorBorder: "border-red-500/30",
  },
  "high-contrast": {
    bg: "bg-white",
    card: "bg-white",
    cardBorder: "border-black",
    text: "text-black",
    textSecondary: "text-black",
    textMuted: "text-gray-700",
    inputBg: "bg-white",
    inputBorder: "border-black",
    shadow: "shadow-gray-400",
    heroGradient: "from-yellow-100 to-white",
    filterInactive: "bg-white border-black text-black",
    filterActiveBg: "bg-black text-white",
    availableBadge: "bg-black text-white border border-black",
    errorBg: "bg-yellow-100",
    errorText: "text-black",
    errorBorder: "border-black",
  },
};

// Configuración de tamaños de fuente
const FONT_SIZE_CONFIG: Record<FontSize, { base: string; title: string; subtitle: string; body: string; small: string }> = {
  small: {
    base: "text-[14px]",
    title: "text-3xl",
    subtitle: "text-lg",
    body: "text-sm",
    small: "text-xs",
  },
  normal: {
    base: "text-[15px]",
    title: "text-4xl",
    subtitle: "text-xl",
    body: "text-[15px]",
    small: "text-sm",
  },
  large: {
    base: "text-[17px]",
    title: "text-5xl",
    subtitle: "text-2xl",
    body: "text-[17px]",
    small: "text-[15px]",
  },
  "extra-large": {
    base: "text-xl",
    title: "text-6xl",
    subtitle: "text-3xl",
    body: "text-xl",
    small: "text-lg",
  },
};

// ============================================
// TIPOS Y CONFIGURACIÓN DE CATEGORÍAS
// ============================================

type CategoriaFiltro = {
  id: string;
  nombre: string;
  icono: React.ReactNode;
  color: string;
  bgColor: string;
  keywords: string[];
};

const CATEGORIAS_FILTRO: CategoriaFiltro[] = [
  {
    id: "Todos",
    nombre: "Todos",
    icono: <UtensilsCrossed className="h-5 w-5" />,
    color: "text-orange-600",
    bgColor: "bg-orange-500",
    keywords: [],
  },
  {
    id: "SEGUNDOS",
    nombre: "Segundos",
    icono: <ChefHat className="h-5 w-5" />,
    color: "text-amber-600",
    bgColor: "bg-amber-500",
    keywords: ["segundo", "plato", "fuerte"],
  },
  {
    id: "SOPAS",
    nombre: "Sopas",
    icono: <Soup className="h-5 w-5" />,
    color: "text-orange-600",
    bgColor: "bg-orange-400",
    keywords: ["sopa", "caldo", "crema"],
  },
  {
    id: "PARRILLAS",
    nombre: "Parrillas",
    icono: <Flame className="h-5 w-5" />,
    color: "text-red-600",
    bgColor: "bg-red-500",
    keywords: ["parrilla", "carne", "asado", "grill"],
  },
  {
    id: "POLLOS",
    nombre: "Pollos",
    icono: <Utensils className="h-5 w-5" />,
    color: "text-yellow-600",
    bgColor: "bg-yellow-500",
    keywords: ["pollo", "ave", "brasa"],
  },
  {
    id: "CHAUFAS",
    nombre: "Chaufas",
    icono: <Pizza className="h-5 w-5" />,
    color: "text-green-600",
    bgColor: "bg-green-500",
    keywords: ["chaufa", "arroz", "frito"],
  },
  {
    id: "COMBOS",
    nombre: "Combos",
    icono: <Sparkles className="h-5 w-5" />,
    color: "text-purple-600",
    bgColor: "bg-purple-500",
    keywords: ["combo", "menu", "oferta", "promo"],
  },
  {
    id: "BEBIDAS",
    nombre: "Bebidas",
    icono: <GlassWater className="h-5 w-5" />,
    color: "text-cyan-600",
    bgColor: "bg-cyan-500",
    keywords: ["bebida", "refresco", "gaseosa", "agua", "jugo"],
  },
  {
    id: "LICORES",
    nombre: "Licores",
    icono: <Wine className="h-5 w-5" />,
    color: "text-rose-600",
    bgColor: "bg-rose-500",
    keywords: ["licor", "alcohol", "cerveza", "vino", "trago"],
  },
  {
    id: "MATES",
    nombre: "Mates",
    icono: <Coffee className="h-5 w-5" />,
    color: "text-emerald-600",
    bgColor: "bg-emerald-500",
    keywords: ["mate", "infusion", "te", "caliente"],
  },
];

// ============================================
// UTILIDADES
// ============================================

function formatMenuDate(ymd: string) {
  const date = new Date(`${ymd}T12:00:00`);
  return format(date, "EEEE d 'de' MMMM", { locale: es });
}

function getErrorMessage(error: unknown, fallback: string) {
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return fallback;
}

function detectarCategoria(item: MenuItemResponse): string {
  const nombre = item.productoNombre.toLowerCase();
  const seccion = (item.seccion || "").toLowerCase();
  
  for (const categoria of CATEGORIAS_FILTRO) {
    if (categoria.id === "Todos") continue;
    
    if (seccion && categoria.keywords.some(k => seccion.includes(k))) {
      return categoria.id;
    }
    
    if (categoria.keywords.some(k => nombre.includes(k))) {
      return categoria.id;
    }
  }
  
  return "Otros";
}

// ============================================
// COMPONENTE: PANEL DE ACCESIBILIDAD
// ============================================

function AccessibilityPanel() {
  const { mode, fontSize, setMode, setFontSize, isPanelOpen, togglePanel } = useTheme();
  const fonts = FONT_SIZE_CONFIG[fontSize];

  if (!isPanelOpen) {
    return (
      <button
        onClick={togglePanel}
        className={cn(
          "fixed right-4 bottom-24 z-50 flex h-14 w-14 items-center justify-center rounded-full shadow-xl transition-all duration-300 hover:scale-110",
          mode === "dark" 
            ? "bg-orange-500 text-white shadow-orange-500/30" 
            : mode === "high-contrast"
            ? "bg-black text-white border-2 border-black"
            : "bg-orange-500 text-white shadow-orange-500/30"
        )}
        aria-label="Abrir opciones de accesibilidad"
      >
        <Type className="h-6 w-6" />
      </button>
    );
  }

  return (
    <div className={cn(
      "fixed right-4 bottom-24 z-50 w-80 rounded-3xl shadow-2xl overflow-hidden animate-in slide-in-from-right-5 duration-300",
      mode === "dark" ? "bg-zinc-900 border border-zinc-800" :
      mode === "high-contrast" ? "bg-white border-2 border-black" :
      "bg-white border border-gray-200"
    )}>
      {/* Header */}
      <div className={cn(
        "flex items-center justify-between p-4 border-b",
        mode === "dark" ? "border-zinc-800" :
        mode === "high-contrast" ? "border-black" :
        "border-gray-100"
      )}>
        <div className="flex items-center gap-2">
          <Contrast className={cn(
            "h-5 w-5",
            mode === "dark" ? "text-orange-400" :
            mode === "high-contrast" ? "text-black" :
            "text-orange-500"
          )} />
          <span className={cn(
            "font-bold",
            mode === "dark" ? "text-white" :
            mode === "high-contrast" ? "text-black" :
            "text-gray-800"
          )}>
            Accesibilidad
          </span>
        </div>
        <button 
          onClick={togglePanel}
          className={cn(
            "p-1 rounded-full transition",
            mode === "dark" ? "text-zinc-400 hover:bg-zinc-800" :
            mode === "high-contrast" ? "text-black hover:bg-gray-100" :
            "text-gray-400 hover:bg-gray-100"
          )}
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="p-4 space-y-5">
        {/* Selector de Tema */}
        <div className="space-y-3">
          <label className={cn(
            "text-xs font-semibold uppercase tracking-wider",
            mode === "dark" ? "text-zinc-400" :
            mode === "high-contrast" ? "text-black" :
            "text-gray-500"
          )}>
            Tema Visual
          </label>
          <div className="grid grid-cols-3 gap-2">
            <button
              onClick={() => setMode("light")}
              className={cn(
                "flex flex-col items-center gap-2 p-3 rounded-2xl border-2 transition-all",
                mode === "light"
                  ? "border-orange-500 bg-orange-50"
                  : mode === "high-contrast"
                  ? "border-gray-300 hover:border-black"
                  : "border-gray-200 hover:border-gray-300"
              )}
            >
              <Sun className={cn(
                "h-6 w-6",
                mode === "light" ? "text-orange-500" :
                mode === "dark" ? "text-zinc-400" :
                "text-black"
              )} />
              <span className={cn(
                "text-xs font-medium",
                mode === "light" ? "text-orange-600" :
                mode === "dark" ? "text-zinc-400" :
                "text-black"
              )}>Claro</span>
            </button>
            
            <button
              onClick={() => setMode("dark")}
              className={cn(
                "flex flex-col items-center gap-2 p-3 rounded-2xl border-2 transition-all",
                mode === "dark"
                  ? "border-orange-500 bg-orange-500/10"
                  : mode === "high-contrast"
                  ? "border-gray-300 hover:border-black"
                  : "border-gray-200 hover:border-gray-300"
              )}
            >
              <Moon className={cn(
                "h-6 w-6",
                mode === "dark" ? "text-orange-400" :
                mode === "high-contrast" ? "text-black" :
                "text-gray-600"
              )} />
              <span className={cn(
                "text-xs font-medium",
                mode === "dark" ? "text-orange-400" :
                mode === "high-contrast" ? "text-black" :
                "text-gray-600"
              )}>Oscuro</span>
            </button>
            
            <button
              onClick={() => setMode("high-contrast")}
              className={cn(
                "flex flex-col items-center gap-2 p-3 rounded-2xl border-2 transition-all",
                mode === "high-contrast"
                  ? "border-black bg-yellow-100"
                  : "border-gray-200 hover:border-gray-300"
              )}
            >
              <Contrast className={cn(
                "h-6 w-6",
                mode === "high-contrast" ? "text-black" :
                mode === "dark" ? "text-zinc-400" :
                "text-gray-600"
              )} />
              <span className={cn(
                "text-xs font-medium",
                mode === "high-contrast" ? "text-black" :
                mode === "dark" ? "text-zinc-400" :
                "text-gray-600"
              )}>Alto Contraste</span>
            </button>
          </div>
        </div>

        {/* Selector de Tamaño de Fuente */}
        <div className="space-y-3">
          <label className={cn(
            "text-xs font-semibold uppercase tracking-wider",
            mode === "dark" ? "text-zinc-400" :
            mode === "high-contrast" ? "text-black" :
            "text-gray-500"
          )}>
            Tamaño de Texto
          </label>
          <div className={cn(
            "flex items-center gap-3 p-1 rounded-2xl",
            mode === "dark" ? "bg-zinc-800" :
            mode === "high-contrast" ? "bg-gray-100 border border-black" :
            "bg-gray-100"
          )}>
            <button
              onClick={() => setFontSize("small")}
              className={cn(
                "flex-1 py-2.5 px-3 rounded-xl text-xs font-medium transition-all",
                fontSize === "small"
                  ? mode === "high-contrast"
                    ? "bg-black text-white"
                    : "bg-white text-gray-800 shadow-sm"
                  : mode === "dark"
                  ? "text-zinc-400 hover:text-white"
                  : "text-gray-500 hover:text-gray-700"
              )}
            >
              Pequeño
            </button>
            <button
              onClick={() => setFontSize("normal")}
              className={cn(
                "flex-1 py-2.5 px-3 rounded-xl text-sm font-medium transition-all",
                fontSize === "normal"
                  ? mode === "high-contrast"
                    ? "bg-black text-white"
                    : "bg-white text-gray-800 shadow-sm"
                  : mode === "dark"
                  ? "text-zinc-400 hover:text-white"
                  : "text-gray-500 hover:text-gray-700"
              )}
            >
              Normal
            </button>
            <button
              onClick={() => setFontSize("large")}
              className={cn(
                "flex-1 py-2.5 px-3 rounded-xl text-base font-medium transition-all",
                fontSize === "large"
                  ? mode === "high-contrast"
                    ? "bg-black text-white"
                    : "bg-white text-gray-800 shadow-sm"
                  : mode === "dark"
                  ? "text-zinc-400 hover:text-white"
                  : "text-gray-500 hover:text-gray-700"
              )}
            >
              Grande
            </button>
            <button
              onClick={() => setFontSize("extra-large")}
              className={cn(
                "flex-1 py-2.5 px-3 rounded-xl text-lg font-medium transition-all",
                fontSize === "extra-large"
                  ? mode === "high-contrast"
                    ? "bg-black text-white"
                    : "bg-white text-gray-800 shadow-sm"
                  : mode === "dark"
                  ? "text-zinc-400 hover:text-white"
                  : "text-gray-500 hover:text-gray-700"
              )}
            >
              XL
            </button>
          </div>
        </div>

        {/* Preview */}
        <div className={cn(
          "p-4 rounded-2xl",
          mode === "dark" ? "bg-zinc-800" :
          mode === "high-contrast" ? "bg-yellow-50 border border-black" :
          "bg-gray-50"
        )}>
          <p className={cn(
            "font-bold mb-1",
            fonts.title,
            mode === "dark" ? "text-white" :
            mode === "high-contrast" ? "text-black" :
            "text-gray-800"
          )}>
            Vista previa
          </p>
          <p className={cn(
            fonts.body,
            mode === "dark" ? "text-zinc-400" :
            mode === "high-contrast" ? "text-black" :
            "text-gray-600"
          )}>
            Así se verá el texto en el menú
          </p>
        </div>
      </div>
    </div>
  );
}

// ============================================
// COMPONENTES PRINCIPALES
// ============================================

// Card de producto
function MenuItemCard({ 
  item, 
  categoriaInfo,
}: { 
  item: MenuItemResponse;
  categoriaInfo: CategoriaFiltro;
}) {
  const { mode } = useTheme();
  const fonts = FONT_SIZE_CONFIG[useTheme().fontSize];
  const theme = THEME_CONFIG[mode];
  
  const finalPrice = item.precioFinal ?? item.precioBase ?? 0;
  const hasOffer = item.precioEspecial != null && item.precioBase != null;
  const discountPercent = hasOffer && item.precioBase && item.precioBase > 0
    ? Math.max(1, Math.round(((item.precioBase - finalPrice) / item.precioBase) * 100))
    : 0;

  return (
    <article className={cn(
      "group relative flex-shrink-0 w-[260px] overflow-hidden rounded-3xl border transition-all duration-300",
      theme.card,
      theme.cardBorder,
      mode === "dark" ? "hover:border-zinc-700" : "hover:shadow-lg shadow-sm"
    )}>
      {/* Imagen del plato */}
      <div className="relative h-40 overflow-hidden bg-gray-100">
        {item.imagenUrl ? (
          <Image
            src={item.imagenUrl}
            alt={item.productoNombre}
            fill
            sizes="260px"
            className="object-cover transition duration-500 group-hover:scale-110"
          />
        ) : null}
        
        {hasOffer && (
          <div className="absolute top-3 left-3 flex h-10 w-10 items-center justify-center rounded-full bg-red-500 text-white shadow-lg">
            <span className="text-[10px] font-bold leading-none">-{discountPercent}%</span>
          </div>
        )}
        
        <button className="absolute top-3 right-3 flex h-8 w-8 items-center justify-center rounded-full bg-black/30 backdrop-blur-sm text-white hover:bg-black/50 transition">
          <MoreVertical className="h-4 w-4" />
        </button>

        <div className="absolute bottom-3 left-3">
          <span className={cn(
            "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-medium",
            mode === "high-contrast" 
              ? "bg-black text-white border border-black"
              : "bg-white/95 text-gray-800 border border-gray-200 shadow-sm"
          )}>
            <span className={categoriaInfo.color}>{categoriaInfo.icono}</span>
            {item.seccion || categoriaInfo.nombre}
          </span>
        </div>
      </div>

      <div className="p-4 space-y-2">
        <h3 className={cn("font-semibold line-clamp-1", fonts.body, theme.text)}>
          {item.productoNombre}
        </h3>
        
        <div className="flex items-center gap-1">
          {[...Array(5)].map((_, i) => (
            <Star key={i} className={cn(
              "h-3 w-3",
              i < 4 ? "fill-orange-400 text-orange-400" : 
              mode === "dark" ? "text-zinc-700" : "text-gray-300"
            )} />
          ))}
          <span className={cn("ml-1 text-[10px]", theme.textMuted)}>(4.5)</span>
        </div>

        <div className="flex items-center justify-between pt-1">
          <div className="flex items-baseline gap-2">
            <span className={cn("font-bold", fonts.subtitle, theme.text)}>
              S/ {finalPrice.toFixed(0)}
            </span>
            {hasOffer && item.precioBase && (
              <span className={cn("text-xs line-through", theme.textMuted)}>
                S/ {item.precioBase.toFixed(0)}
              </span>
            )}
          </div>
          
          <span className={cn(
            "inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-[10px] font-medium",
            theme.availableBadge,
            mode === "high-contrast" && "border border-black"
          )}>
            <div className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Disponible
          </span>
        </div>
      </div>
    </article>
  );
}

// Carrusel de filtros
function FiltrosCarrusel({
  activeCategory,
  onSelectCategory,
  counts,
}: {
  activeCategory: string;
  onSelectCategory: (id: string) => void;
  counts: Map<string, number>;
}) {
  const { mode } = useTheme();
  const theme = THEME_CONFIG[mode];
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  const checkScroll = useCallback(() => {
    if (!scrollRef.current) return;
    const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current;
    setCanScrollLeft(scrollLeft > 0);
    setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 10);
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.addEventListener("scroll", checkScroll, { passive: true });
    checkScroll();
    return () => el.removeEventListener("scroll", checkScroll);
  }, [checkScroll]);

  const scroll = (direction: "left" | "right") => {
    if (!scrollRef.current) return;
    scrollRef.current.scrollBy({ left: direction === "left" ? -200 : 200, behavior: "smooth" });
  };

  return (
    <div className="relative">
      {canScrollLeft && (
        <button
          onClick={() => scroll("left")}
          className={cn(
            "absolute left-0 top-1/2 -translate-y-1/2 z-10 flex h-8 w-8 items-center justify-center rounded-full shadow-md transition",
            mode === "dark" ? "bg-zinc-800 border-zinc-700 text-white" :
            mode === "high-contrast" ? "bg-white border-black text-black border-2" :
            "bg-white border-gray-200 text-gray-600 border"
          )}
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
      )}

      <div
        ref={scrollRef}
        className="flex gap-2.5 overflow-x-auto px-1 py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden scroll-smooth"
      >
        {CATEGORIAS_FILTRO.map((categoria) => {
          const count = counts.get(categoria.id) || 0;
          const isActive = activeCategory === categoria.id;
          
          return (
            <button
              key={categoria.id}
              onClick={() => onSelectCategory(categoria.id)}
              className={cn(
                "group relative flex-shrink-0 flex items-center gap-2 rounded-2xl px-4 py-3 transition-all duration-300 border hover:scale-105 active:scale-95",
                isActive
                  ? mode === "high-contrast"
                    ? "bg-black text-white border-black"
                    : cn("border-transparent text-white shadow-md", categoria.bgColor)
                  : theme.filterInactive
              )}
            >
              <span className={cn(
                "transition-transform duration-300",
                isActive ? "scale-110" : "group-hover:scale-110",
                isActive && mode !== "high-contrast" ? "text-white" : categoria.color
              )}>
                {categoria.icono}
              </span>
              
              <span className="text-sm font-medium whitespace-nowrap">
                {categoria.nombre}
              </span>
              
              {count > 0 && (
                <span className={cn(
                  "ml-1 rounded-full px-1.5 py-0.5 text-[10px] font-bold",
                  isActive 
                    ? mode === "high-contrast" ? "bg-white text-black" : "bg-white/25 text-white"
                    : mode === "dark" ? "bg-zinc-800 text-zinc-400" : "bg-gray-100 text-gray-500"
                )}>
                  {count}
                </span>
              )}

              {isActive && mode !== "high-contrast" && (
                <span className={cn("absolute -bottom-0.5 left-1/2 -translate-x-1/2 h-1 w-8 rounded-full", categoria.bgColor)} />
              )}
            </button>
          );
        })}
      </div>

      {canScrollRight && (
        <button
          onClick={() => scroll("right")}
          className={cn(
            "absolute right-0 top-1/2 -translate-y-1/2 z-10 flex h-8 w-8 items-center justify-center rounded-full shadow-md transition",
            mode === "dark" ? "bg-zinc-800 border-zinc-700 text-white" :
            mode === "high-contrast" ? "bg-white border-black text-black border-2" :
            "bg-white border-gray-200 text-gray-600 border"
          )}
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}

// Hero Carrusel
type HeroSlide = {
  id: number;
  titulo: string;
  subtitulo: string;
  descripcion: string;
  tag: string;
  color: string;
  bgColor: string;
  lightGradient: string;
  darkGradient: string;
  stats?: { label: string; value: string }[];
};

const HERO_SLIDES: HeroSlide[] = [
  {
    id: 1,
    titulo: "Menu",
    subtitulo: "Premium",
    descripcion: "Descubre los sabores más exquisitos preparados por nuestros chefs",
    tag: "Destacados",
    color: "from-orange-500 to-amber-500",
    bgColor: "bg-orange-500",
    lightGradient: "from-orange-50 to-amber-50",
    darkGradient: "from-zinc-900 via-orange-950/30 to-[#0f0f0f]",
    stats: [
      { label: "Platos", value: "50+" },
      { label: "Chefs", value: "8" },
    ],
  },
  {
    id: 2,
    titulo: "Ofertas",
    subtitulo: "Especiales",
    descripcion: "Aprovecha nuestros combos y promociones de temporada",
    tag: "Promos",
    color: "from-red-500 to-rose-500",
    bgColor: "bg-red-500",
    lightGradient: "from-red-50 to-rose-50",
    darkGradient: "from-zinc-900 via-red-950/30 to-[#0f0f0f]",
    stats: [
      { label: "Descuento", value: "-30%" },
      { label: "Combos", value: "12" },
    ],
  },
  {
    id: 3,
    titulo: "Horario",
    subtitulo: "Extendido",
    descripcion: "Atención todos los días para que disfrutes cuando quieras",
    tag: "Abierto",
    color: "from-emerald-500 to-teal-500",
    bgColor: "bg-emerald-500",
    lightGradient: "from-emerald-50 to-teal-50",
    darkGradient: "from-zinc-900 via-emerald-950/30 to-[#0f0f0f]",
    stats: [
      { label: "Lun-Dom", value: "7am-11pm" },
      { label: "Delivery", value: "24h" },
    ],
  },
  {
    id: 4,
    titulo: "Calidad",
    subtitulo: "Garantizada",
    descripcion: "Ingredientes frescos y seleccionados para ti",
    tag: "Premium",
    color: "from-blue-500 to-indigo-500",
    bgColor: "bg-blue-500",
    lightGradient: "from-blue-50 to-indigo-50",
    darkGradient: "from-zinc-900 via-blue-950/30 to-[#0f0f0f]",
    stats: [
      { label: "Calidad", value: "100%" },
      { label: "Clientes", value: "10K+" },
    ],
  },
];

function HeroCarrusel({ 
  sedeNombre, 
  sedes,
  selectedSedeId,
  onSedeChange,
  loadingSedes 
}: { 
  sedeNombre: string;
  sedes: PublicSedeMenuStatus[];
  selectedSedeId: string;
  onSedeChange: (sedeId: string) => void;
  loadingSedes: boolean;
}) {
  const { mode, fontSize } = useTheme();
  const fonts = FONT_SIZE_CONFIG[fontSize];
  
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);
  const [showSedeDropdown, setShowSedeDropdown] = useState(false);
  const sedeDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (sedeDropdownRef.current && !sedeDropdownRef.current.contains(event.target as Node)) {
        setShowSedeDropdown(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (!isAutoPlaying) return;
    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 5000);
    return () => clearInterval(interval);
  }, [isAutoPlaying]);

  const slide = HERO_SLIDES[currentSlide];
  const isHighContrast = mode === "high-contrast";

  return (
    <div 
      className="relative overflow-hidden rounded-b-[2.5rem]"
      onMouseEnter={() => setIsAutoPlaying(false)}
      onMouseLeave={() => setIsAutoPlaying(true)}
    >
      {/* Background */}
      <div className="absolute inset-0">
        <div className={cn(
          "absolute inset-0 bg-gradient-to-br transition-all duration-1000",
          mode === "dark" ? slide.darkGradient : 
          isHighContrast ? "from-yellow-100 to-white" :
          slide.lightGradient
        )} />
        
        {!isHighContrast && (
          <div className="absolute inset-0">
            <div className={cn(
              "absolute -top-10 -right-10 w-64 h-64 rounded-full blur-[80px] opacity-50 transition-colors duration-1000",
              slide.bgColor
            )} />
            <div className="absolute -bottom-10 -left-10 w-48 h-48 bg-amber-300/30 rounded-full blur-[60px]" />
          </div>
        )}
        
        <div className={cn(
          "absolute inset-0",
          mode === "dark" ? "bg-gradient-to-b from-black/60 via-black/20 to-[#0f0f0f]" :
          "bg-gradient-to-b from-white/60 via-transparent to-gray-50/90"
        )} />
      </div>

      <div className="relative px-5 pt-6 pb-8 min-h-[280px]">
        {/* Top bar */}
        <div className="flex items-center justify-between mb-5">
          <div className="relative" ref={sedeDropdownRef}>
            <button
              onClick={() => setShowSedeDropdown(!showSedeDropdown)}
              disabled={loadingSedes || sedes.length === 0}
              className={cn(
                "flex items-center gap-2 rounded-full pl-1.5 pr-3 py-1.5 transition-all backdrop-blur-sm",
                mode === "dark" 
                  ? "bg-white/10 border border-white/20 hover:bg-white/20" :
                isHighContrast
                  ? "bg-white border-2 border-black hover:bg-yellow-100"
                  : "bg-white/80 border border-gray-200 shadow-sm hover:bg-white hover:shadow-md"
              )}
            >
              <div className="h-8 w-8 rounded-full bg-gradient-to-br from-orange-500 to-amber-500 flex items-center justify-center shadow-sm">
                <Store className="h-4 w-4 text-white" />
              </div>
              <span className={cn(
                "font-semibold max-w-[120px] truncate",
                fonts.small,
                mode === "dark" ? "text-white" :
                isHighContrast ? "text-black" :
                "text-gray-800"
              )}>
                {loadingSedes ? "Cargando..." : sedeNombre}
              </span>
              <ChevronDown className={cn(
                "h-4 w-4 transition-transform duration-200",
                mode === "dark" ? "text-white/70" :
                isHighContrast ? "text-black" :
                "text-gray-500",
                showSedeDropdown && "rotate-180"
              )} />
            </button>

            {showSedeDropdown && sedes.length > 0 && (
              <div className={cn(
                "absolute top-full left-0 mt-2 w-64 rounded-2xl shadow-2xl overflow-hidden z-50 animate-in fade-in zoom-in-95 duration-200",
                mode === "dark" ? "bg-zinc-900 border border-zinc-800" :
                isHighContrast ? "bg-white border-2 border-black" :
                "bg-white border border-gray-200"
              )}>
                <div className={cn(
                  "p-3 border-b",
                  mode === "dark" ? "border-zinc-800" :
                  "border-gray-100"
                )}>
                  <p className={cn(
                    "text-xs font-medium uppercase tracking-wider",
                    mode === "dark" ? "text-zinc-500" :
                    isHighContrast ? "text-black" :
                    "text-gray-500"
                  )}>
                    Selecciona una sede
                  </p>
                </div>
                <div className="max-h-64 overflow-y-auto py-1">
                  {sedes.map((sede) => (
                    <button
                      key={sede.id}
                      onClick={() => {
                        onSedeChange(sede.id);
                        setShowSedeDropdown(false);
                      }}
                      className={cn(
                        "w-full flex items-center gap-3 px-3 py-3 text-left transition-colors",
                        selectedSedeId === sede.id 
                          ? mode === "dark" ? "bg-orange-500/10" :
                            isHighContrast ? "bg-yellow-100" :
                            "bg-orange-50"
                          : mode === "dark" ? "hover:bg-zinc-800" :
                            "hover:bg-gray-50"
                      )}
                    >
                      <div className={cn(
                        "h-10 w-10 rounded-xl flex items-center justify-center",
                        selectedSedeId === sede.id
                          ? mode === "high-contrast" ? "bg-black text-white" : "bg-orange-500 text-white"
                          : mode === "dark" ? "bg-zinc-800 text-zinc-400" :
                            "bg-gray-100 text-gray-500"
                      )}>
                        {sede.tipo === "POLLERIA" ? <ChefHat className="h-5 w-5" /> : <Store className="h-5 w-5" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className={cn(
                          "text-sm font-semibold truncate",
                          selectedSedeId === sede.id
                            ? mode === "high-contrast" ? "text-black" : "text-orange-600"
                            : mode === "dark" ? "text-white" :
                              "text-gray-800"
                        )}>
                          {sede.nombre}
                        </p>
                        <p className={cn(
                          "text-xs",
                          mode === "dark" ? "text-zinc-500" :
                          isHighContrast ? "text-black" :
                          "text-gray-500"
                        )}>
                          {sede.estadoMenuDia === "ACTIVO" ? (
                            <span className="inline-flex items-center gap-1 text-emerald-600">
                              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                              Menú activo
                            </span>
                          ) : (
                            <span className={mode === "dark" ? "text-zinc-500" : "text-gray-400"}>
                              Sin menú activo
                            </span>
                          )}
                        </p>
                      </div>
                      {selectedSedeId === sede.id && (
                        <div className="h-2 w-2 rounded-full bg-orange-500" />
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
          
          <span className={cn(
            "px-3 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-wider",
            isHighContrast ? "bg-black text-white border border-black" :
            "bg-gradient-to-r text-white shadow-sm",
            !isHighContrast && slide.color
          )}>
            {slide.tag}
          </span>
        </div>

        {/* Contenido */}
        <div key={slide.id} className="animate-in fade-in slide-in-from-right-4 duration-500">
          <div className="space-y-0.5">
            <p className={cn(
              "font-semibold uppercase tracking-[0.2em]",
              fonts.small,
              mode === "dark" ? "text-white/60" :
              isHighContrast ? "text-black" :
              "text-gray-500"
            )}>
              {slide.subtitulo}
            </p>
            <h1 className={cn(
              "font-bold bg-gradient-to-r bg-clip-text text-transparent",
              fonts.title,
              isHighContrast ? "text-black" : slide.color
            )}>
              {slide.titulo}
            </h1>
          </div>

          <p className={cn(
            "mt-2 max-w-[280px] leading-relaxed",
            fonts.small,
            mode === "dark" ? "text-zinc-300" :
            isHighContrast ? "text-black font-medium" :
            "text-gray-600"
          )}>
            {slide.descripcion}
          </p>

          {slide.stats && (
            <div className="flex gap-6 mt-4">
              {slide.stats.map((stat, i) => (
                <div key={i} className="text-center">
                  <p className={cn(
                    "font-bold",
                    fonts.subtitle,
                    isHighContrast ? "text-black" : slide.color.split(" ")[0].replace("from-", "text-")
                  )}>
                    {stat.value}
                  </p>
                  <p className={cn(
                    "text-[10px] uppercase tracking-wider",
                    mode === "dark" ? "text-zinc-500" :
                    isHighContrast ? "text-black font-bold" :
                    "text-gray-500"
                  )}>
                    {stat.label}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Indicadores */}
        <div className="flex items-center gap-2 mt-5">
          {HERO_SLIDES.map((s, i) => (
            <button
              key={s.id}
              onClick={() => setCurrentSlide(i)}
              className={cn(
                "h-1.5 rounded-full transition-all duration-300",
                i === currentSlide 
                  ? cn("w-6", isHighContrast ? "bg-black" : s.bgColor)
                  : mode === "dark" ? "w-1.5 bg-white/30 hover:bg-white/50" :
                    "w-1.5 bg-gray-300 hover:bg-gray-400"
              )}
            />
          ))}
        </div>

        {/* Botones */}
        <div className="absolute right-5 bottom-6 flex gap-2">
          <button
            onClick={() => setCurrentSlide((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length)}
            className={cn(
              "flex h-9 w-9 items-center justify-center rounded-full backdrop-blur-sm transition",
              mode === "dark" ? "bg-white/10 border border-white/20 text-white hover:bg-white/20" :
              isHighContrast ? "bg-white border-2 border-black text-black hover:bg-yellow-100" :
              "bg-white/80 border border-gray-200 text-gray-600 shadow-sm hover:bg-white"
            )}
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            onClick={() => setCurrentSlide((prev) => (prev + 1) % HERO_SLIDES.length)}
            className={cn(
              "flex h-9 w-9 items-center justify-center rounded-full backdrop-blur-sm transition",
              mode === "dark" ? "bg-white/10 border border-white/20 text-white hover:bg-white/20" :
              isHighContrast ? "bg-white border-2 border-black text-black hover:bg-yellow-100" :
              "bg-white/80 border border-gray-200 text-gray-600 shadow-sm hover:bg-white"
            )}
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================
// PÁGINA PRINCIPAL
// ============================================

export default function MenuHubPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const querySedeId = searchParams.get("sede");
  const scrollRef = useRef<HTMLDivElement>(null);

  const [mode, setMode] = usePersistentState<ThemeMode>("menu-theme", "light");
  const [fontSize, setFontSize] = usePersistentState<FontSize>("menu-font-size", "normal");
  const [isPanelOpen, setIsPanelOpen] = useState(false);

  const [sedes, setSedes] = useState<PublicSedeMenuStatus[]>([]);
  const [selectedSedeId, setSelectedSedeId] = useState<string>("");
  const [menuData, setMenuData] = useState<PublicMenuResponse | null>(null);
  const [activeCategory, setActiveCategory] = useState("Todos");
  const [selectionReady, setSelectionReady] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [favorites, setFavorites] = useState<Set<string>>(new Set());

  const [loadingSedes, setLoadingSedes] = useState(true);
  const [loadingMenu, setLoadingMenu] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem("menu-favorites");
    if (saved) {
      setFavorites(new Set(JSON.parse(saved)));
    }
  }, []);

  useEffect(() => {
    let isMounted = true;

    async function loadSedes() {
      setLoadingSedes(true);
      setError(null);

      try {
        const response = await publicMenusApi.getSedes();
        if (!isMounted) return;
        setSedes(response.sedes);
      } catch (error) {
        if (!isMounted) return;
        setError(getErrorMessage(error, "No se pudo cargar la lista de sedes."));
      } finally {
        if (isMounted) {
          setLoadingSedes(false);
        }
      }
    }

    loadSedes();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (!sedes.length || selectionReady) return;
    const validQuerySede = querySedeId && sedes.some((sede) => sede.id === querySedeId);
    const initialSedeId = validQuerySede ? querySedeId : sedes[0].id;
    setSelectedSedeId(initialSedeId);
    setSelectionReady(true);
  }, [querySedeId, sedes, selectionReady]);

  useEffect(() => {
    if (!selectionReady || !selectedSedeId) return;
    if (querySedeId === selectedSedeId) return;

    router.replace(`/menu?sede=${selectedSedeId}`, { scroll: false });
  }, [querySedeId, router, selectedSedeId, selectionReady]);

  useEffect(() => {
    if (!selectionReady || !selectedSedeId) return;
    let isMounted = true;

    async function loadMenu() {
      setLoadingMenu(true);
      setError(null);

      try {
        const response = await publicMenusApi.getActiveMenu(selectedSedeId);
        if (!isMounted) return;
        setMenuData(response);
      } catch (error) {
        if (!isMounted) return;
        setError(getErrorMessage(error, "No pudimos cargar el menú de la sede."));
        setMenuData(null);
      } finally {
        if (isMounted) {
          setLoadingMenu(false);
        }
      }
    }

    loadMenu();

    return () => {
      isMounted = false;
    };
  }, [selectedSedeId, selectionReady]);

  useEffect(() => {
    setActiveCategory("Todos");
    setSearchQuery("");
  }, [menuData?.menu?.id]);

  const selectedSede = useMemo(
    () => sedes.find((sede) => sede.id === selectedSedeId) ?? null,
    [sedes, selectedSedeId]
  );

  const availableItems = useMemo(
    () => (menuData?.menu?.items ?? []).filter((item) => item.disponible),
    [menuData]
  );

  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    CATEGORIAS_FILTRO.forEach(cat => counts.set(cat.id, 0));
    availableItems.forEach((item) => {
      const categoria = detectarCategoria(item);
      counts.set(categoria, (counts.get(categoria) || 0) + 1);
      counts.set("Todos", (counts.get("Todos") || 0) + 1);
    });
    return counts;
  }, [availableItems]);

  const visibleItems = useMemo(() => {
    let items = availableItems;
    if (activeCategory !== "Todos") {
      items = items.filter((item) => detectarCategoria(item) === activeCategory);
    }
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      items = items.filter((item) =>
        item.productoNombre.toLowerCase().includes(query) ||
        (item.seccion || "").toLowerCase().includes(query)
      );
    }
    return items;
  }, [activeCategory, availableItems, searchQuery]);

  const [isDragging, setIsDragging] = useState(false);
  const [startX, setStartX] = useState(0);
  const [scrollLeft, setScrollLeft] = useState(0);

  const handleMouseDown = (e: React.MouseEvent) => {
    if (!scrollRef.current) return;
    setIsDragging(true);
    setStartX(e.pageX - scrollRef.current.offsetLeft);
    setScrollLeft(scrollRef.current.scrollLeft);
  };

  const handleMouseUp = () => setIsDragging(false);

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging || !scrollRef.current) return;
    e.preventDefault();
    const x = e.pageX - scrollRef.current.offsetLeft;
    const walk = (x - startX) * 1.5;
    scrollRef.current.scrollLeft = scrollLeft - walk;
  };

  const getCategoriaInfo = (item: MenuItemResponse): CategoriaFiltro => {
    const catId = detectarCategoria(item);
    return CATEGORIAS_FILTRO.find(c => c.id === catId) || CATEGORIAS_FILTRO[0];
  };

  const theme = THEME_CONFIG[mode];
  const fonts = FONT_SIZE_CONFIG[fontSize];

  return (
    <ThemeContext.Provider value={{
      mode,
      fontSize,
      setMode,
      setFontSize,
      togglePanel: () => setIsPanelOpen(!isPanelOpen),
      isPanelOpen
    }}>
      <div className={cn("min-h-screen transition-colors duration-300", theme.bg, theme.text)}>
        <HeroCarrusel 
          sedeNombre={selectedSede?.nombre || "La Posada"} 
          sedes={sedes}
          selectedSedeId={selectedSedeId}
          onSedeChange={setSelectedSedeId}
          loadingSedes={loadingSedes}
        />

        {/* Search Bar */}
        <div className="px-5 -mt-3 mb-5 relative z-10">
          <div className={cn(
            "relative flex items-center gap-3 rounded-2xl px-4 py-3.5 transition-all",
            theme.inputBg,
            theme.inputBorder,
            mode === "high-contrast" ? "border-2 shadow-lg" : "border shadow-lg"
          )}>
            <Search className={cn("h-5 w-5", theme.textMuted)} />
            <input
              type="text"
              placeholder="¿Qué te gustaría comer hoy?"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={cn(
                "flex-1 bg-transparent outline-none placeholder:text-gray-400",
                fonts.body,
                theme.text
              )}
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery("")} className={theme.textMuted}>
                ×
              </button>
            )}
            <div className={cn("h-5 w-px", mode === "dark" ? "bg-zinc-700" : "bg-gray-200")} />
            <button className={cn(
              "flex h-9 w-9 items-center justify-center rounded-full transition",
              mode === "dark" ? "bg-zinc-800 text-zinc-400 hover:text-red-400" :
              mode === "high-contrast" ? "bg-gray-100 text-black hover:bg-black hover:text-white border border-black" :
              "bg-gray-100 text-gray-500 hover:text-red-500"
            )}>
              <Heart className={cn("h-4 w-4", favorites.size > 0 && "fill-red-500 text-red-500")} />
            </button>
          </div>
        </div>

        <main className="px-5 pb-32 space-y-5">
          {error && (
            <section className={cn(
              "rounded-2xl border p-4 text-sm",
              theme.errorBg,
              theme.errorText,
              theme.errorBorder
            )}>
              {error}
            </section>
          )}

          {loadingMenu && (
            <section className="flex flex-col items-center justify-center py-12 space-y-4">
              <Loader2 className="h-10 w-10 animate-spin text-orange-500" />
              <p className={cn("text-sm", theme.textMuted)}>Cargando menú...</p>
            </section>
          )}

          {!loadingMenu && menuData && !menuData.menu && (
            <section className={cn(
              "rounded-2xl border p-8 text-center",
              theme.card,
              theme.cardBorder
            )}>
              <div className={cn(
                "mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full",
                mode === "dark" ? "bg-zinc-800" : "bg-gray-100"
              )}>
                <Utensils className={cn("h-8 w-8", theme.textMuted)} />
              </div>
              <h3 className={cn("font-semibold", fonts.subtitle, theme.text)}>No hay menú activo</h3>
              <p className={cn("mt-2 text-sm", theme.textMuted)}>
                Esta sede no tiene un menú activo para hoy.
              </p>
            </section>
          )}

          {!loadingMenu && menuData?.menu && (
            <>
              <section className="space-y-2">
                <div className="flex items-center justify-between">
                  <h2 className={cn("font-bold", fonts.subtitle, theme.text)}>Categorías</h2>
                  <span className={cn("text-xs", theme.textMuted)}>
                    {categoryCounts.get("Todos") || 0} productos
                  </span>
                </div>
                <FiltrosCarrusel
                  activeCategory={activeCategory}
                  onSelectCategory={setActiveCategory}
                  counts={categoryCounts}
                />
              </section>

              <div className="flex items-center justify-between pt-1">
                <div>
                  <h2 className={cn("font-bold", fonts.subtitle, theme.text)}>
                    {activeCategory === "Todos" ? "Todo el Menú" : 
                      CATEGORIAS_FILTRO.find(c => c.id === activeCategory)?.nombre}
                  </h2>
                  <p className={cn("text-xs mt-0.5", theme.textMuted)}>
                    {visibleItems.length} {visibleItems.length === 1 ? "producto" : "productos"} disponibles
                  </p>
                </div>
              </div>

              {visibleItems.length > 0 ? (
                <div
                  ref={scrollRef}
                  onMouseDown={handleMouseDown}
                  onMouseUp={handleMouseUp}
                  onMouseLeave={handleMouseUp}
                  onMouseMove={handleMouseMove}
                  className={cn(
                    "flex gap-4 overflow-x-auto pb-4 -mx-5 px-5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
                    isDragging ? "cursor-grabbing" : "cursor-grab"
                  )}
                >
                  {visibleItems.map((item) => (
                    <MenuItemCard
                      key={item.id}
                      item={item}
                      categoriaInfo={getCategoriaInfo(item)}
                    />
                  ))}
                </div>
              ) : (
                <div className={cn(
                  "rounded-2xl border p-8 text-center",
                  theme.card,
                  theme.cardBorder
                )}>
                  <div className={cn(
                    "mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full",
                    mode === "dark" ? "bg-zinc-800" : "bg-gray-100"
                  )}>
                    <Search className={cn("h-6 w-6", theme.textMuted)} />
                  </div>
                  <p className={cn("text-sm", theme.textMuted)}>
                    No se encontraron productos con los filtros actuales.
                  </p>
                  <button
                    onClick={() => { setActiveCategory("Todos"); setSearchQuery(""); }}
                    className={cn(
                      "mt-3 text-sm font-medium transition",
                      mode === "high-contrast" ? "text-black underline" : "text-orange-600 hover:text-orange-700"
                    )}
                  >
                    Limpiar filtros
                  </button>
                </div>
              )}

              <section className={cn(
                "rounded-3xl border p-5",
                theme.card,
                theme.cardBorder,
                mode === "high-contrast" && "border-2"
              )}>
                <div className="flex items-center gap-4">
                  <div className="relative h-16 w-16 flex-shrink-0 overflow-hidden rounded-2xl bg-gradient-to-br from-orange-500 to-amber-500 flex items-center justify-center shadow-md">
                    {selectedSede?.tipo === "POLLERIA" ? (
                      <ChefHat className="h-8 w-8 text-white" />
                    ) : (
                      <Store className="h-8 w-8 text-white" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className={cn("font-bold truncate", fonts.subtitle, theme.text)}>
                        {menuData.sede.nombre}
                      </h3>
                      <span className={cn(
                        "inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-bold",
                        mode === "high-contrast" ? "bg-black text-white" : "bg-orange-100 text-orange-600"
                      )}>
                        <Star className={cn("h-3 w-3", mode === "high-contrast" ? "fill-white" : "fill-orange-500 text-orange-500")} />
                        4.9
                      </span>
                    </div>
                    
                    <div className={cn("mt-1.5 space-y-1 text-xs", theme.textMuted)}>
                      {menuData.sede.direccion && (
                        <p className="flex items-center gap-1.5">
                          <MapPin className="h-3.5 w-3.5" />
                          <span className="truncate">{menuData.sede.direccion}</span>
                        </p>
                      )}
                      <p className="flex items-center gap-1.5">
                        <Timer className="h-3.5 w-3.5" />
                        <span className="capitalize">{formatMenuDate(menuData.fecha)}</span>
                      </p>
                    </div>
                  </div>

                  {menuData.sede.telefono ? (
                    <a
                      href={`tel:${menuData.sede.telefono}`}
                      className={cn(
                        "flex-shrink-0 rounded-full px-5 py-2.5 text-sm font-semibold text-white transition shadow-lg",
                        mode === "high-contrast" 
                          ? "bg-black border-2 border-black hover:bg-gray-800" 
                          : "bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 shadow-orange-500/25"
                      )}
                    >
                      Llamar
                    </a>
                  ) : (
                    <button className={cn(
                      "flex-shrink-0 rounded-full px-5 py-2.5 text-sm font-semibold text-white transition shadow-lg",
                      mode === "high-contrast" 
                        ? "bg-black border-2 border-black hover:bg-gray-800" 
                        : "bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 shadow-orange-500/25"
                    )}>
                      Ver más
                    </button>
                  )}
                </div>
              </section>
            </>
          )}

          {loadingSedes && !menuData && (
            <section className="flex flex-col items-center justify-center py-16 space-y-4">
              <div className="relative">
                <Loader2 className="h-10 w-10 animate-spin text-orange-500" />
                <div className="absolute inset-0 h-10 w-10 animate-ping rounded-full bg-orange-500/20" />
              </div>
              <p className={cn("text-sm", theme.textMuted)}>Cargando sedes...</p>
            </section>
          )}
        </main>

        {/* Panel de Accesibilidad */}
        <AccessibilityPanel />
      </div>
    </ThemeContext.Provider>
  );
}
