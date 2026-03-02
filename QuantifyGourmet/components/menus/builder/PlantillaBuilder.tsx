"use client";

import { useState, useMemo, useCallback, useEffect } from "react";
import { usePerformance } from "@/app/contexts/PerformanceContext";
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
} from "@dnd-kit/core";
import { arrayMove, SortableContext, verticalListSortingStrategy, useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { toast } from "react-hot-toast";
import { X, Search, GripVertical, Trash2, Package, LayoutTemplate, Plus, ArrowRightCircle } from "lucide-react";

import type { ProductoResponse } from "@/lib/types/productos";
import type { MenuPlantillaResponse, MenuPlantillaItemResponse } from "@/lib/api/menu-plantillas";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { plantillasApi } from "@/lib/api/menu-plantillas";
import { productosApi } from "@/lib/api/productos";
import { usePOSStore } from "@/lib/store";
import { ProductList } from "./ProductList";

// Mapeo de categoría producto → sección plantilla
const CATEGORIA_TO_SECCION: Record<string, string> = {
  SOPAS: "SOPAS",
  SEGUNDOS: "SEGUNDOS",
  POLLOS: "POLLOS",
  PARRILLAS: "PARRILLAS",
  CHAUFAS: "CHAUFA",
  COMBOS: "COMBOS",
  LICORES: "LICORES",
  REFRESCOS: "BEBIDAS",
  GASEOSAS: "BEBIDAS",
  MATES: "BEBIDAS",
};

// Orden de visualización de secciones
const ORDEN_SECCIONES = [
  { id: "SOPAS", label: "🍲 Sopas", orden: 1 },
  { id: "ENTRADAS", label: "🥗 Entradas", orden: 2 },
  { id: "SEGUNDOS", label: "🍽️ Platos Principales", orden: 3 },
  { id: "PARRILLAS", label: "🥩 Parrillas", orden: 4 },
  { id: "POLLOS", label: "🍗 Pollos", orden: 5 },
  { id: "CHAUFA", label: "🍚 Chaufas", orden: 6 },
  { id: "COMBOS", label: "🍱 Combos", orden: 7 },
  { id: "BEBIDAS", label: "🥤 Bebidas", orden: 8 },
  { id: "LICORES", label: "🍷 Licores", orden: 9 },
  { id: "POSTRES", label: "🍰 Postres", orden: 10 },
];

// Categorías para filtros
const CATEGORIAS_FILTRO = [
  { id: "all", label: "Todos" },
  { id: "SOPAS", label: "🍲 Sopas" },
  { id: "SEGUNDOS", label: "🍽️ Platos Principales" },
  { id: "POLLOS", label: "🍗 Pollos" },
  { id: "PARRILLAS", label: "🥩 Parrillas" },
  { id: "CHAUFAS", label: "🍚 Chaufas" },
  { id: "BEBIDA", label: "🥤 Bebidas" },
  { id: "LICORES", label: "🍷 Licores" },
  { id: "COMBOS", label: "🍱 Combos" },
];

// Componente de item arrastrable
function SortablePlantillaItem({
  item,
  onDelete,
}: {
  item: MenuPlantillaItemResponse;
  onDelete: (item: MenuPlantillaItemResponse) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: item.id,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  } as React.CSSProperties;

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "flex items-center gap-3 p-3 rounded-xl border bg-card",
        isDragging && "opacity-50 ring-2 ring-primary shadow-lg"
      )}
    >
      <div
        {...attributes}
        {...listeners}
        className="cursor-grab active:cursor-grabbing text-muted-foreground hover:text-foreground"
      >
        <GripVertical className="h-4 w-4" />
      </div>

      <div className="flex-1 min-w-0">
        <h4 className="font-medium text-sm truncate">{item.productoNombre}</h4>
        <p className="text-xs text-muted-foreground">{item.productoCategoria || item.seccion}</p>
      </div>

      <Button
        variant="ghost"
        size="icon"
        className="h-8 w-8 text-muted-foreground hover:text-destructive"
        onClick={() => onDelete(item)}
      >
        <Trash2 className="h-4 w-4" />
      </Button>
    </div>
  );
}

type Props = {
  plantilla: MenuPlantillaResponse;
  productos?: ProductoResponse[];
  sedeId?: string | null;
  onClose: () => void;
  onChanged: () => void;
};

