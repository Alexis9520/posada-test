"use client";

import { useState, useMemo, useEffect } from "react";
import { createPortal } from "react-dom";
import {
    DndContext,
    DragEndEvent,
    DragOverlay,
    DragStartEvent,
    MouseSensor,
    TouchSensor,
    useSensor,
    useSensors,
    useDroppable,
    useDraggable,
} from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { toast } from "react-hot-toast";
import {
    Search,
    Plus,
    Trash2,
    Save,
    Printer,
    TrendingUp,
    GripVertical,
    Package,
    ChefHat,
    Coffee,
    Soup,
    UtensilsCrossed,
    Copy,
    CalendarDays,
    LayoutTemplate,
    ChevronDown,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { SafeImage } from "@/components/ui/safe-image";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { usePOSStore } from "@/lib/store";
import type { ProductoResponse } from "@/lib/types/productos";
import { productosApi } from "@/lib/api/productos";
import { usePerformance } from "@/app/contexts/PerformanceContext";

// ============================================
// TYPES
// ============================================
interface MenuItemDraft {
    id: string;
    productoId: string;
    nombre: string;
    precio: number;
    imagenUrl?: string;
    categoria: string;
}

interface SectionConfig {
    id: string;
    title: string;
    icon: React.ReactNode;
    limit: number;
    emptyText: string;
}

// ============================================
// SECTION CONFIGURATION
// ============================================
const SECTIONS: SectionConfig[] = [
    {
        id: "SOPAS",
        title: "Sopas / Entradas",
        icon: <Soup className="h-5 w-5" />,
        limit: 2,
        emptyText: "Arrastra una sopa aquí",
    },
    {
        id: "SEGUNDOS",
        title: "Segundos",
        icon: <UtensilsCrossed className="h-5 w-5" />,
        limit: 3,
        emptyText: "Arrastra un segundo aquí",
    },
    {
        id: "BEBIDAS",
        title: "Bebida / Postre",
        icon: <Coffee className="h-5 w-5" />,
        limit: 2,
        emptyText: "Arrastra bebida o postre",
    },
];

const CATEGORY_FILTERS = [
    { id: "all", label: "Todos" },
    { id: "SEGUNDOS", label: "Segundos" },
    { id: "SOPAS", label: "Sopas" },
    { id: "BEBIDAS", label: "Bebidas" },
    { id: "POSTRES", label: "Postres" },
];

// ============================================
// DRAGGABLE PRODUCT CARD
// ============================================
function DraggableProductCard({ product }: { product: ProductoResponse }) {
    const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
        id: `product-${product.id}`,
        data: { product, type: "product" },
    });

    const style = transform ? { transform: CSS.Translate.toString(transform) } : undefined;

    return (
        <div
            ref={setNodeRef}
            style={style}
            {...listeners}
            {...attributes}
            className={cn(
                "flex items-center gap-3 p-3 rounded-xl bg-white dark:bg-white/5 border border-zinc-200 dark:border-white/10",
                "cursor-grab group",
                !isPerformanceMode && "hover:border-orange-400/50 hover:shadow-md transition-all",
                isDragging && "opacity-50 cursor-grabbing ring-2 ring-orange-500 shadow-lg"
            )}
        >
            {/* Image */}
            <div className={cn("w-12 h-12 rounded-lg flex items-center justify-center shrink-0 overflow-hidden", product.imagenUrl ? "bg-zinc-100 dark:bg-white/10" : "bg-gray-100")}>
                {product.imagenUrl ? (
                    <SafeImage src={product.imagenUrl} alt={product.nombre} className="w-full h-full object-cover" />
                ) : null}
            </div>

            {/* Info */}
            <div className="flex-1 min-w-0">
                <h4 className="font-semibold text-sm text-zinc-900 dark:text-white truncate">
                    {product.nombre}
                </h4>
                <p className="text-xs text-zinc-500 dark:text-white/60">
                    {product.categoria} • S/ {product.precioVenta?.toFixed(2) || "0.00"}
                </p>
            </div>

            {/* Drag Handle */}
            <GripVertical className={cn(
                "h-5 w-5 text-zinc-300 dark:text-white/30 shrink-0",
                !isPerformanceMode && "group-hover:text-orange-500 transition-colors"
            )} />
        </div>
    );
}

