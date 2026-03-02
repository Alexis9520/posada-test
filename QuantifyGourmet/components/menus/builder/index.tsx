"use client";

import { useState, useMemo, useCallback, useEffect } from "react";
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
  DragOverEvent,
} from "@dnd-kit/core";
import { arrayMove } from "@dnd-kit/sortable";
import { toast } from "react-hot-toast";
import {
  X,
  Search,
  Package,
  GripVertical,
  ArrowRightCircle,
  ChefHat,
  Sparkles,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

import type { MenuResponse, MenuItemResponse } from "@/lib/types/menus";
import type { ProductoResponse } from "@/lib/types/productos";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { menusApi } from "@/lib/api/menus";
import { productosApi } from "@/lib/api/productos";
import { usePOSStore } from "@/lib/store";
import { usePerformance } from "@/app/contexts/PerformanceContext";
import { SafeImage } from "@/components/ui/safe-image";

import { ProductList } from "./ProductList";
import { MenuWorkspace, CATEGORIA_TO_SECCION } from "./MenuWorkspace";

// Categorías del backend para filtros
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

type BuilderTab = "productos" | "crear" | "menu";

type CategoriaCreacion =
  | "POLLOS"
  | "PARRILLAS"
  | "CHAUFAS"
  | "SEGUNDOS"
  | "SOPAS"
  | "LICORES"
  | "GASEOSAS"
  | "REFRESCOS"
  | "COMBOS"
  | "MATES"
  | "EXTRAS";

type TipoCreacion = "ELABORADO" | "BEBIDA" | "COMBO";

type CreateDishForm = {
  nombre: string;
  categoria: CategoriaCreacion;
  tipo: TipoCreacion;
  precioVenta: string;
  codigo: string;
  descripcion: string;
  imagenUrl: string;
};

const CATEGORIAS_CREACION: Array<{ value: CategoriaCreacion; label: string }> = [
  { value: "POLLOS", label: "Pollos" },
  { value: "PARRILLAS", label: "Parrillas" },
  { value: "CHAUFAS", label: "Chaufas" },
  { value: "SEGUNDOS", label: "Segundos" },
  { value: "SOPAS", label: "Sopas" },
  { value: "LICORES", label: "Licores" },
  { value: "GASEOSAS", label: "Gaseosas" },
  { value: "REFRESCOS", label: "Refrescos" },
  { value: "COMBOS", label: "Combos" },
  { value: "MATES", label: "Mates" },
  { value: "EXTRAS", label: "Extras" },
];

const TIPOS_CREACION: Array<{ value: TipoCreacion; label: string }> = [
  { value: "ELABORADO", label: "Elaborado" },
  { value: "BEBIDA", label: "Bebida" },
  { value: "COMBO", label: "Combo" },
];

function buildDefaultCreateDishForm(): CreateDishForm {
  return {
    nombre: "",
    categoria: "POLLOS",
    tipo: "ELABORADO",
    precioVenta: "",
    codigo: "",
    descripcion: "",
    imagenUrl: "",
  };
}

type Props = {
  menu: MenuResponse;
  productos?: ProductoResponse[];
  sedeId?: string | null;
  onClose: () => void;
  onChanged: () => void;
  isActive?: boolean;
  allowDelete?: boolean;
};

export function MenuItemBuilder({
  menu,
  productos: productosProp,
  sedeId,
  onClose,
  onChanged,
  isActive = false,
  allowDelete = true,
}: Props) {
  const { currentUser } = usePOSStore();
  const { isPerformanceMode } = usePerformance();
  const token = currentUser?.token ?? null;

  // Prevenir scroll del body cuando el builder está abierto
  useEffect(() => {
    const originalStyle = window.getComputedStyle(document.body).overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = originalStyle;
    };
  }, []);

  const [searchQuery, setSearchQuery] = useState("");
  const [categoriaFilter, setCategoriaFilter] = useState("all");
  const [menuItems, setMenuItems] = useState<MenuItemResponse[]>(menu.items || []);
  const [activeDragItem, setActiveDragItem] = useState<ProductoResponse | MenuItemResponse | null>(null);
  const [isOverDropZone, setIsOverDropZone] = useState(false);
  const [saving, setSaving] = useState(false);
  const [activeMobileTab, setActiveMobileTab] = useState<BuilderTab>("productos");
  const [activeLeftTab, setActiveLeftTab] = useState<"productos" | "crear">("productos");
  const [createDishForm, setCreateDishForm] = useState<CreateDishForm>(() => buildDefaultCreateDishForm());
  const [createDishErrors, setCreateDishErrors] = useState<Record<string, string>>({});
  const [createDishSubmitting, setCreateDishSubmitting] = useState(false);
  const [createDishMode, setCreateDishMode] = useState<"save_add" | "save_only">("save_add");
  const [showOptionalFields, setShowOptionalFields] = useState(false);
  const [highlightedMenuItemId, setHighlightedMenuItemId] = useState<string | null>(null);
  
  // Estado para productos cargados por sede
  const [productosState, setProductosState] = useState<ProductoResponse[]>(productosProp || []);
  const [loadingProductos, setLoadingProductos] = useState(false);
  
  // Cargar productos del inventario filtrados por sede
  useEffect(() => {
    if (!token) return;
    if (productosProp && productosProp.length > 0) {
      setProductosState(productosProp);
      return;
    }

    if (!sedeId) {
      setProductosState([]);
      return;
    }
    
    setLoadingProductos(true);

    productosApi
      .listBySede(token, sedeId)
      .then((prods) => setProductosState(prods || []))
      .catch(() => toast.error("Error cargando productos"))
      .finally(() => setLoadingProductos(false));
  }, [token, sedeId, productosProp]);

  useEffect(() => {
    if (activeMobileTab === "menu") return;
    setActiveLeftTab(activeMobileTab);
  }, [activeMobileTab]);

  useEffect(() => {
    setCreateDishForm((prev) => {
      if (prev.tipo === "COMBO" && prev.categoria !== "COMBOS") {
        return { ...prev, categoria: "COMBOS" };
      }
      if (prev.tipo === "BEBIDA" && !["GASEOSAS", "REFRESCOS", "MATES", "LICORES"].includes(prev.categoria)) {
        return { ...prev, categoria: "GASEOSAS" };
      }
      return prev;
    });
  }, [createDishForm.tipo]);

  useEffect(() => {
    if (!highlightedMenuItemId) return;

    const timeoutId = window.setTimeout(() => {
      setHighlightedMenuItemId(null);
    }, 2600);

    return () => window.clearTimeout(timeoutId);
  }, [highlightedMenuItemId]);

  const sensors = useSensors(
    useSensor(MouseSensor, { 
      activationConstraint: { distance: isPerformanceMode ? 2 : 5 } 
    }),
    useSensor(TouchSensor, { 
      activationConstraint: { 
        delay: isPerformanceMode ? 50 : 140, 
        tolerance: isPerformanceMode ? 5 : 8 
      } 
    })
  );

  const productos = productosState;

  const filteredProductos = useMemo(() => {
    if (!Array.isArray(productos) || loadingProductos) return [];
    return productos.filter((p) => {
      const matchesSede = !!sedeId && p.sedeCocinaId != null && p.sedeCocinaId === sedeId;

      const matchesSearch =
        searchQuery === "" ||
        p.nombre.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.codigo?.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesCategoria =
        categoriaFilter === "all" ||
        p.categoria === categoriaFilter ||
        (categoriaFilter === "BEBIDA" && p.tipo === "BEBIDA");

      const alreadyInMenu = menuItems.some((item) => item.productoId === p.id);
      return matchesSede && matchesSearch && matchesCategoria && !alreadyInMenu && p.activo;
    });
  }, [productos, searchQuery, categoriaFilter, menuItems, loadingProductos, sedeId]);

  const estimatedRevenue = useMemo(() => {
    return menuItems.reduce((total, item) => {
      const price = item.precioFinal || item.precioBase || 0;
      return total + price;
    }, 0);
  }, [menuItems]);

  const handleDragStart = useCallback((event: DragStartEvent) => {
    const { active } = event;
    const product = productos.find((p) => p.id === active.id);
    if (product) {
      setActiveDragItem(product);
    } else {
      const item = menuItems.find((i) => i.id === active.id);
      if (item) setActiveDragItem(item);
    }
  }, [productos, menuItems]);

  const handleDragOver = useCallback((event: DragOverEvent) => {
    const { over } = event;
    // Detectar si estamos sobre la zona de drop principal
    const overId = String(over?.id ?? "");
    const isOverExistingMenuItem = menuItems.some((item) => item.id === overId);
    setIsOverDropZone(over?.id === "menu-drop-zone" || isOverExistingMenuItem);
  }, [menuItems]);

  const addProduct = useCallback(async (product: ProductoResponse, seccion: string) => {
    if (!token) return;
    setSaving(true);
    try {
      const itemsInSection = menuItems.filter((i) => i.seccion === seccion);
      const ordenVisual = itemsInSection.length;

      const updated = await menusApi.addItemsBatch(token, menu.id, {
        items: [{
          productoId: product.id,
          precioEspecial: null,
          disponible: true,
          seccion,
          ordenVisual,
        }],
      });

      setMenuItems(updated.items || []);
      const addedItem = (updated.items || []).find((item) => item.productoId === product.id);
      if (addedItem) {
        setHighlightedMenuItemId(addedItem.id);
      }
      toast.success(`${product.nombre} agregado a ${seccion}`);
      onChanged?.();
    } catch {
      toast.error("Error agregando item");
    } finally {
      setSaving(false);
    }
  }, [menu.id, menuItems, onChanged, token]);

  const updateCreateDishField = useCallback(<K extends keyof CreateDishForm>(field: K, value: CreateDishForm[K]) => {
    setCreateDishForm((prev) => ({ ...prev, [field]: value }));
    setCreateDishErrors((prev) => ({ ...prev, [field]: "" }));
  }, []);

  const resetCreateDishForm = useCallback(() => {
    setCreateDishErrors({});
    setShowOptionalFields(false);
    setCreateDishForm((prev) => ({
      ...buildDefaultCreateDishForm(),
      categoria: prev.categoria,
      tipo: prev.tipo,
    }));
  }, []);

  const validateCreateDishForm = useCallback(() => {
    const errors: Record<string, string> = {};
    const precio = Number(createDishForm.precioVenta);

    if (!createDishForm.nombre.trim()) {
      errors.nombre = "El nombre es obligatorio";
    }

    if (!Number.isFinite(precio) || precio < 0) {
      errors.precioVenta = "Ingresa un precio valido";
    }

    setCreateDishErrors(errors);

    if (Object.keys(errors).length > 0) {
      toast.error("Completa los campos obligatorios");
      return false;
    }
    return true;
  }, [createDishForm.nombre, createDishForm.precioVenta]);

  const createDish = useCallback(async (mode: "save_add" | "save_only") => {
    if (!token) return;
    if (!sedeId) {
      toast.error("Selecciona una sede antes de crear platos");
      return;
    }
    if (!validateCreateDishForm()) return;

    setCreateDishMode(mode);
    setCreateDishSubmitting(true);

    try {
      const created = await productosApi.create(token, {
        nombre: createDishForm.nombre.trim(),
        categoria: createDishForm.categoria,
        tipo: createDishForm.tipo,
        precioVenta: Number(createDishForm.precioVenta),
        sedeCocinaId: sedeId,
        codigo: createDishForm.codigo.trim() || undefined,
        descripcion: createDishForm.descripcion.trim() || undefined,
        imagenUrl: createDishForm.imagenUrl.trim() || undefined,
      });

      setProductosState((prev) => {
        if (prev.some((p) => p.id === created.id)) return prev;
        return [created, ...prev];
      });

      if (mode === "save_add") {
        const seccion = CATEGORIA_TO_SECCION[created.categoria] || "SEGUNDOS";
        await addProduct(created, seccion);
        setActiveLeftTab("productos");
        setActiveMobileTab("productos");
      } else {
        toast.success("Plato creado y guardado en inventario");
      }

      resetCreateDishForm();
    } catch (e) {
      const message = e instanceof Error ? e.message : "No se pudo crear el plato";
      toast.error(message);
    } finally {
      setCreateDishSubmitting(false);
    }
  }, [
    token,
    sedeId,
    validateCreateDishForm,
    createDishForm.nombre,
    createDishForm.categoria,
    createDishForm.tipo,
    createDishForm.precioVenta,
    createDishForm.codigo,
    createDishForm.descripcion,
    createDishForm.imagenUrl,
    addProduct,
    resetCreateDishForm,
  ]);

  const handleDragEnd = useCallback(async (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveDragItem(null);
    setIsOverDropZone(false);

    if (!token) return;
    const activeId = active.id as string;

    // Agregar nuevo producto al menú (si es un producto del inventario)
    const product = productos.find((p) => p.id === activeId);
    
    const isOverMenuDropZone = over?.id === "menu-drop-zone";
    const isOverExistingMenuItem = menuItems.some((item) => item.id === String(over?.id));

    if (product && (isOverMenuDropZone || isOverExistingMenuItem)) {
      // Determinar sección automáticamente según categoría
      const seccion = CATEGORIA_TO_SECCION[product.categoria] || "SEGUNDOS";
      
      await addProduct(product, seccion);
      return;
    }

    // Reordenar items existentes
    if (activeId !== over?.id && menuItems.some((i) => i.id === activeId)) {
      const oldIndex = menuItems.findIndex((item) => item.id === activeId);
      const newIndex = menuItems.findIndex((item) => item.id === over?.id);
      
      if (oldIndex !== -1 && newIndex !== -1) {
        const newItems = arrayMove(menuItems, oldIndex, newIndex);
        setMenuItems(newItems);
        // TODO: Guardar orden en backend
      }
    }
  }, [addProduct, productos, menuItems, token]);

  const handleToggleDisponible = async (item: MenuItemResponse) => {
    if (!token) return;
    try {
      const updated = await menusApi.updateItemDisponible(token, menu.id, item.id, {
        disponible: !item.disponible,
      });
      setMenuItems(updated.items || []);
    } catch {
      toast.error("Error actualizando disponibilidad");
    }
  };

  const handleUpdatePrecioEspecial = async (item: MenuItemResponse, precio: number | null) => {
    if (!token) return;
    try {
      const updated = await menusApi.updateItemPrecioEspecial(token, menu.id, item.id, {
        precioEspecial: precio,
      });
      setMenuItems(updated.items || []);
    } catch {
      toast.error("Error actualizando precio");
    }
  };

  const handleDeleteItem = async (item: MenuItemResponse) => {
    if (!allowDelete) return;
    if (!token) return;
    
    try {
      // Si el menú está en BORRADOR, usar workaround (reemplazar items vía batch)
      // porque el backend no permite DELETE en estado BORRADOR
      if (menu.estado === "BORRADOR") {
        // Preparar payload para batch - solo incluir items que existen en el backend
        // Primero eliminar el item usando el endpoint normal (puede fallar, lo capturamos)
        try {
          await menusApi.deleteItem(token, menu.id, item.id);
        } catch {
          // Si falla por el estado BORRADOR, usamos el workaround
          // Limpiar todos los items y volver a agregar los restantes
          // Nota: Esto es un workaround, idealmente el backend debería permitir DELETE en BORRADOR
          
          // Como alternativa, deshabilitamos el item en lugar de eliminarlo
          // hasta que el menú se active
          await menusApi.updateItemDisponible(token, menu.id, item.id, {
            disponible: false,
          });
          
          toast.success("Item marcado como no disponible (no se puede eliminar en borrador)");
          
          // Recargar el menú para ver el cambio
          const menuActualizado = await menusApi.getById(token, menu.id);
          setMenuItems(menuActualizado.items || []);
          onChanged?.();
          return;
        }
        
        // Si el DELETE funcionó, actualizamos la lista
        const menuActualizado = await menusApi.getById(token, menu.id);
        setMenuItems(menuActualizado.items || []);
        toast.success("Item eliminado");
        onChanged?.();
        return;
      }
      
      // Para otros estados (ACTIVO, etc.), usar DELETE normal
      const updated = await menusApi.deleteItem(token, menu.id, item.id);
      setMenuItems(updated.items || []);
      toast.success("Item eliminado");
      onChanged?.();
    } catch (e) {
      const message = e instanceof Error ? e.message : "Error eliminando item";
      toast.error(message);
    }
  };

  const content = (
    <div 
      className="fixed inset-0 bg-background" 
      style={{ zIndex: 9999, width: "100vw", height: "100dvh", top: 0, left: 0 }}
    >
      <DndContext
        sensors={sensors}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
      >
        <div className="flex h-full w-full flex-col">
          <div className="xl:hidden border-b bg-background/95 px-3 py-2">
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setActiveMobileTab("productos")}
                className={cn(
                  "h-10 rounded-lg text-xs font-semibold transition-colors",
                  activeMobileTab === "productos"
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground"
                )}
              >
                Agregar
              </button>
              <button
                type="button"
                onClick={() => setActiveMobileTab("crear")}
                className={cn(
                  "h-10 rounded-lg text-xs font-semibold transition-colors",
                  activeMobileTab === "crear"
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground"
                )}
              >
                Crear plato
              </button>
              <button
                type="button"
                onClick={() => setActiveMobileTab("menu")}
                className={cn(
                  "h-10 rounded-lg text-xs font-semibold transition-colors",
                  activeMobileTab === "menu"
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground"
                )}
              >
                Menu
              </button>
            </div>
          </div>

          <div className="flex min-h-0 flex-1 flex-col xl:grid xl:grid-cols-12">
          {/* Panel izquierdo - Inventario */}
          <div
            className={cn(
              "min-h-0 flex-col bg-muted/20 xl:col-span-4 2xl:col-span-3 xl:flex xl:border-b-0 xl:border-r",
              activeMobileTab !== "menu" ? "flex h-full border-b" : "hidden",
              "xl:h-auto"
            )}
          >
            {/* Header */}
            <div className="p-3 md:p-3.5 border-b bg-background">
              <div className="flex items-center justify-between mb-2.5">
                <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  {activeLeftTab === "crear" ? "Crear Plato" : isActive ? "Menú Publicado" : "Inventario de Productos"}
                </h2>
                <Button variant="ghost" size="icon" className="h-9 w-9" onClick={onClose}>
                  <X className="h-4 w-4" />
                </Button>
              </div>

              <div className="hidden xl:grid grid-cols-2 gap-2 mb-3">
                <button
                  type="button"
                  onClick={() => setActiveLeftTab("productos")}
                  className={cn(
                    "h-9 rounded-lg text-xs font-semibold transition-colors",
                    activeLeftTab === "productos" ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
                  )}
                >
                  Agregar
                </button>
                <button
                  type="button"
                  onClick={() => setActiveLeftTab("crear")}
                  className={cn(
                    "h-9 rounded-lg text-xs font-semibold transition-colors",
                    activeLeftTab === "crear" ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
                  )}
                >
                  Crear plato
                </button>
              </div>

              {activeLeftTab === "productos" && isActive ? (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                  <p className="font-medium">Este menú está ACTIVO</p>
                  <p className="mt-1">Puedes seguir agregando platos y ajustar disponibilidad/precios en vivo.</p>
                </div>
              ) : activeLeftTab === "productos" ? (
                <>
                  <div className={cn(
                    "mb-2 rounded-lg border border-primary/25 bg-primary/10 px-2.5 py-1.5 text-[10px] text-primary font-medium flex items-center gap-1.5",
                    isPerformanceMode ? "transition-none" : "transition-all"
                  )}>
                    <ArrowRightCircle className="h-4 w-4" />
                    En tablet usa el boton Agregar de cada producto
                  </div>

                  {/* Búsqueda */}
                  <div className="relative mb-2">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                      <Search className="h-4 w-4" />
                    </span>
                    <Input
                      placeholder="Buscar producto..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-9 h-9"
                    />
                  </div>

                  {/* Categorías */}
                  <div className="flex gap-2 flex-wrap">
                    {CATEGORIAS_FILTRO.map((cat) => (
                      <button
                        key={cat.id}
                        onClick={() => setCategoriaFilter(cat.id)}
                        className={cn(
                          "px-2.5 py-1 rounded-full text-[11px] font-medium",
                          isPerformanceMode ? "transition-none" : "transition-colors",
                          categoriaFilter === cat.id
                            ? "bg-primary text-primary-foreground"
                            : "bg-muted hover:bg-muted/80"
                        )}
                      >
                        {cat.label}
                      </button>
                    ))}
                  </div>
                </>
              ) : (
                <div className="rounded-lg border border-primary/20 bg-primary/5 p-3">
                  <div className="flex items-start gap-2">
                    <Sparkles className="h-4 w-4 text-primary mt-0.5" />
                    <div>
                      <p className="text-xs font-semibold text-foreground">Flujo rapido mobile-first</p>
                      <p className="text-[11px] text-muted-foreground mt-1">
                        Guarda y agrega al menu sin salir del modal.
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Lista de productos */}
            {activeLeftTab === "productos" && (
              <ScrollArea className="flex-1 min-h-0 p-3 md:p-3.5 overscroll-contain" style={{ WebkitOverflowScrolling: "touch" }}>
                {loadingProductos ? (
                  <div className="text-center py-8 text-muted-foreground">
                    {isPerformanceMode ? (
                      <p className="text-sm">Cargando productos...</p>
                    ) : (
                      <>
                        <div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full mx-auto mb-2" />
                        <p className="text-sm">Cargando productos...</p>
                      </>
                    )}
                  </div>
                ) : filteredProductos.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <Package className="h-10 w-10 mx-auto mb-2 opacity-50" />
                    <p className="text-sm">No hay productos disponibles</p>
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
            )}

            {activeLeftTab === "crear" && (
              <ScrollArea className="flex-1 min-h-0 p-3 md:p-3.5 overscroll-contain" style={{ WebkitOverflowScrolling: "touch" }}>
                <div className="space-y-3 pb-20">
                  <div className="rounded-xl border border-primary/20 bg-primary/5 overflow-hidden">
                    <div className="p-3 border-b border-primary/15 flex items-center gap-2">
                      <ChefHat className="h-4 w-4 text-primary" />
                      <div>
                        <p className="text-sm font-semibold text-foreground">Datos basicos</p>
                        <p className="text-[11px] text-muted-foreground">Campos obligatorios para crear y agregar</p>
                      </div>
                    </div>

                    <div className="p-3 space-y-3">
                      <div className="space-y-1.5">
                        <Label className={cn("text-xs", createDishErrors.nombre && "text-destructive")}>Nombre *</Label>
                        <Input
                          value={createDishForm.nombre}
                          onChange={(e) => updateCreateDishField("nombre", e.target.value)}
                          placeholder="Ej: 1/4 Pollo a la Brasa"
                          className={cn("h-10", createDishErrors.nombre && "border-destructive")}
                        />
                        {createDishErrors.nombre && <p className="text-[11px] text-destructive">{createDishErrors.nombre}</p>}
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div className="space-y-1.5">
                          <Label className="text-xs">Categoria *</Label>
                          <Select
                            value={createDishForm.categoria}
                            onValueChange={(value) => updateCreateDishField("categoria", value as CategoriaCreacion)}
                          >
                            <SelectTrigger className="h-10">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {CATEGORIAS_CREACION.map((cat) => (
                                <SelectItem key={cat.value} value={cat.value}>
                                  {cat.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="space-y-1.5">
                          <Label className="text-xs">Tipo *</Label>
                          <Select
                            value={createDishForm.tipo}
                            onValueChange={(value) => updateCreateDishField("tipo", value as TipoCreacion)}
                          >
                            <SelectTrigger className="h-10">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {TIPOS_CREACION.map((tipo) => (
                                <SelectItem key={tipo.value} value={tipo.value}>
                                  {tipo.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <Label className={cn("text-xs", createDishErrors.precioVenta && "text-destructive")}>Precio *</Label>
                        <div className="relative">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">S/</span>
                          <Input
                            type="number"
                            min="0"
                            step="0.01"
                            inputMode="decimal"
                            value={createDishForm.precioVenta}
                            onChange={(e) => updateCreateDishField("precioVenta", e.target.value)}
                            placeholder="0.00"
                            className={cn("h-10 pl-8", createDishErrors.precioVenta && "border-destructive")}
                          />
                        </div>
                        {createDishErrors.precioVenta && <p className="text-[11px] text-destructive">{createDishErrors.precioVenta}</p>}
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-xs">Sede cocina</Label>
                        <Input value={sedeId ?? "Sin sede"} disabled className="h-10 bg-muted" />
                      </div>
                    </div>
                  </div>

                  <div className="rounded-xl border border-border overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setShowOptionalFields((prev) => !prev)}
                      className="w-full px-3 py-2.5 flex items-center justify-between text-left"
                    >
                      <div>
                        <p className="text-sm font-semibold text-foreground">Campos opcionales</p>
                        <p className="text-[11px] text-muted-foreground">Codigo, imagen y descripcion</p>
                      </div>
                      {showOptionalFields ? <ChevronUp className="h-4 w-4 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 text-muted-foreground" />}
                    </button>

                    {showOptionalFields && (
                      <div className="p-3 border-t border-border space-y-3">
                        <div className="space-y-1.5">
                          <Label className="text-xs">Codigo</Label>
                          <Input
                            value={createDishForm.codigo}
                            onChange={(e) => updateCreateDishField("codigo", e.target.value)}
                            placeholder="Ej: P001"
                            className="h-10"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <Label className="text-xs">URL imagen</Label>
                          <Input
                            value={createDishForm.imagenUrl}
                            onChange={(e) => updateCreateDishField("imagenUrl", e.target.value)}
                            placeholder="https://..."
                            className="h-10"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <Label className="text-xs">Descripcion</Label>
                          <Textarea
                            value={createDishForm.descripcion}
                            onChange={(e) => updateCreateDishField("descripcion", e.target.value)}
                            placeholder="Descripcion corta para cocina o caja"
                            rows={2}
                            className="resize-none"
                          />
                        </div>

                        {createDishForm.imagenUrl.trim() && (
                          <div className="h-24 rounded-lg overflow-hidden border border-border bg-muted/30">
                            <SafeImage src={createDishForm.imagenUrl.trim()} alt="Preview plato" className="h-full w-full object-cover" />
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                <div className="fixed bottom-0 left-0 right-0 xl:static z-20 border-t border-border bg-background/95 backdrop-blur p-3 space-y-2 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
                  <Button
                    className="w-full h-11 font-semibold"
                    onClick={() => {
                      void createDish("save_add");
                    }}
                    disabled={createDishSubmitting}
                  >
                    {createDishSubmitting && createDishMode === "save_add" ? "Guardando..." : "Guardar y agregar al menu"}
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full h-10"
                    onClick={() => {
                      void createDish("save_only");
                    }}
                    disabled={createDishSubmitting}
                  >
                    {createDishSubmitting && createDishMode === "save_only" ? "Guardando..." : "Guardar solo inventario"}
                  </Button>
                </div>
              </ScrollArea>
            )}
          </div>

          {/* Panel derecho - Workspace con Drop Único */}
          <div
            className={cn(
              "min-h-0 flex-col bg-background min-w-0 xl:col-span-8 2xl:col-span-9 xl:flex",
              activeMobileTab === "menu" ? "flex h-full" : "hidden",
              "xl:h-auto"
            )}
          >
            {/* Header */}
            <div className="p-3 md:p-3.5 border-b flex items-center justify-between gap-2 shrink-0">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  {isActive ? "Menú Publicado" : "Edición del Menú"}
                </span>
                <h1 className="text-base font-bold">{menu.nombre || "Menú del Día"}</h1>
                <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1.5">
                  {!isActive && (
                    <>
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                      <span>Los cambios se guardan automáticamente</span>
                    </>
                  )}
                  {isActive && "Puedes agregar items y editar disponibilidad/precios"}
                </p>
              </div>
              <div className="flex items-center gap-3 md:gap-6">
                {!isActive && (
                  <Button
                    variant="outline"
                    className="h-9 px-3 text-xs md:text-sm"
                    onClick={() => {
                      setActiveLeftTab("productos");
                      setActiveMobileTab("productos");
                    }}
                  >
                    Agregar platos
                  </Button>
                )}
                <div className="text-right hidden sm:block">
                  <span className="text-xs text-muted-foreground block">Ingreso Estimado</span>
                  <span className="text-lg font-bold text-primary">
                    S/ {estimatedRevenue.toFixed(2)}
                  </span>
                </div>
                <Button 
                  onClick={onClose} 
                  className="h-9 px-4 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold"
                >
                  Listo ✓
                </Button>
              </div>
            </div>

            {/* Workspace con zona de drop única */}
            <ScrollArea className="flex-1 min-h-0 p-3 md:p-4 overscroll-contain" style={{ WebkitOverflowScrolling: "touch" }}>
              <MenuWorkspace
                items={menuItems}
                onToggleDisponible={handleToggleDisponible}
                onUpdatePrecio={handleUpdatePrecioEspecial}
                onDelete={handleDeleteItem}
                allowDelete={allowDelete}
                enableReorder={false}
                isActive={isActive}
                isOver={isOverDropZone}
                highlightedItemId={highlightedMenuItemId}
                focusKey={activeMobileTab}
              />
            </ScrollArea>
          </div>
          </div>
        </div>

        {/* Drag Overlay */}
        <DragOverlay>
          {activeDragItem && "nombre" in activeDragItem && (
            <div className="flex items-center gap-3 p-3 rounded-xl border bg-card shadow-lg">
              <GripVertical className="h-4 w-4 text-muted-foreground" />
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
