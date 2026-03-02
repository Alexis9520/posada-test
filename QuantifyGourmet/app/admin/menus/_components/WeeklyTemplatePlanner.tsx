"use client";

import { useState, useMemo, useEffect } from "react";
import { createPortal } from "react-dom";
import { usePerformance } from "@/app/contexts/PerformanceContext";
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
    GripVertical,
    Package,
    ChefHat,
    RefreshCw,
    Download,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { SafeImage } from "@/components/ui/safe-image";
import { cn } from "@/lib/utils";
import { usePOSStore } from "@/lib/store";
import type { ProductoResponse } from "@/lib/types/productos";
import { productosApi } from "@/lib/api/productos";

// ============================================
// TYPES
// ============================================
interface MenuItemDraft {
    id: string;
    productoId: string;
    nombre: string;
    precio: number;
    imagenUrl?: string;
}

type DayOfWeek = "LUNES" | "MARTES" | "MIERCOLES" | "JUEVES" | "VIERNES" | "SABADO" | "DOMINGO";
type SectionType = "SOPA" | "SEGUNDO" | "BEBIDA";

interface WeeklyTemplate {
    name: string;
    days: Record<DayOfWeek, Record<SectionType, MenuItemDraft | null>>;
}

// ============================================
// CONSTANTS
// ============================================
const DAYS: { id: DayOfWeek; label: string }[] = [
    { id: "LUNES", label: "Lunes" },
    { id: "MARTES", label: "Martes" },
    { id: "MIERCOLES", label: "Miércoles" },
    { id: "JUEVES", label: "Jueves" },
    { id: "VIERNES", label: "Viernes" },
];

const SECTIONS: { id: SectionType; label: string; color: string }[] = [
    { id: "SOPA", label: "SOPA", color: "text-orange-500" },
    { id: "SEGUNDO", label: "SEGUNDO", color: "text-orange-600" },
    { id: "BEBIDA", label: "BEBIDA", color: "text-orange-500" },
];

const CATEGORY_FILTERS = [
    { id: "all", label: "Todos" },
    { id: "SEGUNDOS", label: "Segundos" },
    { id: "SOPAS", label: "Sopas" },
    { id: "BEBIDAS", label: "Bebidas" },
    { id: "POSTRES", label: "Postres" },
];

// Initialize empty template
function createEmptyTemplate(): WeeklyTemplate {
    const days = {} as WeeklyTemplate["days"];
    DAYS.forEach((day) => {
        days[day.id] = {
            SOPA: null,
            SEGUNDO: null,
            BEBIDA: null,
        };
    });
    return { name: "Nueva Plantilla", days };
}

// ============================================
// DRAGGABLE PRODUCT CARD
// ============================================
function DraggableProductCard({ product, isPerformanceMode }: { product: ProductoResponse; isPerformanceMode: boolean }) {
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
                !isPerformanceMode && ["hover:border-orange-400/50", "hover:shadow-md", "transition-all"],
                isDragging && "opacity-50 cursor-grabbing ring-2 ring-orange-500 shadow-lg"
            )}
        >
            <div className={cn("w-12 h-12 rounded-lg flex items-center justify-center shrink-0 overflow-hidden", product.imagenUrl ? "bg-zinc-100 dark:bg-white/10" : "bg-gray-100")}>
                {product.imagenUrl ? (
                    <SafeImage src={product.imagenUrl} alt={product.nombre} className="w-full h-full object-cover" />
                ) : null}
            </div>
            <div className="flex-1 min-w-0">
                <h4 className="font-semibold text-sm text-zinc-900 dark:text-white truncate">
                    {product.nombre}
                </h4>
                <p className="text-xs text-zinc-500 dark:text-white/60">
                    {product.categoria} • S/ {product.precioVenta?.toFixed(2) || "0.00"}
                </p>
            </div>
            <GripVertical className={cn("h-5 w-5 text-zinc-300 dark:text-white/30 shrink-0", !isPerformanceMode && ["group-hover:text-orange-500", "transition-colors"])} />
        </div>
    );
}