// ============================================
// DROPPABLE SECTION
// ============================================
function DroppableSection({
    section,
    items,
    onRemove,
}: {
    section: SectionConfig;
    items: MenuItemDraft[];
    onRemove: (id: string) => void;
}) {
    const { setNodeRef, isOver } = useDroppable({
        id: section.id,
        data: { section },
    });

    const count = items.length;
    const isFull = count >= section.limit;

    return (
        <div
            ref={setNodeRef}
            className={cn(
                "rounded-2xl border-2 border-dashed p-4 min-h-[140px]",
                !isPerformanceMode && "transition-all",
                isOver && !isFull
                    ? "border-orange-500 bg-orange-50 dark:bg-orange-500/10 shadow-lg"
                    : "border-orange-300 dark:border-orange-500/30 bg-white/50 dark:bg-white/5",
                isFull && "border-zinc-300 dark:border-zinc-600"
            )}
        >
            {/* Header */}
            <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                    <span className="text-orange-500">{section.icon}</span>
                    <span className="font-bold text-sm text-zinc-800 dark:text-white">{section.title}</span>
                </div>
                <Badge variant="outline" className="text-xs">
                    {count}/{section.limit}
                </Badge>
            </div>

            {/* Content */}
            {count === 0 ? (
                <div className="flex flex-col items-center justify-center py-6 text-center">
                    <Plus className={cn(
                        "h-8 w-8 mb-2",
                        !isPerformanceMode && "transition-colors",
                        isOver ? "text-orange-500" : "text-zinc-300 dark:text-white/20"
                    )} />
                    <p className="text-sm text-zinc-400 dark:text-white/40">{section.emptyText}</p>
                </div>
            ) : (
                <div className="space-y-2">
                    {items.map((item) => (
                        <div
                            key={item.id}
                            className="flex items-center gap-3 p-3 rounded-xl bg-white dark:bg-white/10 border border-zinc-200 dark:border-white/10 shadow-sm"
                        >
                            {/* Image */}
                            <div className={cn("w-10 h-10 rounded-lg flex items-center justify-center shrink-0 overflow-hidden", item.imagenUrl ? "bg-zinc-100 dark:bg-white/10" : "bg-gray-100")}>
                                {item.imagenUrl ? (
                                    <SafeImage src={item.imagenUrl} alt={item.nombre} className="w-full h-full object-cover" />
                                ) : null}
                            </div>

                            {/* Info */}
                            <div className="flex-1 min-w-0">
                                <h4 className="font-semibold text-sm text-zinc-900 dark:text-white truncate">
                                    {item.nombre}
                                </h4>
                                <p className="text-xs text-orange-500">S/ {item.precio.toFixed(2)}</p>
                            </div>

                            {/* Remove */}
                            <button
                                onClick={() => onRemove(item.id)}
                                className={cn(
                                    "p-1.5 rounded-lg text-zinc-400",
                                    !isPerformanceMode && "hover:bg-red-50 dark:hover:bg-red-500/10 hover:text-red-500 transition-colors"
                                )}
                            >
                                <Trash2 className="h-4 w-4" />
                            </button>
                        </div>
                    ))}
                </div>
            )}

            {/* Add More */}
            {count > 0 && count < section.limit && (
                <button className={cn(
                    "w-full mt-3 py-2 text-xs text-zinc-500 dark:text-white/50 flex items-center justify-center gap-1 border border-dashed border-zinc-300 dark:border-white/20 rounded-lg",
                    !isPerformanceMode && "hover:text-orange-500 hover:border-orange-400 transition-all"
                )}>
                    <Plus className="h-3 w-3" />
                    Añadir más
                </button>
            )}
        </div>
    );
}

// ============================================
// DRAG OVERLAY
// ============================================
function ProductOverlay({ product }: { product: ProductoResponse }) {
    return (
        <div className="flex items-center gap-3 p-3 rounded-xl bg-white dark:bg-zinc-900 border-2 border-orange-500 shadow-2xl cursor-grabbing min-w-[200px]">
            <div className={cn("w-12 h-12 rounded-lg flex items-center justify-center shrink-0 overflow-hidden", product.imagenUrl ? "bg-zinc-100 dark:bg-white/10" : "bg-gray-100")}>
                {product.imagenUrl ? (
                    <SafeImage src={product.imagenUrl} alt={product.nombre} className="w-full h-full object-cover" />
                ) : null}
            </div>
            <div className="flex-1 min-w-0">
                <h4 className="font-semibold text-sm text-zinc-900 dark:text-white truncate">
                    {product.nombre}
                </h4>
                <p className="text-xs text-orange-500">S/ {product.precioVenta?.toFixed(2) || "0.00"}</p>
            </div>
        </div>
    );
}