export function PlantillaBuilder({ plantilla, productos: productosProp, sedeId, onClose, onChanged }: Props) {
  const { currentUser } = usePOSStore();
  const token = currentUser?.token ?? null;

  useEffect(() => {
    const originalStyle = window.getComputedStyle(document.body).overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = originalStyle;
    };
  }, []);

  const [searchQuery, setSearchQuery] = useState("");
  const [categoriaFilter, setCategoriaFilter] = useState("all");
  const [items, setItems] = useState<MenuPlantillaItemResponse[]>(plantilla.items || []);
  const [activeDragItem, setActiveDragItem] = useState<ProductoResponse | MenuPlantillaItemResponse | null>(null);
  const [saving, setSaving] = useState(false);
  const [productosState, setProductosState] = useState<ProductoResponse[]>(productosProp || []);
  const [loadingProductos, setLoadingProductos] = useState(false);
  const [activeTabletTab, setActiveTabletTab] = useState<"productos" | "resumen">("productos");
  
  // Droppable único
  const { setNodeRef, isOver } = useDroppable({
    id: "plantilla-drop-zone",
  });

  useEffect(() => {
    if (!token) return;
    if (productosProp && productosProp.length > 0) {
      setProductosState(productosProp);
      return;
    }
    
    setLoadingProductos(true);
    
    const loadProductos = sedeId 
      ? productosApi.listBySede(token, sedeId)
      : productosApi.listAll(token).then((data: unknown) =>
          Array.isArray(data)
            ? data
            : ((data as { content?: ProductoResponse[] }).content || [])
        );
    
    loadProductos
      .then((prods: ProductoResponse[]) => setProductosState(prods || []))
      .catch(() => toast.error("Error cargando productos"))
      .finally(() => setLoadingProductos(false));
  }, [token, sedeId, productosProp]);

  const { isPerformanceMode } = usePerformance();

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: isPerformanceMode ? 2 : 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: isPerformanceMode ? 50 : 140, tolerance: 8 } })
  );

  const productos = productosProp || productosState;

  const filteredProductos = useMemo(() => {
    if (!Array.isArray(productos) || loadingProductos) return [];
    return productos.filter((p) => {
      const matchesSearch =
        searchQuery === "" ||
        p.nombre.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.codigo?.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesCategoria =
        categoriaFilter === "all" ||
        p.categoria === categoriaFilter ||
        (categoriaFilter === "BEBIDA" && p.tipo === "BEBIDA");

      const alreadyInTemplate = items.some((item) => item.productoId === p.id);
      return matchesSearch && matchesCategoria && !alreadyInTemplate && p.activo;
    });
  }, [productos, searchQuery, categoriaFilter, items, loadingProductos]);

  // Agrupar items por sección
  const itemsBySection = useMemo(() => {
    const grouped: Record<string, MenuPlantillaItemResponse[]> = {};
    ORDEN_SECCIONES.forEach((sec) => {
      grouped[sec.id] = items.filter((item) => (item.seccion || "SEGUNDOS") === sec.id);
    });
    return grouped;
  }, [items]);

  const seccionesConItems = useMemo(() => {
    return ORDEN_SECCIONES.filter((sec) => itemsBySection[sec.id]?.length > 0);
  }, [itemsBySection]);

  const handleDragStart = useCallback(
    (event: DragStartEvent) => {
      const { active } = event;
      const product = productos.find((p) => p.id === active.id);
      if (product) {
        setActiveDragItem(product);
      } else {
        const item = items.find((i) => i.id === active.id);
        if (item) setActiveDragItem(item);
      }
    },
    [productos, items]
  );

  const addProduct = useCallback(
    async (product: ProductoResponse, seccion: string) => {
      if (!token) return;
      setSaving(true);
      try {
        const itemsInSection = items.filter((i) => (i.seccion || "SEGUNDOS") === seccion);
        const ordenVisual = itemsInSection.length;

        const updated = await plantillasApi.addItem(token, plantilla.id, {
          productoId: product.id,
          seccion,
          ordenVisual,
        });

        setItems(updated.items || []);
        toast.success(`${product.nombre} agregado a ${seccion}`);
        onChanged();
      } catch {
        toast.error("Error agregando item");
      } finally {
        setSaving(false);
      }
    },
    [items, onChanged, plantilla.id, token]
  );

  const updateOrder = useCallback(
    async (newItems: MenuPlantillaItemResponse[]) => {
      if (!token) return;
      const updates: { itemId: string; ordenVisual: number; seccion: string }[] = [];

      ORDEN_SECCIONES.forEach((seccion) => {
        const itemsInSection = newItems.filter((i) => (i.seccion || "SEGUNDOS") === seccion.id);
        itemsInSection.forEach((item, index) => {
          updates.push({ itemId: item.id, ordenVisual: index, seccion: seccion.id });
        });
      });

      for (const update of updates) {
        try {
          await plantillasApi.updateItem(token, plantilla.id, update.itemId, {
            ordenVisual: update.ordenVisual,
            seccion: update.seccion,
          });
        } catch (e) {
          console.error("Error actualizando orden:", e);
        }
      }
    },
    [plantilla.id, token]
  );

  const handleDragEnd = useCallback(
    async (event: DragEndEvent) => {
      const { active, over } = event;
      setActiveDragItem(null);

      if (!token) return;
      const activeId = active.id as string;

      // Agregar producto
      const product = productos.find((p) => p.id === activeId);

      const isOverTemplateDropZone = over?.id === "plantilla-drop-zone";
      const isOverExistingTemplateItem = items.some((item) => item.id === String(over?.id));

      if (product && (isOverTemplateDropZone || isOverExistingTemplateItem)) {
        const seccion = CATEGORIA_TO_SECCION[product.categoria] || "SEGUNDOS";
        await addProduct(product, seccion);
        return;
      }

      // Reordenar
      if (activeId !== over?.id && items.some((i) => i.id === activeId)) {
        const oldIndex = items.findIndex((item) => item.id === activeId);
        const newIndex = items.findIndex((item) => item.id === over?.id);
        if (oldIndex !== -1 && newIndex !== -1) {
          const newItems = arrayMove(items, oldIndex, newIndex);
          setItems(newItems);
          await updateOrder(newItems);
        }
      }
    },
    [addProduct, items, productos, token, updateOrder]
  );

  const handleDeleteItem = async (item: MenuPlantillaItemResponse) => {
    if (!token) return;
    try {
      const updated = await plantillasApi.removeItem(token, plantilla.id, item.id);
      setItems(updated.items || []);
      toast.success("Item eliminado");
      onChanged();
    } catch {
      toast.error("Error eliminando item");
    }
  };

  const content = (
    <div className="fixed inset-0 bg-background" style={{ zIndex: 9999 }}>
      <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
        <div className="flex h-full w-full flex-col">
          <div className="xl:hidden border-b bg-background/95 px-3 py-2">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setActiveTabletTab("productos")}
                className={cn(
                  "h-10 rounded-lg text-sm font-semibold transition-colors",
                  activeTabletTab === "productos" ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
                )}
              >
                Agregar Platos
              </button>
              <button
                type="button"
                onClick={() => setActiveTabletTab("resumen")}
                className={cn(
                  "h-10 rounded-lg text-sm font-semibold transition-colors",
                  activeTabletTab === "resumen" ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
                )}
              >
                Resumen del Menu
              </button>
            </div>
          </div>

          <div className="flex min-h-0 flex-1 flex-col xl:grid xl:grid-cols-12">
          {/* Panel izquierdo - Inventario */}
          <div
            className={cn(
              "min-h-0 flex-col bg-muted/20 xl:col-span-4 2xl:col-span-3 xl:flex xl:border-r",
              activeTabletTab === "productos" ? "flex h-full border-b" : "hidden",
              "xl:h-auto"
            )}
          >
            <div className="p-3 md:p-3.5 border-b bg-background">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <LayoutTemplate className="h-5 w-5 text-primary" />
                  <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
                    Inventario de Productos
                  </h2>
                </div>
                <Button variant="ghost" size="icon" onClick={onClose}>
                  <X className="h-4 w-4" />
                </Button>
              </div>

              <div className="mb-2 rounded-lg border border-primary/25 bg-primary/10 px-2.5 py-1.5 text-[10px] text-primary font-medium flex items-center gap-1.5">
                <ArrowRightCircle className="h-4 w-4" />
                En tablet usa el botón Agregar para carga rápida
              </div>

              <div className="relative mb-3">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Buscar producto..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 h-9"
                />
              </div>

              <div className="flex gap-2 flex-wrap">
                {CATEGORIAS_FILTRO.map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => setCategoriaFilter(cat.id)}
                    className={cn(
                      "px-3 py-1.5 rounded-full text-xs font-medium transition-colors",
                      categoriaFilter === cat.id
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted hover:bg-muted/80"
                    )}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            </div>

            <ScrollArea className="flex-1 min-h-0 p-3 md:p-3.5 overscroll-contain" style={{ WebkitOverflowScrolling: "touch" }}>
              {loadingProductos ? (
                <div className="text-center py-8 text-muted-foreground">
                  {isPerformanceMode ? (
                    <div className="h-8 w-8 border-2 border-primary rounded-full mx-auto mb-2 flex items-center justify-center">
                      <span className="text-xs">⏳</span>
                    </div>
                  ) : (
                    <div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full mx-auto mb-2" />
                  )}
                  <p className="text-sm">Cargando productos...</p>
                </div>
              ) : (
                <ProductList
                  products={filteredProductos}
                  onAdd={(product) => {
                    const seccion = CATEGORIA_TO_SECCION[product.categoria] || "SEGUNDOS";
                    void addProduct(product, seccion);
                  }}
                  disableAdd={saving}
                />
              )}
            </ScrollArea>
          </div>

          {/* Panel derecho - Workspace */}
          <div
            className={cn(
              "min-h-0 flex-col bg-background min-w-0 xl:col-span-8 2xl:col-span-9 xl:flex",
              activeTabletTab === "resumen" ? "flex h-full" : "hidden",
              "xl:h-auto"
            )}
          >
            <div className="p-3 md:p-3.5 border-b flex items-center justify-between shrink-0">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Espacio de Trabajo
                </span>
                <h1 className="text-lg font-bold">{plantilla.nombre || "Menú del Día"}</h1>
                <p className="text-xs text-muted-foreground mt-1">
                  Revisa y ajusta los items agregados.
                </p>
              </div>
              <div className="flex items-center gap-6">
                <div className="text-right">
                  <span className="text-xs text-muted-foreground block">Total Items</span>
                  <span className="text-lg font-bold">{items.length} items</span>
                </div>
                <Button onClick={onClose} variant="outline">
                  Cerrar
                </Button>
              </div>
            </div>

            {/* Workspace con zona única */}
            <ScrollArea className="flex-1 min-h-0 p-3 md:p-4 overscroll-contain" style={{ WebkitOverflowScrolling: "touch" }}>
              <div className="space-y-6">
                {/* Zona de Drop Única */}
                <div
                  ref={setNodeRef}
                  className={cn(
                    "relative rounded-2xl border-2 border-dashed p-8 min-h-[200px]",
                    isPerformanceMode ? "transition-none" : "transition-all",
                    isOver
                      ? "border-primary bg-primary/10 shadow-lg shadow-primary/20"
                      : "border-muted-foreground/30 bg-muted/20 hover:border-muted-foreground/50"
                  )}
                >
                  {items.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center py-8">
                      <div className={cn(
                        "w-16 h-16 rounded-full flex items-center justify-center mb-4",
                        isPerformanceMode ? "transition-none" : "transition-all",
                        isOver ? "bg-primary text-primary-foreground scale-110" : "bg-muted text-muted-foreground"
                      )}>
                        <Plus className="h-8 w-8" />
                      </div>
                      <h3 className="text-lg font-semibold text-foreground mb-1">
                        {isOver ? "¡Suelta aquí!" : "Arrastra productos aquí"}
                      </h3>
                      <p className="text-sm text-muted-foreground max-w-sm">
                        {isOver 
                          ? "Se asignarán automáticamente a su categoría"
                          : "Arrastra cualquier producto y se organizará automáticamente"
                        }
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-6">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Package className="h-5 w-5 text-primary" />
                          <span className="font-semibold text-foreground">Items del Menú</span>
                          <span className="text-sm text-muted-foreground">({items.length})</span>
                        </div>
                        {isOver && (
                          <span className={cn(
                            "text-sm font-medium text-primary",
                            isPerformanceMode ? "" : "animate-pulse"
                          )}>
                            ¡Suelta para agregar!
                          </span>
                        )}
                      </div>

                      {/* Secciones con items */}
                      {seccionesConItems.map((seccion) => (
                        <div key={seccion.id} className="space-y-2">
                          <div className="flex items-center gap-2 mb-2">
                            <span className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
                              {seccion.label}
                            </span>
                            <span className="text-xs text-muted-foreground">
                              ({itemsBySection[seccion.id].length})
                            </span>
                          </div>
                          <SortableContext items={itemsBySection[seccion.id].map((i) => i.id)} strategy={verticalListSortingStrategy}>
                            <div className="space-y-2">
                              {itemsBySection[seccion.id].map((item) => (
                                <SortablePlantillaItem
                                  key={item.id}
                                  item={item}
                                  onDelete={handleDeleteItem}
                                />
                              ))}
                            </div>
                          </SortableContext>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Hint */}
                {items.length > 0 && (
                  <div className="flex items-center gap-2 text-xs text-muted-foreground bg-muted/50 rounded-lg px-3 py-2">
                    <span className="text-primary">💡</span>
                    <span>
                      Los productos se agrupan automáticamente por categoría del producto.
                    </span>
                  </div>
                )}
              </div>
            </ScrollArea>
          </div>
          </div>
        </div>

        {/* Drag Overlay */}
        <DragOverlay>
          {activeDragItem && "nombre" in activeDragItem && (
            <div className="flex items-center gap-3 p-3 rounded-xl border bg-card shadow-lg">
              <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center">
                <Package className="h-4 w-4 text-muted-foreground" />
              </div>
              <div>
                <h3 className="font-medium text-sm">{(activeDragItem as ProductoResponse).nombre}</h3>
                <p className="text-xs text-muted-foreground">
                  Se asignará a: {CATEGORIA_TO_SECCION[(activeDragItem as ProductoResponse).categoria] || "Platos Principales"}
                </p>
              </div>
            </div>
          )}
        </DragOverlay>
      </DndContext>
    </div>
  );

  if (typeof document !== "undefined") {
    return createPortal(content, document.body);
  }
  return null;
}