// ============================================
// DROPPABLE CELL
// ============================================
function DroppableCell({
    dayId,
    sectionId,
    item,
    onRemove,
    isPerformanceMode,
}: {
    dayId: DayOfWeek;
    sectionId: SectionType;
    item: MenuItemDraft | null;
    onRemove: () => void;
    isPerformanceMode: boolean;
}) {
    const dropId = `${dayId}-${sectionId}`;
    const { setNodeRef, isOver } = useDroppable({
        id: dropId,
        data: { dayId, sectionId },
    });

    return (
        <div
            ref={setNodeRef}
            className={cn(
                "rounded-xl border-2 border-dashed p-2 min-h-[80px] flex items-center justify-center",
                !isPerformanceMode && "transition-all",
                isOver
                    ? "border-orange-500 bg-orange-50 dark:bg-orange-500/10 shadow-lg"
                    : "border-orange-200 dark:border-orange-500/20 bg-orange-50/50 dark:bg-orange-500/5",
                item && "border-solid border-orange-300 dark:border-orange-500/30 bg-white dark:bg-white/5"
            )}
        >
            {item ? (
                <div className="flex items-center gap-2 w-full p-1">
                    <div className={cn("w-10 h-10 rounded-lg flex items-center justify-center shrink-0 overflow-hidden", item.imagenUrl ? "bg-zinc-100 dark:bg-white/10" : "bg-gray-100")}>
                        {item.imagenUrl ? (
                            <SafeImage src={item.imagenUrl} alt={item.nombre} className="w-full h-full object-cover" />
                        ) : null}
                    </div>
                    <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-zinc-900 dark:text-white truncate">
                            {item.nombre}
                        </p>
                    </div>
                    <button
                        onClick={onRemove}
                        className={cn("p-1 rounded text-zinc-400 shrink-0", !isPerformanceMode && ["hover:bg-red-50", "dark:hover:bg-red-500/10", "hover:text-red-500", "transition-colors"])}
                    >
                        <Trash2 className="h-3 w-3" />
                    </button>
                </div>
            ) : (
                <Plus
                    className={cn(
                        "h-6 w-6",
                        !isPerformanceMode && "transition-colors",
                        isOver ? "text-orange-500" : "text-orange-300 dark:text-orange-500/30"
                    )}
                />
            )}
        </div>
    );
}

// ============================================
// DRAG OVERLAY
// ============================================
function ProductOverlay({ product }: { product: ProductoResponse }) {
    return (
        <div className="flex items-center gap-3 p-3 rounded-xl bg-white dark:bg-zinc-900 border-2 border-orange-500 shadow-2xl cursor-grabbing min-w-[180px]">
            <div className={cn("w-10 h-10 rounded-lg flex items-center justify-center shrink-0 overflow-hidden", product.imagenUrl ? "bg-zinc-100 dark:bg-white/10" : "bg-gray-100")}>
                {product.imagenUrl ? (
                    <SafeImage src={product.imagenUrl} alt={product.nombre} className="w-full h-full object-cover" />
                ) : null}
            </div>
            <div className="flex-1 min-w-0">
                <h4 className="font-semibold text-sm text-zinc-900 dark:text-white truncate">
                    {product.nombre}
                </h4>
            </div>
        </div>
    );
}