// ============================================
// MAIN COMPONENT
// ============================================
export function DailyMenuPlanner() {
    const { isPerformanceMode } = usePerformance();
    const { currentUser } = usePOSStore();
    const token = currentUser?.token ?? null;

    // State
    const [productos, setProductos] = useState<ProductoResponse[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState("");
    const [activeCategory, setActiveCategory] = useState("all");
    const [activeTab, setActiveTab] = useState<"restaurante" | "polleria">("restaurante");
    const [mealType, setMealType] = useState<"ALMUERZO" | "CENA">("ALMUERZO");

    // Menu items by section
    const [menuItems, setMenuItems] = useState<Record<string, MenuItemDraft[]>>({
        SOPAS: [],
        SEGUNDOS: [],
        BEBIDAS: [],
    });

    // Combo pricing
    const [comboPrice, setComboPrice] = useState("15.00");

    // Drag state
    const [activeProduct, setActiveProduct] = useState<ProductoResponse | null>(null);

    // DnD Sensors
    const sensors = useSensors(
        useSensor(MouseSensor, { activationConstraint: { distance: 8 } }),
        useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 5 } })
    );

    // Load products
    useEffect(() => {
        if (!token) return;
        setLoading(true);
        productosApi
            .listAll(token)
            .then((data: unknown) => {
                const prods = Array.isArray(data)
                    ? data
                    : (data as { content?: ProductoResponse[] }).content || [];
                setProductos(prods);
            })
            .catch(() => toast.error("Error cargando productos"))
            .finally(() => setLoading(false));
    }, [token]);

    // Filtered products
    const filteredProducts = useMemo(() => {
        let result = productos;

        if (searchQuery) {
            const query = searchQuery.toLowerCase();
            result = result.filter((p) => p.nombre.toLowerCase().includes(query));
        }

        if (activeCategory !== "all") {
            result = result.filter((p) => p.categoria === activeCategory);
        }

        return result;
    }, [productos, searchQuery, activeCategory]);

    // Calculations
    const totalItems = useMemo(() => {
        return Object.values(menuItems).reduce((sum, items) => sum + items.length, 0);
    }, [menuItems]);

    const baseCost = useMemo(() => {
        return Object.values(menuItems)
            .flat()
            .reduce((sum, item) => sum + item.precio, 0);
    }, [menuItems]);

    const margin = useMemo(() => {
        const price = parseFloat(comboPrice) || 0;
        if (price === 0 || baseCost === 0) return 0;
        return Math.round(((price - baseCost) / baseCost) * 100);
    }, [comboPrice, baseCost]);

    // Drag handlers
    const handleDragStart = (event: DragStartEvent) => {
        const { active } = event;
        const product = active.data.current?.product as ProductoResponse;
        if (product) {
            setActiveProduct(product);
        }
    };

    const handleDragEnd = (event: DragEndEvent) => {
        const { active, over } = event;
        setActiveProduct(null);

        if (!over) return;

        const product = active.data.current?.product as ProductoResponse;
        const sectionId = over.id as string;

        if (!product || !SECTIONS.find((s) => s.id === sectionId)) return;

        // Check limit
        const section = SECTIONS.find((s) => s.id === sectionId)!;
        if (menuItems[sectionId].length >= section.limit) {
            toast.error(`Máximo ${section.limit} items en ${section.title}`);
            return;
        }

        // Check duplicate
        const allItems = Object.values(menuItems).flat();
        if (allItems.some((item) => item.productoId === product.id)) {
            toast.error("Este producto ya está en el menú");
            return;
        }

        // Add item
        const newItem: MenuItemDraft = {
            id: `${product.id}-${Date.now()}`,
            productoId: product.id,
            nombre: product.nombre,
            precio: product.precioVenta || 0,
            imagenUrl: product.imagenUrl ?? undefined,
            categoria: product.categoria,
        };

        setMenuItems((prev) => ({
            ...prev,
            [sectionId]: [...prev[sectionId], newItem],
        }));

        toast.success(`${product.nombre} agregado`);
    };

    const handleRemoveItem = (sectionId: string, itemId: string) => {
        setMenuItems((prev) => ({
            ...prev,
            [sectionId]: prev[sectionId].filter((item) => item.id !== itemId),
        }));
    };

    const handleSave = () => {
        if (totalItems === 0) {
            toast.error("Agrega al menos un producto al menú");
            return;
        }
        // TODO: Integrate with backend API
        toast.success("Menú guardado");
    };

    return (
        <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-full">
                {/* ========================================== */}
                {/* LEFT PANEL - Product Library */}
                {/* ========================================== */}
                <div className="lg:col-span-3 bg-white/60 dark:bg-white/5 backdrop-blur-xl rounded-2xl border border-zinc-200 dark:border-white/10 shadow-xl overflow-hidden flex flex-col">
                    {/* Tabs */}
                    <div className="p-4 border-b border-zinc-200 dark:border-white/10">
                        <div className="flex gap-1 bg-zinc-100 dark:bg-white/5 p-1 rounded-xl">
                            <button
                                onClick={() => setActiveTab("restaurante")}
                                className={cn(
                                    "flex-1 py-2 px-3 text-sm font-semibold rounded-lg",
                                    !isPerformanceMode && "transition-all",
                                    activeTab === "restaurante"
                                        ? "bg-white dark:bg-white/10 text-zinc-900 dark:text-white shadow-sm"
                                        : "text-zinc-500 dark:text-white/50 hover:text-zinc-700 dark:hover:text-white"
                                )}
                            >
                                Restaurante
                            </button>
                            <button
                                onClick={() => setActiveTab("polleria")}
                                className={cn(
                                    "flex-1 py-2 px-3 text-sm font-semibold rounded-lg",
                                    !isPerformanceMode && "transition-all",
                                    activeTab === "polleria"
                                        ? "bg-white dark:bg-white/10 text-zinc-900 dark:text-white shadow-sm"
                                        : "text-zinc-500 dark:text-white/50 hover:text-zinc-700 dark:hover:text-white"
                                )}
                            >
                                Pollería
                            </button>
                        </div>
                    </div>

                    {/* Search */}
                    <div className="p-4 border-b border-zinc-200 dark:border-white/10">
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
                            <Input
                                placeholder="Buscar plato..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="pl-10 bg-zinc-50 dark:bg-white/5 border-zinc-200 dark:border-white/10"
                            />
                        </div>
                    </div>

                    {/* Category Filters */}
                    <div className="p-4 border-b border-zinc-200 dark:border-white/10">
                        <div className="flex flex-wrap gap-2">
                            {CATEGORY_FILTERS.map((cat) => (
                                <button
                                    key={cat.id}
                                    onClick={() => setActiveCategory(cat.id)}
                                    className={cn(
                                        "px-3 py-1.5 rounded-full text-xs font-medium",
                                        !isPerformanceMode && "transition-all",
                                        activeCategory === cat.id
                                            ? "bg-orange-500 text-white"
                                            : "bg-zinc-100 dark:bg-white/5 text-zinc-600 dark:text-white/60 hover:bg-zinc-200 dark:hover:bg-white/10"
                                    )}
                                >
                                    {cat.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Product List */}
                    <ScrollArea className="flex-1 p-4">
                        {loading ? (
                            <div className="flex items-center justify-center py-12">
                                <ChefHat className={cn("h-8 w-8 text-zinc-300", !isPerformanceMode && "animate-pulse")} />
                            </div>
                        ) : filteredProducts.length === 0 ? (
                            <div className="text-center py-12 text-zinc-400">
                                <Package className="h-10 w-10 mx-auto mb-2 opacity-50" />
                                <p className="text-sm">No hay productos</p>
                            </div>
                        ) : (
                            <div className="space-y-2">
                                {filteredProducts.map((product) => (
                                    <DraggableProductCard key={product.id} product={product} />
                                ))}
                            </div>
                        )}
                    </ScrollArea>
                </div>

                {/* ========================================== */}
                {/* CENTER PANEL - Menu Builder */}
                {/* ========================================== */}
                <div className="lg:col-span-6 bg-white/60 dark:bg-white/5 backdrop-blur-xl rounded-2xl border border-zinc-200 dark:border-white/10 shadow-xl overflow-hidden flex flex-col">
                    {/* Header */}
                    <div className="p-5 border-b border-zinc-200 dark:border-white/10">
                        <div className="flex items-center justify-between">
                            <div>
                                <h2 className="text-xl font-bold text-zinc-900 dark:text-white">Menú del Día</h2>
                                <p className="text-sm text-zinc-500 dark:text-white/50">
                                    Arrastra los platos desde la librería para armar el menú.
                                </p>
                            </div>
                            <div className="flex items-center gap-3">
                                <button
                                    onClick={() => setMealType(mealType === "ALMUERZO" ? "CENA" : "ALMUERZO")}
                                    className={cn(
                                        "flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold",
                                        !isPerformanceMode && "transition-all",
                                        mealType === "ALMUERZO"
                                            ? "bg-orange-100 dark:bg-orange-500/20 text-orange-600 dark:text-orange-400"
                                            : "bg-purple-100 dark:bg-purple-500/20 text-purple-600 dark:text-purple-400"
                                    )}
                                >
                                    {mealType === "ALMUERZO" ? "☀️ Almuerzo" : "🌙 Cena"}
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Drop Zones */}
                    <ScrollArea className="flex-1 p-5">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            {SECTIONS.map((section) => (
                                <DroppableSection
                                    key={section.id}
                                    section={section}
                                    items={menuItems[section.id]}
                                    onRemove={(itemId) => handleRemoveItem(section.id, itemId)}
                                />
                            ))}
                        </div>
                    </ScrollArea>
                </div>

                {/* ========================================== */}
                {/* RIGHT PANEL - Summary */}
                {/* ========================================== */}
                <div className="lg:col-span-3 bg-white/60 dark:bg-white/5 backdrop-blur-xl rounded-2xl border border-zinc-200 dark:border-white/10 shadow-xl overflow-hidden flex flex-col">
                    {/* Header */}
                    <div className="p-5 border-b border-zinc-200 dark:border-white/10">
                        <h3 className="text-lg font-bold text-zinc-900 dark:text-white">Acciones Rápidas</h3>
                    </div>

                    {/* Quick Actions */}
                    <div className="p-4 space-y-2 border-b border-zinc-200 dark:border-white/10">
                        {/* Crear Menú */}
                        <button
                            onClick={() => {
                                setMenuItems({ SOPAS: [], SEGUNDOS: [], BEBIDAS: [] });
                                toast.success("Menú limpiado - ¡Empieza desde cero!");
                            }}
                            className={cn(
                                "w-full flex items-center gap-3 p-3 rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 text-white shadow-lg",
                                !isPerformanceMode && "hover:from-orange-600 hover:to-orange-700 transition-all"
                            )}
                        >
                            <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center">
                                <Plus className="h-5 w-5" />
                            </div>
                            <div className="text-left">
                                <span className="font-bold text-sm">CREAR MENÚ</span>
                                <p className="text-xs text-white/70">Nuevo desde cero</p>
                            </div>
                        </button>

                        {/* Duplicar Anterior */}
                        <button
                            onClick={() => toast("Funcionalidad: Duplicar del día anterior")}
                            className={cn(
                                "w-full flex items-center gap-3 p-3 rounded-xl bg-zinc-800 dark:bg-zinc-900 text-white",
                                !isPerformanceMode && "hover:bg-zinc-700 dark:hover:bg-zinc-800 transition-all"
                            )}
                        >
                            <div className="w-8 h-8 rounded-lg bg-orange-500/20 flex items-center justify-center">
                                <Copy className="h-4 w-4 text-orange-400" />
                            </div>
                            <div className="text-left">
                                <span className="font-semibold text-sm">DUPLICAR ANTERIOR</span>
                                <p className="text-xs text-white/50">Copiar desde ayer</p>
                            </div>
                        </button>

                        {/* Clonar Desde Fecha */}
                        <button
                            onClick={() => toast("Funcionalidad: Clonar desde otra fecha")}
                            className={cn(
                                "w-full flex items-center gap-3 p-3 rounded-xl bg-zinc-800 dark:bg-zinc-900 text-white",
                                !isPerformanceMode && "hover:bg-zinc-700 dark:hover:bg-zinc-800 transition-all"
                            )}
                        >
                            <div className="w-8 h-8 rounded-lg bg-orange-500/20 flex items-center justify-center">
                                <CalendarDays className="h-4 w-4 text-orange-400" />
                            </div>
                            <div className="text-left">
                                <span className="font-semibold text-sm">CLONAR DESDE FECHA</span>
                                <p className="text-xs text-white/50">Elegir cualquier día anterior</p>
                            </div>
                        </button>

                        {/* Usar Plantilla */}
                        <button
                            onClick={() => toast("Funcionalidad: Seleccionar plantilla guardada")}
                            className={cn(
                                "w-full flex items-center gap-3 p-3 rounded-xl bg-zinc-800 dark:bg-zinc-900 text-white group",
                                !isPerformanceMode && "hover:bg-zinc-700 dark:hover:bg-zinc-800 transition-all"
                            )}
                        >
                            <div className="w-8 h-8 rounded-lg bg-orange-500/20 flex items-center justify-center">
                                <LayoutTemplate className="h-4 w-4 text-orange-400" />
                            </div>
                            <div className="text-left flex-1">
                                <span className="font-semibold text-sm">USAR PLANTILLA</span>
                                <p className="text-xs text-white/50">Aplicar estructura guardada</p>
                            </div>
                            <ChevronDown className={cn(
                                "h-4 w-4 text-white/30",
                                !isPerformanceMode && "group-hover:text-white/60 transition-colors"
                            )} />
                        </button>
                    </div>

                    {/* Resumen Header */}
                    <div className="p-5 border-b border-zinc-200 dark:border-white/10">
                        <h3 className="text-lg font-bold text-zinc-900 dark:text-white">Resumen</h3>
                    </div>

                    {/* Stats */}
                    <div className="p-5 space-y-4 flex-1">
                        {/* Total Platos */}
                        <div className="flex items-center justify-between">
                            <span className="text-sm text-zinc-500 dark:text-white/60">Total Platos</span>
                            <span className="text-xl font-bold text-zinc-900 dark:text-white">{totalItems}</span>
                        </div>

                        {/* Costo Base */}
                        <div className="flex items-center justify-between">
                            <span className="text-sm text-zinc-500 dark:text-white/60">Costo Base</span>
                            <span className="text-lg font-semibold text-zinc-700 dark:text-white/80">
                                S/ {baseCost.toFixed(2)}
                            </span>
                        </div>

                        {/* Divider */}
                        <hr className="border-zinc-200 dark:border-white/10" />

                        {/* Combo Price */}
                        <div>
                            <label className="text-xs font-bold text-zinc-500 dark:text-white/50 uppercase tracking-wider mb-2 block">
                                Precio Combo
                            </label>
                            <div className="relative">
                                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400 font-semibold">
                                    S/
                                </span>
                                <Input
                                    type="number"
                                    step="0.01"
                                    value={comboPrice}
                                    onChange={(e) => setComboPrice(e.target.value)}
                                    className="pl-10 text-2xl font-bold h-14 bg-white dark:bg-white/5 border-zinc-200 dark:border-white/10"
                                />
                            </div>
                        </div>

                        {/* Info Alert */}
                        <div className="flex items-start gap-3 p-3 bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/20 rounded-xl">
                            <div className="w-5 h-5 rounded-full bg-blue-500 flex items-center justify-center flex-shrink-0 mt-0.5">
                                <span className="text-white text-xs font-bold">i</span>
                            </div>
                            <p className="text-xs text-blue-700 dark:text-blue-300 leading-relaxed">
                                Este menú será visible automáticamente en la pantalla de recepción mañana.
                            </p>
                        </div>
                    </div>

                    {/* Actions */}
                    <div className="p-5 border-t border-zinc-200 dark:border-white/10 space-y-3">
                        <Button
                            onClick={handleSave}
                            className="w-full h-12 bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white font-bold rounded-xl shadow-lg"
                        >
                            <Save className="h-5 w-5 mr-2" />
                            Guardar Menú
                        </Button>
                        <Button variant="outline" className="w-full h-12 rounded-xl">
                            <Printer className="h-5 w-5 mr-2" />
                            Imprimir Comanda
                        </Button>
                    </div>

                    {/* Margin */}
                    <div className="p-5 border-t border-zinc-200 dark:border-white/10">
                        <div className="flex items-center gap-3">
                            <TrendingUp className={cn("h-6 w-6", margin >= 30 ? "text-emerald-500" : "text-orange-500")} />
                            <div>
                                <p className="text-xs text-zinc-500 dark:text-white/50">Margen Esperado</p>
                                <p className={cn("text-2xl font-bold", margin >= 30 ? "text-emerald-500" : "text-orange-500")}>
                                    {margin}%
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Drag Overlay */}
            {typeof window !== "undefined" &&
                createPortal(
                    <DragOverlay>
                        {activeProduct && <ProductOverlay product={activeProduct} />}
                    </DragOverlay>,
                    document.body
                )}
        </DndContext>
    );
}