// ============================================
// MAIN COMPONENT
// ============================================
export function WeeklyTemplatePlanner() {
    const { isPerformanceMode } = usePerformance();
    const { currentUser } = usePOSStore();
    const token = currentUser?.token ?? null;

    // State
    const [productos, setProductos] = useState<ProductoResponse[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState("");
    const [activeCategory, setActiveCategory] = useState("all");
    const [activeTab, setActiveTab] = useState<"restaurante" | "polleria">("restaurante");
    const [template, setTemplate] = useState<WeeklyTemplate>(createEmptyTemplate);
    const [templateName, setTemplateName] = useState("Nueva Plantilla Semanal");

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

    // Drag handlers
    const handleDragStart = (event: DragStartEvent) => {
        const product = event.active.data.current?.product as ProductoResponse;
        if (product) setActiveProduct(product);
    };

    const handleDragEnd = (event: DragEndEvent) => {
        const { active, over } = event;
        setActiveProduct(null);

        if (!over) return;

        const product = active.data.current?.product as ProductoResponse;
        const dropData = over.data.current as { dayId: DayOfWeek; sectionId: SectionType } | undefined;

        if (!product || !dropData) return;

        const { dayId, sectionId } = dropData;

        // Create menu item
        const newItem: MenuItemDraft = {
            id: `${product.id}-${Date.now()}`,
            productoId: product.id,
            nombre: product.nombre,
            precio: product.precioVenta || 0,
            imagenUrl: product.imagenUrl ?? undefined,
        };

        setTemplate((prev) => ({
            ...prev,
            days: {
                ...prev.days,
                [dayId]: {
                    ...prev.days[dayId],
                    [sectionId]: newItem,
                },
            },
        }));

        toast.success(`${product.nombre} agregado a ${dayId}`);
    };

    const handleRemoveItem = (dayId: DayOfWeek, sectionId: SectionType) => {
        setTemplate((prev) => ({
            ...prev,
            days: {
                ...prev.days,
                [dayId]: {
                    ...prev.days[dayId],
                    [sectionId]: null,
                },
            },
        }));
    };

    const handleClearAll = () => {
        setTemplate(createEmptyTemplate());
        toast.success("Plantilla limpiada");
    };

    const handleSave = () => {
        // Count items
        const totalItems = DAYS.reduce((sum, day) => {
            return sum + SECTIONS.reduce((s, sec) => s + (template.days[day.id][sec.id] ? 1 : 0), 0);
        }, 0);

        if (totalItems === 0) {
            toast.error("Agrega al menos un producto a la plantilla");
            return;
        }
        // TODO: Integrate with backend API
        toast.success("Plantilla guardada");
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
                                    "flex-1 py-2 px-3 text-sm font-semibold rounded-lg transition-all",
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
                                    "flex-1 py-2 px-3 text-sm font-semibold rounded-lg transition-all",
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
                                    <DraggableProductCard key={product.id} product={product} isPerformanceMode={isPerformanceMode} />
                                ))}
                            </div>
                        )}
                    </ScrollArea>
                </div>

                {/* ========================================== */}
                {/* RIGHT PANEL - Weekly Grid */}
                {/* ========================================== */}
                <div className="lg:col-span-9 bg-white/60 dark:bg-white/5 backdrop-blur-xl rounded-2xl border border-zinc-200 dark:border-white/10 shadow-xl overflow-hidden flex flex-col">
                    {/* Header */}
                    <div className="p-5 border-b border-zinc-200 dark:border-white/10 flex items-center justify-between">
                        <div>
                            <h2 className="text-xl font-bold text-zinc-900 dark:text-white">Plantillas Semanales</h2>
                            <p className="text-sm text-zinc-500 dark:text-white/50">
                                Organiza el menú de Lunes a Domingo.
                            </p>
                        </div>
                        <div className="flex items-center gap-3">
                            <Input
                                value={templateName}
                                onChange={(e) => setTemplateName(e.target.value)}
                                className="w-48 bg-white dark:bg-white/5 border-zinc-200 dark:border-white/10"
                                placeholder="Nombre de la plantilla"
                            />
                            <Button
                                variant="outline"
                                onClick={handleClearAll}
                                className="rounded-xl"
                            >
                                <RefreshCw className="h-4 w-4 mr-2" />
                                Limpiar
                            </Button>
                            <Button
                                variant="outline"
                                onClick={() => toast("Funcionalidad: Cargar plantilla existente")}
                                className="rounded-xl"
                            >
                                <Download className="h-4 w-4 mr-2" />
                                Cargar
                            </Button>
                            <Button
                                onClick={handleSave}
                                className={cn(
                                    "bg-gradient-to-r from-orange-500 to-orange-600 text-white font-bold rounded-xl shadow-lg",
                                    !isPerformanceMode && "hover:from-orange-600 hover:to-orange-700"
                                )}
                            >
                                <Save className="h-4 w-4 mr-2" />
                                Guardar Plantilla
                            </Button>
                        </div>
                    </div>

                    {/* Weekly Grid */}
                    <ScrollArea className="flex-1 p-5">
                        <div className="min-w-[800px]">
                            {/* Day Headers */}
                            <div className="grid grid-cols-5 gap-3 mb-3">
                                {DAYS.map((day) => (
                                    <div
                                        key={day.id}
                                        className="text-center py-3 bg-white dark:bg-white/5 rounded-xl border border-zinc-200 dark:border-white/10"
                                    >
                                        <span className="font-bold text-zinc-900 dark:text-white">{day.label}</span>
                                    </div>
                                ))}
                            </div>

                            {/* Section Rows */}
                            {SECTIONS.map((section) => (
                                <div key={section.id} className="mb-4">
                                    {/* Section Label */}
                                    <div className="flex items-center gap-2 mb-2">
                                        <span className={cn("text-xs font-bold uppercase tracking-wider", section.color)}>
                                            {section.label}
                                        </span>
                                    </div>

                                    {/* Day Cells */}
                                    <div className="grid grid-cols-5 gap-3">
                                        {DAYS.map((day) => (
                                            <DroppableCell
                                                key={`${day.id}-${section.id}`}
                                                dayId={day.id}
                                                sectionId={section.id}
                                                item={template.days[day.id][section.id]}
                                                onRemove={() => handleRemoveItem(day.id, section.id)}
                                                isPerformanceMode={isPerformanceMode}
                                            />
                                        ))}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </ScrollArea>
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
