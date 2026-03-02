"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  Plus,
  Minus,
  ChefHat,
  UtensilsCrossed,
  Trash2,
  Search,
  X,
  MapPin,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { SafeImage } from "@/components/ui/safe-image";
import { cn } from "@/lib/utils";
import { MenuItem, OrderType, Site } from "@/lib/store";
import {
  CreatePedidoItemImprovisadoRequest,
  CreatePedidoItemRequest,
  MenuOperativoSede,
  PedidoItemExtraRequest,
} from "@/app/tables/types/pedido";
import { Sede } from "@/hooks/useSedes";
import { usePerformance } from "@/app/contexts/PerformanceContext";
import { usePOSStore } from "@/lib/store";
import { API_URL } from "@/lib/config";

interface OrderDraftItem {
  item: CatalogMenuItem;
  quantity: number;
  notes: string;
  orderType: OrderType;
}

interface SugeribleExtraItem {
  id: string;
  nombre: string;
  precioVenta: number;
}

interface CatalogModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tableLabel?: string;
  tableCapacity?: number;
  pedidoTipo: OrderType;
  modoPedido: "NUEVO" | "ADENDA";
  menuBySede: MenuOperativoSede[];
  allSedes: Sede[]; // Todas las sedes reales del sistema para seleccionar cocina
  loading: boolean;
  onSubmit: (data: {
    items: CreatePedidoItemRequest[];
    itemsImprovisados: CreatePedidoItemImprovisadoRequest[];
    notas: string;
  }) => Promise<void>;
}

interface CatalogMenuItem extends MenuItem {
  productoId: string;
  sedeCocinaId: string;
  sedeCocinaNombre: string;
  sedeTipo?: "POLLERIA" | "RESTAURANTE" | "BAR";
}

type DraftItemExtrasState = Record<string, Record<string, number>>;

interface ImprovisedDraftItem {
  id: string;
  descripcion: string;
  precio: number;
  tipo: OrderType;
  cantidad: number;
  sedeCocinaId: string;
  sedeCocinaNombre: string;
  notas: string;
}

// Colores de categorías según el diseño
const CATEGORY_COLORS: Record<string, { bg: string; text: string; active: string }> = {
  "Pollos": { bg: "bg-orange-100 dark:bg-orange-500/10", text: "text-orange-600 dark:text-orange-400", active: "bg-orange-500" },
  "Parrillas": { bg: "bg-zinc-200 dark:bg-zinc-700", text: "text-zinc-700 dark:text-zinc-300", active: "bg-zinc-500 dark:bg-zinc-600" },
  "Guarniciones": { bg: "bg-zinc-200 dark:bg-zinc-700", text: "text-zinc-700 dark:text-zinc-300", active: "bg-zinc-500 dark:bg-zinc-600" },
  "Bebidas": { bg: "bg-zinc-200 dark:bg-zinc-700", text: "text-zinc-700 dark:text-zinc-300", active: "bg-zinc-500 dark:bg-zinc-600" },
  "Adicionales": { bg: "bg-zinc-200 dark:bg-zinc-700", text: "text-zinc-700 dark:text-zinc-300", active: "bg-zinc-500 dark:bg-zinc-600" },
  "Combos": { bg: "bg-rose-100 dark:bg-rose-500/10", text: "text-rose-600 dark:text-rose-400", active: "bg-rose-500" },
};

// Normalizar nombres de secciones
function normalizeSection(section?: string | null) {
  if (!section || section.trim() === "") return "Otros";
  const value = section.trim();
  // Simple mapping based on known categories
  const normalized = value.charAt(0).toUpperCase() + value.slice(1).toLowerCase();

  if (normalized.includes("Pollo") || normalized.includes("Brasa")) return "Pollos";
  if (normalized.includes("Parrilla") || normalized.includes("Anticucho")) return "Parrillas";
  if (normalized.includes("Bebida") || normalized.includes("Gaseosa") || normalized.includes("Refresco")) return "Bebidas";
  if (normalized.includes("Guarnicion") || normalized.includes("Papa") || normalized.includes("Ensalada") || normalized.includes("Arroz")) return "Guarniciones";
  if (normalized.includes("Combo")) return "Combos";
  if (normalized.includes("Adicional")) return "Adicionales";

  return normalized;
}

export function CatalogModal({
  open,
  onOpenChange,
  tableLabel,
  tableCapacity,
  pedidoTipo,
  modoPedido,
  menuBySede,
  allSedes,
  loading,
  onSubmit,
}: CatalogModalProps) {
  const { isPerformanceMode } = usePerformance();
  const { currentUser } = usePOSStore();
  const [activeSedeId, setActiveSedeId] = useState<string>("");
  const [activeCategory, setActiveCategory] = useState<string>("TODOS");
  const [draftItems, setDraftItems] = useState<Record<string, OrderDraftItem>>({});
  const [improvisedItems, setImprovisedItems] = useState<ImprovisedDraftItem[]>([]);
  const [sending, setSending] = useState(false);
  const [showCart, setShowCart] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [extrasSugeribles, setExtrasSugeribles] = useState<SugeribleExtraItem[]>([]);
  const [loadingExtrasSugeribles, setLoadingExtrasSugeribles] = useState(false);
  const [draftItemExtras, setDraftItemExtras] = useState<DraftItemExtrasState>({});

  // Estados para tipo de orden y notas
  const [orderType, setOrderType] = useState<OrderType>("MESA");
  const [orderNotes, setOrderNotes] = useState("");

  // Estados para Plato Improvisado
  const [showImprovisedModal, setShowImprovisedModal] = useState(false);
  const [improvisedDescription, setImprovisedDescription] = useState("");
  const [improvisedPrice, setImprovisedPrice] = useState("");
  const [improvisedQuantity, setImprovisedQuantity] = useState("1");
  const [improvisedOrderType, setImprovisedOrderType] = useState<OrderType>("MESA");
  const [improvisedSedeCocinaId, setImprovisedSedeCocinaId] = useState("");

  // Estados para editar notas de item individual
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [editingItemNotes, setEditingItemNotes] = useState("");

  const itemTypeLocked = pedidoTipo !== "MESA";

  const getEffectiveItemType = useCallback(
    (entry: OrderDraftItem): OrderType => (itemTypeLocked ? pedidoTipo : entry.orderType),
    [itemTypeLocked, pedidoTipo]
  );

  const allowsExtras = useCallback(
    (type: OrderType) => type === "LLEVAR" || type === "DELIVERY",
    []
  );

  const normalizeExtrasResponse = useCallback((payload: unknown): {
    items: Array<{
      id?: string;
      productoId?: string;
      nombre?: string;
      precioVenta?: number;
      activo?: boolean;
      esExtraSugerible?: boolean;
      categoria?: string;
    }>;
    hasNext: boolean;
  } => {
    if (Array.isArray(payload)) {
      return {
        items: payload as Array<{
          id?: string;
          productoId?: string;
          nombre?: string;
          precioVenta?: number;
          activo?: boolean;
          esExtraSugerible?: boolean;
          categoria?: string;
        }>,
        hasNext: false,
      };
    }

    if (!payload || typeof payload !== "object") {
      return { items: [], hasNext: false };
    }

    const data = payload as {
      content?: unknown;
      items?: unknown;
      data?: { content?: unknown; items?: unknown; last?: boolean; totalPages?: number; pageNumber?: number };
      last?: boolean;
      totalPages?: number;
      pageNumber?: number;
    };

    const rawItems = Array.isArray(data.content)
      ? data.content
      : Array.isArray(data.items)
        ? data.items
        : Array.isArray(data.data?.content)
          ? data.data?.content
          : Array.isArray(data.data?.items)
            ? data.data?.items
            : [];

    const pageNumber = Number(data.pageNumber ?? data.data?.pageNumber ?? 0);
    const totalPages = Number(data.totalPages ?? data.data?.totalPages ?? 1);
    const explicitLast = data.last ?? data.data?.last;
    const hasNext = typeof explicitLast === "boolean" ? !explicitLast : pageNumber + 1 < totalPages;

    return {
      items: rawItems as Array<{
        id?: string;
        productoId?: string;
        nombre?: string;
        precioVenta?: number;
        activo?: boolean;
        esExtraSugerible?: boolean;
        categoria?: string;
      }>,
      hasNext,
    };
  }, []);

  // Limpiar estado al abrir el modal
  useEffect(() => {
    if (open) {
      setDraftItems({});
      setImprovisedItems([]);
      setShowCart(false);
      setShowImprovisedModal(false);
      setOrderType(pedidoTipo);
      setImprovisedOrderType(pedidoTipo);
      setOrderNotes("");
      setSearchQuery("");
      setDraftItemExtras({});
      setActiveCategory("TODOS"); // Resetear categoría a "TODOS" al abrir
      setEditingItemId(null);
      setEditingItemNotes("");
      setImprovisedDescription("");
      setImprovisedPrice("");
      setImprovisedQuantity("1");
      setImprovisedSedeCocinaId("");
    }
  }, [open, pedidoTipo]);

  useEffect(() => {
    const fetchExtrasSugeribles = async () => {
      if (!open || !currentUser?.token) return;

      setLoadingExtrasSugeribles(true);
      try {
        const collected: SugeribleExtraItem[] = [];
        const seen = new Set<string>();
        let page = 0;
        let hasNext = true;

        while (hasNext) {
          const params = new URLSearchParams({
            activo: "true",
            categoria: "EXTRAS",
            page: String(page),
            size: "200",
          });
          const response = await fetch(`${API_URL}/productos?${params.toString()}`, {
            headers: {
              Authorization: `Bearer ${currentUser.token}`,
              "Content-Type": "application/json",
            },
          });

          if (!response.ok) {
            throw new Error(`Error ${response.status}`);
          }

          const payload = await response.json();
          const { items, hasNext: nextPage } = normalizeExtrasResponse(payload);

          items.forEach((product) => {
            const id = String(product.id ?? product.productoId ?? "");
            if (!id || seen.has(id)) return;
            const categoria = String(product.categoria ?? "").toUpperCase();
            if (product.activo === false || !product.esExtraSugerible || categoria !== "EXTRAS") return;
            seen.add(id);
            collected.push({
              id,
              nombre: String(product.nombre ?? "Producto"),
              precioVenta: Number(product.precioVenta ?? 0),
            });
          });

          hasNext = nextPage;
          page += 1;

          if (page > 20) {
            hasNext = false;
          }
        }

        collected.sort((a, b) => a.nombre.localeCompare(b.nombre));
        setExtrasSugeribles(collected);
      } catch {
        setExtrasSugeribles([]);
      } finally {
        setLoadingExtrasSugeribles(false);
      }
    };

    void fetchExtrasSugeribles();
  }, [open, currentUser?.token, normalizeExtrasResponse]);

  const sedesActivas = useMemo(
    () => {
      // Filtrar solo sedes POLLERIA y RESTAURANTE con menú activo
      const sedesFiltradas = (menuBySede || []).filter(
        (sede) => {
          if (sede.estadoMenuDia !== "ACTIVO" || !sede.menuActivo) return false;
          // Obtener el tipo de sede desde allSedes
          const sedeInfo = allSedes.find((s) => s.id === sede.sedeId);
          const tipo = sedeInfo?.tipo;
          // Incluir solo POLLERIA y RESTAURANTE
          return tipo === "POLLERIA" || tipo === "RESTAURANTE";
        }
      );
      return sedesFiltradas;
    },
    [menuBySede, allSedes]
  );

  const improvisedKitchenSedes = useMemo(
    () => allSedes.filter((sede) => sede.tipo === "POLLERIA" || sede.tipo === "RESTAURANTE"),
    [allSedes]
  );

  useEffect(() => {
    if (!activeSedeId && sedesActivas.length > 0) {
      setActiveSedeId(sedesActivas[0].sedeId);
    }
  }, [activeSedeId, sedesActivas]);

  const activeSedeMenuItems = useMemo<CatalogMenuItem[]>(() => {
    // Combinar items de todas las sedes POLLERIA y RESTAURANTE
    if (sedesActivas.length === 0) return [];

    const allItems: CatalogMenuItem[] = [];
    
    sedesActivas.forEach((sedeActiva) => {
      if (!sedeActiva.menuActivo?.items) return;
      
      const sedeInfo = allSedes.find((s) => s.id === sedeActiva.sedeId);
      const sedeTipo = sedeInfo?.tipo as "POLLERIA" | "RESTAURANTE" | "BAR" | undefined;
      
      const items = sedeActiva.menuActivo.items
        .filter((item) => item.disponible)
        .map((item, index) => ({
          // Usar ID del item del menú si existe, o generar uno único con índice
          id: item.id || `${item.productoId}__${sedeActiva.sedeId}__${index}`,
          productoId: item.productoId,
          name: item.productoNombre,
          category: item.seccion || "Otros",
          price: item.precioFinal ?? item.precioEspecial ?? item.precioBase ?? 0,
          image: item.imagenUrl || undefined,
          available: item.disponible,
          sites: [sedeTipo?.toLowerCase() as Site || "polleria"].filter(Boolean) as Site[],
          sedeCocinaId: sedeActiva.sedeId,
          sedeCocinaNombre: sedeActiva.sedeNombre,
          sedeTipo,
        }));
      allItems.push(...items);
    });

    return allItems.sort((a, b) => a.name.localeCompare(b.name));
  }, [sedesActivas, allSedes]);

  // Agrupar items por categoría
  const categories = useMemo(() => {
    const map = new Map<string, CatalogMenuItem[]>();
    activeSedeMenuItems.forEach((item) => {
      const section = normalizeSection(item.category);
      if (!map.has(section)) map.set(section, []);
      map.get(section)!.push(item);
    });

    // Ordenar: Pollos primero, luego el resto alfabéticamente
    const entries = Array.from(map.entries());
    const pollos = entries.find(([k]) => k === "Pollos");
    const others = entries.filter(([k]) => k !== "Pollos").sort((a, b) => a[0].localeCompare(b[0]));

    return pollos ? [pollos, ...others] : others;
  }, [activeSedeMenuItems]);

  // Mantener "TODOS" seleccionado por defecto, o la primera categoría si no hay "TODOS"
  useEffect(() => {
    if (categories.length > 0 && activeCategory !== "TODOS") {
      // Si la categoría activa no existe en las categorías actuales, volver a "TODOS"
      const exists = categories.find(([k]) => k === activeCategory);
      if (!exists) {
        setActiveCategory("TODOS");
      }
    }
  }, [categories, activeCategory]);

  const activeItems = useMemo(() => {
    // Si hay búsqueda, filtrar todos los productos disponibles
    if (searchQuery.trim() !== "") {
      const query = searchQuery.toLowerCase();
      return activeSedeMenuItems.filter(item =>
        item.name.toLowerCase().includes(query) ||
        normalizeSection(item.category).toLowerCase().includes(query)
      );
    }

    // Si está seleccionado "TODOS", mostrar todos los productos de la sede
    if (activeCategory === "TODOS") {
      return activeSedeMenuItems;
    }

    const cat = categories.find(([k]) => k === activeCategory);
    return cat ? cat[1] : [];
  }, [categories, activeCategory, searchQuery, activeSedeMenuItems]);

  useEffect(() => {
    setDraftItemExtras((prev) => {
      let changed = false;
      const next: DraftItemExtrasState = {};

      Object.entries(prev).forEach(([draftItemId, extras]) => {
        const draftEntry = draftItems[draftItemId];
        if (!draftEntry) {
          changed = true;
          return;
        }

        if (!allowsExtras(getEffectiveItemType(draftEntry))) {
          changed = true;
          return;
        }

        next[draftItemId] = extras;
      });

      return changed ? next : prev;
    });
  }, [draftItems, allowsExtras, getEffectiveItemType]);

  const total = useMemo(() => {
    const totalCatalogo = Object.values(draftItems).reduce(
      (acc, entry) => acc + entry.quantity * entry.item.price,
      0
    );
    const precioPorExtra = new Map(extrasSugeribles.map((extra) => [extra.id, extra.precioVenta]));
    const totalExtras = Object.entries(draftItemExtras).reduce((acc, [, extrasByProducto]) => {
      return (
        acc +
        Object.entries(extrasByProducto).reduce((subtotal, [extraId, cantidad]) => {
          const precio = precioPorExtra.get(extraId) ?? 0;
          return subtotal + precio * cantidad;
        }, 0)
      );
    }, 0);
    const totalImprovisados = improvisedItems.reduce((acc, item) => acc + item.cantidad * item.precio, 0);
    return totalCatalogo + totalExtras + totalImprovisados;
  }, [draftItems, improvisedItems, draftItemExtras, extrasSugeribles]);

  const itemCount = useMemo(() => {
    const itemsCatalogo = Object.values(draftItems).reduce((acc, entry) => acc + entry.quantity, 0);
    const itemsImprovisados = improvisedItems.reduce((acc, item) => acc + item.cantidad, 0);
    return itemsCatalogo + itemsImprovisados;
  }, [draftItems, improvisedItems]);

  const selectedImprovisedKitchenSede = useMemo(
    () => improvisedKitchenSedes.find((sede) => sede.id === improvisedSedeCocinaId) ?? null,
    [improvisedKitchenSedes, improvisedSedeCocinaId]
  );

  const canAddImprovisedDish =
    improvisedDescription.trim().length > 0 &&
    improvisedPrice !== "" &&
    parseFloat(improvisedPrice) > 0 &&
    improvisedQuantity !== "" &&
    parseInt(improvisedQuantity, 10) > 0 &&
    !!improvisedSedeCocinaId;

  const handleOpenImprovisedModal = () => {
    setImprovisedDescription("");
    setImprovisedPrice("");
    setImprovisedQuantity("1");
    setImprovisedSedeCocinaId("");
    setImprovisedOrderType(itemTypeLocked ? pedidoTipo : orderType);
    setShowImprovisedModal(true);
  };

  const handleAddItem = (item: CatalogMenuItem) => {
    setDraftItems((prev) => {
      const current = prev[item.id];
      const nextQty = current ? current.quantity + 1 : 1;
      return {
        ...prev,
        [item.id]: {
          item,
          quantity: nextQty,
          notes: current?.notes ?? "",
          orderType: current?.orderType ?? (itemTypeLocked ? pedidoTipo : orderType),
        },
      };
    });
  };

  const handleRemoveItem = (itemId: string) => {
    setDraftItems((prev) => {
      const current = prev[itemId];
      if (!current) return prev;
      if (current.quantity <= 1) {
        const next = { ...prev };
        delete next[itemId];
        setDraftItemExtras((prevExtras) => {
          const nextExtras = { ...prevExtras };
          delete nextExtras[itemId];
          return nextExtras;
        });
        return next;
      }
      return {
        ...prev,
        [itemId]: { ...current, quantity: current.quantity - 1 },
      };
    });
  };

  // Toggle rápido entre MESA y LLEVAR para un item individual
  const handleToggleItemOrderType = (itemId: string) => {
    setDraftItems((prev) => {
      const current = prev[itemId];
      if (!current) return prev;
      // Alternar entre MESA y LLEVAR (solo esos dos para simplificar)
      const newOrderType: OrderType = current.orderType === "MESA" ? "LLEVAR" : "MESA";
      if (newOrderType === "MESA") {
        setDraftItemExtras((prevExtras) => {
          const nextExtras = { ...prevExtras };
          delete nextExtras[itemId];
          return nextExtras;
        });
      }
      return {
        ...prev,
        [itemId]: { ...current, orderType: newOrderType },
      };
    });
  };

  const handleToggleExtra = (draftItemId: string, extraId: string, checked: boolean) => {
    setDraftItemExtras((prev) => {
      const itemExtras = { ...(prev[draftItemId] || {}) };
      if (!checked) {
        delete itemExtras[extraId];
      } else {
        itemExtras[extraId] = itemExtras[extraId] && itemExtras[extraId] > 0 ? itemExtras[extraId] : 1;
      }

      const next = { ...prev };
      if (Object.keys(itemExtras).length === 0) {
        delete next[draftItemId];
      } else {
        next[draftItemId] = itemExtras;
      }
      return next;
    });
  };

  const handleExtraQuantityChange = (draftItemId: string, extraId: string, quantity: number) => {
    setDraftItemExtras((prev) => {
      const current = prev[draftItemId] || {};
      if (!(extraId in current)) return prev;

      const safeQuantity = Math.max(1, Math.floor(quantity || 1));
      return {
        ...prev,
        [draftItemId]: {
          ...current,
          [extraId]: safeQuantity,
        },
      };
    });
  };

  const handleAddImprovisedDish = () => {
    const price = parseFloat(improvisedPrice);
    const quantity = parseInt(improvisedQuantity, 10);
    const selectedSede = improvisedKitchenSedes.find((sede) => sede.id === improvisedSedeCocinaId);

    if (!improvisedDescription.trim() || isNaN(price) || price <= 0 || !quantity || quantity < 1 || !selectedSede) {
      return;
    }

    setImprovisedItems((prev) => [
      ...prev,
      {
        id: `improvised-${Date.now()}`,
        descripcion: improvisedDescription.trim(),
        precio: price,
        tipo: itemTypeLocked ? pedidoTipo : improvisedOrderType,
        cantidad: quantity,
        sedeCocinaId: selectedSede.id,
        sedeCocinaNombre: selectedSede.nombre,
        notas: improvisedDescription.trim(),
      },
    ]);

    // Limpiar y cerrar modal
    setImprovisedDescription("");
    setImprovisedPrice("");
    setImprovisedQuantity("1");
    setImprovisedSedeCocinaId("");
    setShowImprovisedModal(false);
  };

  const handleRemoveImprovisedItem = (itemId: string) => {
    setImprovisedItems((prev) => prev.filter((item) => item.id !== itemId));
  };

  const handleOpenEditNotes = (itemId: string) => {
    const item = draftItems[itemId];
    if (item) {
      setEditingItemId(itemId);
      setEditingItemNotes(item.notes || "");
    }
  };

  const handleSaveItemNotes = () => {
    if (editingItemId) {
      setDraftItems((prev) => ({
        ...prev,
        [editingItemId]: {
          ...prev[editingItemId],
          notes: editingItemNotes,
        },
      }));
      setEditingItemId(null);
      setEditingItemNotes("");
    }
  };

  const handleSubmit = async () => {
    if (sending) return;
    const items = Object.values(draftItems)
      .filter((entry) => entry.quantity > 0)
      .map<CreatePedidoItemRequest>((entry) => {
        const effectiveType = getEffectiveItemType(entry);
        const extrasForItem = draftItemExtras[entry.item.id] || {};
        const extrasPayload: PedidoItemExtraRequest[] = allowsExtras(effectiveType)
          ? Object.entries(extrasForItem)
              .map(([productoId, cantidad]) => ({
                productoId,
                cantidad: Math.max(1, Math.floor(cantidad || 1)),
              }))
              .filter((extra) => extra.cantidad > 0)
          : [];

        return {
          productoId: entry.item.productoId,
          tipo: effectiveType,
          cantidad: entry.quantity,
          notas: entry.notes || null,
          extras: extrasPayload.length > 0 ? extrasPayload : undefined,
        };
      });

    const itemsImprovisados = improvisedItems.map<CreatePedidoItemImprovisadoRequest>((item) => ({
      descripcion: item.descripcion,
      precio: item.precio,
      tipo: itemTypeLocked ? pedidoTipo : item.tipo,
      cantidad: item.cantidad,
      sedeCocinaId: item.sedeCocinaId,
      notas: item.notas || null,
    }));

    if (items.length === 0 && itemsImprovisados.length === 0) return;

    setSending(true);
    await onSubmit({ items, itemsImprovisados, notas: orderNotes });
    setSending(false);
  };

  if (!open) return null;

  // Componentes condicionales para performance
  const ModalWrapper = isPerformanceMode ? "div" : motion.div;
  const CartOverlay = isPerformanceMode ? "div" : motion.div;
  const CartPanel = isPerformanceMode ? "div" : motion.div;
  const ProductCard = isPerformanceMode ? "div" : motion.div;
  const CartItem = isPerformanceMode ? "div" : motion.div;

  return (
    <>
      <AnimatePresence>
        {open && (
          <ModalWrapper
            key="catalog-modal"
            {...(!isPerformanceMode && {
              initial: { opacity: 0 },
              animate: { opacity: 1 },
              exit: { opacity: 0 }
            })}
            className="fixed inset-0 z-50 bg-white dark:bg-[#1a1512]"
          >
            {/* Header */}
            <header className="sticky top-0 z-40 bg-white/80 dark:bg-[#1a1512]/80 backdrop-blur-xl border-b border-zinc-200/80 dark:border-white/10 shadow-sm dark:shadow-black/20">
              <div className="flex items-center justify-between px-4 py-3 lg:px-6 lg:py-4">
                <div className="flex items-center gap-3">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => onOpenChange(false)}
                    className="text-zinc-600 dark:text-white/80 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-white/10 -ml-2"
                  >
                    <ArrowLeft className="h-5 w-5" />
                  </Button>
                  <div>
                    <h1 className="text-lg lg:text-xl font-bold text-zinc-900 dark:text-white">
                      {tableLabel || "Mesa"}
                    </h1>
                    <p className="text-xs text-zinc-500 dark:text-white/50">
                      {modoPedido === "ADENDA"
                        ? "Agregando platos al pedido actual"
                        : tableCapacity
                          ? `${tableCapacity} Personas`
                          : pedidoTipo === "LLEVAR"
                            ? "Pedido para llevar"
                            : pedidoTipo === "DELIVERY"
                              ? "Pedido delivery"
                              : "Selecciona productos"}
                    </p>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-zinc-500 dark:text-white/60 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-white/10"
                  onClick={() => setShowCart(!showCart)}
                >
                  <div className="relative">
                    <UtensilsCrossed className="h-5 w-5" />
                    {itemCount > 0 && (
                      <Badge className="absolute -top-2 -right-2 h-5 w-5 p-0 flex items-center justify-center bg-orange-500 text-[10px] font-bold">
                        {itemCount}
                      </Badge>
                    )}
                  </div>
                </Button>
              </div>

              {/* Buscador */}
              <div className="px-4 pb-3 lg:px-6">
                <div className="relative group">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400 group-focus-within:text-orange-500 transition-colors" />
                  <input
                    type="text"
                    placeholder="Buscar platos o categorías..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-10 py-3 bg-white/60 dark:bg-white/5 backdrop-blur-sm border border-zinc-200/80 dark:border-white/10 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500/40 focus:bg-white dark:focus:bg-white/10 transition-all dark:text-white placeholder:text-zinc-400 dark:placeholder:text-white/40 shadow-sm"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery("")}
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-0.5 rounded-full hover:bg-zinc-200 dark:hover:bg-white/10 text-zinc-400 hover:text-zinc-600 dark:hover:text-white transition-all"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>

              <div className="px-4 pb-3 lg:px-6">
                <button
                  onClick={handleOpenImprovisedModal}
                  className="w-full min-h-12 rounded-2xl bg-gradient-to-r from-sky-600 via-sky-500 to-cyan-500 text-white font-extrabold text-sm tracking-[0.01em] shadow-lg shadow-sky-500/35 ring-1 ring-sky-300/30 hover:from-sky-700 hover:via-sky-600 hover:to-cyan-600 transition-all duration-200 active:scale-[0.99] flex items-center justify-center gap-2"
                >
                  <Plus className="h-5 w-5" />
                  + Plato Improvisado
                </button>
                <p className="mt-1.5 text-[11px] text-zinc-500 dark:text-zinc-400 text-center">
                  Item personalizado con sede de cocina obligatoria
                </p>
              </div>

              {/* Categorías Tabs - Scrollable horizontal */}
              <div className="border-t border-zinc-200 dark:border-white/5">
                <div className="relative border-b border-zinc-200 dark:border-white/5">
                  <div className="pointer-events-none absolute inset-y-0 left-0 w-6 bg-gradient-to-r from-white dark:from-[#1a1512] to-transparent z-10" />
                  <div className="pointer-events-none absolute inset-y-0 right-0 w-6 bg-gradient-to-l from-white dark:from-[#1a1512] to-transparent z-10" />
                  <div className="overflow-x-auto touch-pan-x snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    <div className="flex min-w-max gap-2 px-4 py-2.5 lg:px-6">
                      {/* Pestaña única de Menú Unificado */}
                      <button
                        className={cn(
                          "snap-start shrink-0 min-h-11 px-4 rounded-full text-sm font-semibold border touch-manipulation select-none transition-all duration-200",
                          "bg-gradient-to-r from-orange-500 to-amber-500 text-white border-orange-500 shadow"
                        )}
                        title="Menú unificado de Pollería y Restaurante"
                      >
                        🍗🍽️ Menú Unificado
                      </button>
                    </div>
                  </div>
                </div>

                <div className="relative">
                  <div className="pointer-events-none absolute inset-y-0 left-0 w-6 bg-gradient-to-r from-white dark:from-[#1a1512] to-transparent z-10" />
                  <div className="pointer-events-none absolute inset-y-0 right-0 w-6 bg-gradient-to-l from-white dark:from-[#1a1512] to-transparent z-10" />
                  <div className="overflow-x-auto touch-pan-x snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    <div className="flex min-w-max gap-2 px-4 py-3 lg:px-6">
                    {/* Botón Todos - muestra todas las categorías de la sede seleccionada */}
                    <button
                      onClick={() => {
                        setActiveCategory("TODOS");
                        setSearchQuery("");
                      }}
                      className={cn(
                        "snap-start shrink-0 min-h-11 px-4 rounded-full text-sm font-semibold touch-manipulation select-none transition-all duration-200 flex items-center gap-1.5",
                        activeCategory === "TODOS" && !searchQuery
                          ? "bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-lg ring-2 ring-offset-2 ring-offset-white dark:ring-offset-[#1a1512] ring-orange-500/50"
                          : "bg-gradient-to-r from-orange-50 to-amber-50 text-orange-700 border border-orange-200 hover:bg-orange-100 dark:from-orange-900/20 dark:to-amber-900/20 dark:text-orange-400 dark:border-orange-800"
                      )}
                    >
                      <span className="text-base">⊕</span> Todos
                    </button>
                    
                    {categories.map(([category]) => {
                      const colors = CATEGORY_COLORS[category] || CATEGORY_COLORS["Guarniciones"];
                      const isActive = activeCategory === category && !searchQuery;
                      return (
                        <button
                          key={category}
                          onClick={() => {
                            setActiveCategory(category);
                            setSearchQuery(""); // Limpiar búsqueda al elegir categoría
                          }}
                          className={cn(
                            "snap-start shrink-0 min-h-11 px-4 rounded-full text-sm font-semibold touch-manipulation select-none transition-all duration-200",
                            isActive
                              ? cn(colors.active, "text-white shadow-lg ring-2 ring-offset-2 ring-offset-white dark:ring-offset-[#1a1512]", category === "Pollos" ? "ring-orange-500/50" : "ring-zinc-500/30")
                              : cn(colors.bg, colors.text, "hover:bg-zinc-200 dark:hover:bg-white/10 border border-transparent hover:border-zinc-300 dark:hover:border-white/20")
                          )}
                        >
                          {category}
                        </button>
                      );
                    })}

                  </div>
                  </div>
                </div>
              </div>
            </header>

            {/* Main Content - Grid de productos */}
            <main className="flex-1 overflow-hidden pb-40 md:pb-44 lg:pb-36">
              <ScrollArea className="h-[calc(100vh-210px)] md:h-[calc(100vh-230px)] lg:h-[calc(100vh-200px)]">
                <div className="p-4 lg:p-6">
                  {loading ? (
                    <div className="flex items-center justify-center h-64 text-zinc-400 dark:text-white/50">
                      <ChefHat className="h-8 w-8 animate-pulse" />
                      <span className="ml-2">Cargando menú...</span>
                    </div>
                  ) : activeItems.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-64 text-zinc-400 dark:text-white/50">
                      <ChefHat className="h-12 w-12 mb-2 opacity-50" />
                      <p className="text-center px-4">
                        {searchQuery
                          ? `No se encontraron platos que coincidan con "${searchQuery}"`
                          : sedesActivas.length === 0
                            ? "No hay menús activos del día en ninguna sede"
                            : "No hay productos en esta categoría"}
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 lg:gap-4 pb-40">
                      {activeItems.map((item) => {
                        const draftItem = draftItems[item.id];
                        const quantity = draftItem?.quantity || 0;

                        return (
                          <ProductCard
                            key={item.id}
                            {...(!isPerformanceMode && {
                              layout: true,
                              initial: { opacity: 0, y: 20 },
                              animate: { opacity: 1, y: 0 },
                              whileTap: { scale: 0.98 }
                            })}
                            onClick={() => handleAddItem(item)}
                            className="group relative bg-white/70 dark:bg-white/5 backdrop-blur-sm rounded-2xl overflow-hidden border border-zinc-200/60 dark:border-white/10 hover:border-orange-400/50 dark:hover:border-orange-500/40 transition-all duration-300 shadow-sm hover:shadow-xl hover:shadow-orange-500/10 cursor-pointer hover:-translate-y-1"
                          >
                            {/* Imagen del producto */}
                            <div className={cn("relative aspect-square overflow-hidden", item.image ? "" : "bg-gray-100")}>
                              {item.image ? (
                                <SafeImage
                                  src={item.image}
                                  alt={item.name}
                                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                  loading="lazy"
                                />
                              ) : null}
                              {/* Botón + flotante */}
                              {quantity === 0 ? (
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleAddItem(item);
                                  }}
                                  className="absolute bottom-2 right-2 w-8 h-8 lg:w-10 lg:h-10 rounded-full bg-orange-500 hover:bg-orange-600 text-white flex items-center justify-center shadow-lg transition-all hover:scale-110 active:scale-95"
                                >
                                  <Plus className="h-4 w-4 lg:h-5 lg:w-5" />
                                </button>
                              ) : (
                                <div
                                  onClick={(e) => e.stopPropagation()}
                                  className="absolute bottom-2 right-2 flex items-center gap-1 bg-white dark:bg-[#1a1512] rounded-full p-1 shadow-lg"
                                >
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleRemoveItem(item.id);
                                    }}
                                    className="w-7 h-7 lg:w-8 lg:h-8 rounded-full bg-zinc-300 dark:bg-zinc-700 hover:bg-zinc-400 dark:hover:bg-zinc-600 text-zinc-700 dark:text-white flex items-center justify-center transition-colors"
                                  >
                                    <Minus className="h-3 w-3 lg:h-4 lg:w-4" />
                                  </button>
                                  <span className="w-6 text-center text-sm font-bold text-zinc-900 dark:text-white">
                                    {quantity}
                                  </span>
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleAddItem(item);
                                    }}
                                    className="w-7 h-7 lg:w-8 lg:h-8 rounded-full bg-orange-500 hover:bg-orange-600 text-white flex items-center justify-center transition-colors"
                                  >
                                    <Plus className="h-3 w-3 lg:h-4 lg:w-4" />
                                  </button>
                                </div>
                              )}
                              {/* Badge de cantidad si hay items */}
                              {quantity > 0 && (
                                <Badge className="absolute top-2 left-2 bg-orange-500 text-white border-0">
                                  {quantity} en pedido
                                </Badge>
                              )}
                              {/* Badge de sede (Pollería o Restaurante) */}
                              <Badge 
                                className={cn(
                                  "absolute top-2 right-10 text-white border-0 text-xs font-semibold",
                                  item.sedeTipo === "POLLERIA" 
                                    ? "bg-green-600" 
                                    : item.sedeTipo === "RESTAURANTE"
                                      ? "bg-blue-600"
                                      : "bg-zinc-500"
                                )}
                              >
                                {item.sedeTipo === "POLLERIA" ? "🍗" : item.sedeTipo === "RESTAURANTE" ? "🍽️" : "🏪"} {item.sedeCocinaNombre}
                              </Badge>
                            </div>

                            {/* Info del producto */}
                            <div className="p-3 lg:p-4 bg-gradient-to-t from-white/80 via-white/60 to-transparent dark:from-[#1a1512]/90 dark:via-[#1a1512]/50 dark:to-transparent">
                              <h3 className="text-sm lg:text-base font-bold text-zinc-800 dark:text-white line-clamp-2 mb-1.5 group-hover:text-orange-600 dark:group-hover:text-orange-400 transition-colors">
                                {item.name}
                              </h3>
                              <p className="text-orange-500 dark:text-orange-400 font-bold text-sm lg:text-base">
                                S/ {item.price.toFixed(2)}
                              </p>
                            </div>
                          </ProductCard>
                        );
                      })}
                    </div>
                  )}
                </div>
              </ScrollArea>
            </main>

            {/* Barra de accion persistente (tablet-first) */}
            {itemCount > 0 && !showCart && (
              <div className="fixed inset-x-0 bottom-0 z-40 border-t border-zinc-200/80 dark:border-white/10 bg-white/92 dark:bg-[#1a1512]/92 backdrop-blur-xl shadow-2xl shadow-zinc-900/10">
                <div className="mx-auto w-full max-w-6xl px-4 pb-[calc(env(safe-area-inset-bottom)+12px)] pt-3 lg:px-6">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400">{itemCount} {itemCount === 1 ? "item" : "items"} en pedido</p>
                      <p className="text-lg font-bold text-orange-500">S/ {total.toFixed(2)}</p>
                    </div>
                    <Button
                      onClick={() => setShowCart(true)}
                      className="h-12 px-8 rounded-xl bg-gradient-to-r from-orange-500 via-orange-500 to-orange-600 hover:from-orange-600 hover:via-orange-600 hover:to-orange-700"
                    >
                      Ver resumen
                    </Button>
                  </div>
                </div>
              </div>
            )}

            {/* Panel lateral del carrito (desktop) / Bottom sheet (mobile) */}
            <AnimatePresence>
              {showCart && itemCount > 0 && (
                <>
                  {/* Overlay */}
                  <CartOverlay
                    {...(!isPerformanceMode && {
                      initial: { opacity: 0 },
                      animate: { opacity: 1 },
                      exit: { opacity: 0 }
                    })}
                    onClick={() => setShowCart(false)}
                    className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50"
                  />

                  {/* Panel */}
                  <CartPanel
                    {...(!isPerformanceMode && {
                      initial: { opacity: 0, y: 48 },
                      animate: { opacity: 1, y: 0 },
                      exit: { opacity: 0, y: 48 },
                      transition: { type: "spring", damping: 24, stiffness: 220 }
                    })}
                    className="fixed inset-x-0 bottom-0 top-auto h-[88vh] md:h-[82vh] lg:inset-y-0 lg:right-0 lg:left-auto lg:h-auto lg:w-full lg:max-w-md rounded-t-3xl lg:rounded-none bg-gradient-to-br from-white/95 via-white/90 to-orange-50/80 dark:from-[#1a1512]/95 dark:via-[#1a1512]/90 dark:to-[#1a1512] backdrop-blur-xl border border-zinc-200/80 dark:border-white/10 lg:border-l lg:border-y-0 lg:border-r-0 z-50 shadow-2xl"
                  >
                    <div className="flex flex-col h-full min-h-0">
                      <div className="mx-auto mt-2 h-1.5 w-12 rounded-full bg-zinc-300 dark:bg-white/20 lg:hidden" />
                      {/* Header con título */}
                      <div className="p-5 border-b border-zinc-200/60 dark:border-white/10 bg-white/50 dark:bg-black/20 backdrop-blur-sm">
                        <div className="flex items-center justify-between mb-3">
                          <h2 className="text-lg font-bold text-zinc-900 dark:text-white">
                            Resumen - {tableLabel || "Mesa"}
                          </h2>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setShowCart(false)}
                            className="text-zinc-500 dark:text-white/60 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-white/10"
                          >
                            <ArrowLeft className="h-5 w-5" />
                          </Button>
                        </div>

                        {/* Pestañas Mesa / Para Llevar / Delivery */}


                        {itemTypeLocked && (
                          <div className="text-xs font-medium rounded-lg bg-zinc-100/80 dark:bg-white/5 border border-zinc-200/50 dark:border-white/10 px-3 py-2 text-zinc-700 dark:text-zinc-300">
                            Tipo de item fijado a: {pedidoTipo}
                          </div>
                        )}
                      </div>

                      <div className="flex-1 min-h-0 overflow-y-auto px-4 pb-4">
                        {modoPedido === "ADENDA" && (
                          <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                            En adenda, los extras sugeridos aplican solo a los items que agregas en este modal.
                          </div>
                        )}
                        <div className="space-y-3 pt-4">
                          {Object.values(draftItems).map((entry) => (
                            <CartItem
                              key={entry.item.id}
                              {...(!isPerformanceMode && {
                                layout: true,
                                initial: { opacity: 0, x: 20 },
                                animate: { opacity: 1, x: 0 },
                                exit: { opacity: 0, x: -20 }
                              })}
                              className="bg-white/60 dark:bg-white/5 backdrop-blur-sm rounded-xl p-4 border border-zinc-200/50 dark:border-white/10 hover:border-orange-400/40 dark:hover:border-orange-500/30 transition-all shadow-sm hover:shadow-md"
                            >
                              <div className="flex gap-3 mb-3">
                                <div className={cn("w-14 h-14 rounded-lg shrink-0", entry.item.image ? "" : "bg-gray-100")}>
                                  {entry.item.image ? (
                                    <SafeImage
                                      src={entry.item.image}
                                      alt={entry.item.name}
                                      className="w-full h-full rounded-lg object-cover"
                                    />
                                  ) : null}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <h4 className="text-sm font-semibold text-zinc-900 dark:text-white mb-1">
                                    {entry.item.name}
                                  </h4>
                                  <p className="text-zinc-600 dark:text-white/60 text-sm">
                                    S/ {entry.item.price.toFixed(2)}
                                  </p>
                                  {entry.notes && (
                                    <p className="text-xs text-orange-500 dark:text-orange-400 mt-1 flex items-center gap-1">
                                      <UtensilsCrossed className="h-3 w-3" />
                                      {entry.notes}
                                    </p>
                                  )}
                                </div>
                                <div className="flex items-center gap-2">
                                  <button
                                    onClick={() => handleRemoveItem(entry.item.id)}
                                    className="w-6 h-6 rounded bg-zinc-200 dark:bg-zinc-700 hover:bg-zinc-300 dark:hover:bg-zinc-600 text-zinc-700 dark:text-white flex items-center justify-center"
                                  >
                                    <Minus className="h-3 w-3" />
                                  </button>
                                  <span className="w-6 text-center text-sm font-bold text-zinc-900 dark:text-white">
                                    {entry.quantity}
                                  </span>
                                  <button
                                    onClick={() => handleAddItem(entry.item)}
                                    className="w-6 h-6 rounded bg-orange-500 hover:bg-orange-600 text-white flex items-center justify-center"
                                  >
                                    <Plus className="h-3 w-3" />
                                  </button>
                                </div>
                              </div>
                              <div className="flex items-center justify-between gap-2">
                                <button
                                  onClick={() => handleOpenEditNotes(entry.item.id)}
                                  className="text-left text-xs text-orange-500 dark:text-orange-400 hover:text-orange-600 dark:hover:text-orange-300 flex items-center gap-1"
                                >
                                  <UtensilsCrossed className="h-3 w-3" />
                                  Editar Notas
                                </button>

                                {/* Toggle MESA / LLEVAR - Solo si no está bloqueado el tipo */}
                                {!itemTypeLocked && (
                                  <button
                                    onClick={() => handleToggleItemOrderType(entry.item.id)}
                                    className={cn(
                                      "flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold transition-all",
                                      entry.orderType === "MESA"
                                        ? "bg-orange-100 text-orange-700 border border-orange-200 hover:bg-orange-200"
                                        : "bg-sky-100 text-sky-700 border border-sky-200 hover:bg-sky-200"
                                    )}
                                    title="Tap para cambiar entre Mesa y Para Llevar"
                                  >
                                    {entry.orderType === "MESA" ? (
                                      <>
                                        <UtensilsCrossed className="h-3 w-3" />
                                        <span>MESA</span>
                                      </>
                                    ) : (
                                      <>
                                        <ChefHat className="h-3 w-3" />
                                        <span>PARA LLEVAR</span>
                                      </>
                                    )}
                                  </button>
                                )}
                                {itemTypeLocked && (
                                  <span className="text-xs text-zinc-500 dark:text-zinc-400 px-2 py-1 bg-zinc-100 dark:bg-zinc-800 rounded-lg">
                                    {pedidoTipo}
                                  </span>
                                )}
                              </div>

                              {allowsExtras(getEffectiveItemType(entry)) && (
                                <div className="mt-3 rounded-lg border border-emerald-200/70 bg-emerald-50/70 p-3">
                                  <p className="text-xs font-semibold text-emerald-800 mb-2">Extras sugeridos</p>

                                  {loadingExtrasSugeribles ? (
                                    <p className="text-xs text-emerald-700/80">Cargando extras sugeridos...</p>
                                  ) : extrasSugeribles.length === 0 ? (
                                    <p className="text-xs text-emerald-700/80">No hay extras sugeribles activos.</p>
                                  ) : (
                                    <div className="space-y-2">
                                      {extrasSugeribles.map((extra) => {
                                        const selectedQuantity = draftItemExtras[entry.item.id]?.[extra.id];
                                        const checked = Boolean(selectedQuantity);

                                        return (
                                          <div key={`${entry.item.id}-${extra.id}`} className="rounded-md border border-emerald-200 bg-white/70 px-2 py-2">
                                            <div className="flex items-center justify-between gap-2">
                                              <label className="flex items-center gap-2 text-xs text-zinc-700">
                                                <input
                                                  type="checkbox"
                                                  checked={checked}
                                                  onChange={(e) => handleToggleExtra(entry.item.id, extra.id, e.target.checked)}
                                                  className="h-4 w-4 rounded border-emerald-300 text-emerald-600 focus:ring-emerald-500"
                                                />
                                                <span>{extra.nombre}</span>
                                              </label>
                                              <span className="text-xs font-semibold text-emerald-800">S/ {extra.precioVenta.toFixed(2)}</span>
                                            </div>

                                            {checked && (
                                              <div className="mt-2 flex items-center gap-1.5">
                                                <button
                                                  onClick={() => handleExtraQuantityChange(entry.item.id, extra.id, (selectedQuantity || 1) - 1)}
                                                  className="w-6 h-6 rounded bg-emerald-100 hover:bg-emerald-200 text-emerald-800 flex items-center justify-center"
                                                >
                                                  <Minus className="h-3 w-3" />
                                                </button>
                                                <input
                                                  type="number"
                                                  min={1}
                                                  value={selectedQuantity || 1}
                                                  onChange={(e) => handleExtraQuantityChange(entry.item.id, extra.id, Number(e.target.value))}
                                                  className="w-14 h-6 rounded border border-emerald-300 bg-white text-center text-xs"
                                                />
                                                <button
                                                  onClick={() => handleExtraQuantityChange(entry.item.id, extra.id, (selectedQuantity || 1) + 1)}
                                                  className="w-6 h-6 rounded bg-emerald-100 hover:bg-emerald-200 text-emerald-800 flex items-center justify-center"
                                                >
                                                  <Plus className="h-3 w-3" />
                                                </button>
                                              </div>
                                            )}
                                          </div>
                                        );
                                      })}
                                    </div>
                                  )}
                                </div>
                              )}
                            </CartItem>
                          ))}

                          {improvisedItems.map((item) => (
                            <motion.div
                              key={item.id}
                              {...(!isPerformanceMode && {
                                layout: true,
                                initial: { opacity: 0, x: 20 },
                                animate: { opacity: 1, x: 0 },
                                exit: { opacity: 0, x: -20 }
                              })}
                              className="bg-sky-50 rounded-xl p-4 border border-sky-200"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <h4 className="text-sm font-semibold text-sky-900">Plato improvisado</h4>
                                  <p className="text-xs text-sky-800 mt-1">{item.descripcion}</p>
                                  <p className="text-xs text-sky-600 mt-1">Cocina: {item.sedeCocinaNombre}</p>
                                  <p className="text-xs text-sky-700 mt-1">{item.cantidad} x S/ {item.precio.toFixed(2)}</p>
                                </div>
                                <button
                                  onClick={() => handleRemoveImprovisedItem(item.id)}
                                  className="text-sky-700 hover:text-sky-900"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>
                            </motion.div>
                          ))}

                          {/* Botón Agregar más productos */}
                          <button
                            onClick={() => setShowCart(false)}
                            className="w-full py-3 text-sm text-zinc-600 dark:text-white/60 hover:text-zinc-900 dark:hover:text-white flex items-center justify-center gap-2 border border-dashed border-zinc-300 dark:border-white/20 rounded-lg hover:border-zinc-400 dark:hover:border-white/40 transition-all"
                          >
                            <Plus className="h-4 w-4" />
                            Agregar más productos
                          </button>
                        </div>

                        {/* Notas del Pedido */}
                        <div className="mt-4 bg-zinc-100 dark:bg-zinc-800/30 rounded-lg p-3">
                          <label className="text-sm text-orange-500 dark:text-orange-400 font-medium flex items-center gap-2 mb-2">
                            <UtensilsCrossed className="h-4 w-4" />
                            Notas del Pedido
                          </label>
                          <textarea
                            value={orderNotes}
                            onChange={(e) => setOrderNotes(e.target.value)}
                            placeholder="Instrucciones generales para la cocina..."
                            className="w-full bg-transparent text-sm text-zinc-600 dark:text-white/60 placeholder:text-zinc-400 dark:placeholder:text-white/30 border-none outline-none resize-none"
                            rows={3}
                          />
                        </div>
                      </div>

                      <div className="sticky bottom-0 p-4 border-t border-zinc-200 dark:border-white/10 space-y-3 bg-white/95 dark:bg-[#1a1512]/95 backdrop-blur-xl pb-[calc(env(safe-area-inset-bottom)+16px)]">
                        <div className="flex items-center justify-between">
                          <span className="text-zinc-900 dark:text-white font-semibold">Total a Pagar</span>
                          <span className="text-2xl text-orange-500 font-bold">S/ {total.toFixed(2)}</span>
                        </div>
                        <Button
                          onClick={handleSubmit}
                          disabled={sending}
                          className="w-full h-14 bg-gradient-to-r from-orange-500 via-orange-500 to-orange-600 hover:from-orange-600 hover:via-orange-600 hover:to-orange-700 text-white font-bold text-base rounded-2xl shadow-xl shadow-orange-500/30 hover:shadow-orange-500/40 transition-all duration-300 hover:scale-[1.02]"
                        >
                          <ChefHat className="h-5 w-5 mr-2" />
                          {sending ? "Enviando..." : "Confirmar y Enviar a Cocina"}
                        </Button>
                      </div>
                    </div>
                  </CartPanel>
                </>
              )}
            </AnimatePresence>
          </ModalWrapper>
        )}
      </AnimatePresence>

      {/* Modal de Plato Improvisado */}
      <AnimatePresence>
        {showImprovisedModal && (
          <motion.div
            key="improvised-modal"
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setShowImprovisedModal(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md bg-white dark:bg-[#1a1512] rounded-2xl shadow-2xl border border-zinc-200 dark:border-white/10 overflow-hidden"
            >
              {/* Header */}
              <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-200 dark:border-white/10">
                <h2 className="text-xl font-bold text-zinc-900 dark:text-white">Plato Improvisado</h2>
                <button
                  onClick={() => setShowImprovisedModal(false)}
                  className="text-orange-500 dark:text-orange-400 hover:text-orange-600 dark:hover:text-orange-300 font-semibold text-sm"
                >
                  Cancelar
                </button>
              </div>

              {/* Tabs de Tipo de Pedido */}
              {!itemTypeLocked && (
                <div className="px-5 pt-4">
                  <div className="overflow-x-auto touch-pan-x snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    <div className="flex min-w-max gap-2 pb-1">
                      <button
                        onClick={() => setImprovisedOrderType("MESA")}
                        className={cn(
                          "snap-start shrink-0 min-w-[128px] min-h-11 flex items-center justify-center gap-2 px-4 rounded-xl font-medium text-sm touch-manipulation select-none transition-all",
                          improvisedOrderType === "MESA"
                            ? "bg-orange-500 text-white"
                            : "bg-zinc-100 dark:bg-zinc-800/50 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-zinc-800"
                        )}
                      >
                        <UtensilsCrossed className="h-4 w-4" />
                        Mesa
                      </button>
                      <button
                        onClick={() => setImprovisedOrderType("LLEVAR")}
                        className={cn(
                          "snap-start shrink-0 min-w-[128px] min-h-11 flex items-center justify-center gap-2 px-4 rounded-xl font-medium text-sm touch-manipulation select-none transition-all",
                          improvisedOrderType === "LLEVAR"
                            ? "bg-orange-500 text-white"
                            : "bg-zinc-100 dark:bg-zinc-800/50 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-zinc-800"
                        )}
                      >
                        <ChefHat className="h-4 w-4" />
                        Para Llevar
                      </button>
                      <button
                        onClick={() => setImprovisedOrderType("DELIVERY")}
                        className={cn(
                          "snap-start shrink-0 min-w-[128px] min-h-11 flex items-center justify-center gap-2 px-4 rounded-xl font-medium text-sm touch-manipulation select-none transition-all",
                          improvisedOrderType === "DELIVERY"
                            ? "bg-orange-500 text-white"
                            : "bg-zinc-100 dark:bg-zinc-800/50 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-zinc-800"
                        )}
                      >
                        🛵
                        Delivery
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {itemTypeLocked && (
                <div className="px-5 pt-4">
                  <div className="text-xs font-medium rounded-lg bg-zinc-100/80 dark:bg-white/5 border border-zinc-200/50 dark:border-white/10 px-3 py-2 text-zinc-700 dark:text-zinc-300">
                    Tipo de item fijado a: {pedidoTipo}
                  </div>
                </div>
              )}

              <div className="p-5 space-y-4">
                <div className={cn(
                  "rounded-xl border px-4 py-3",
                  selectedImprovisedKitchenSede
                    ? "bg-emerald-50 border-emerald-200 dark:bg-emerald-500/10 dark:border-emerald-500/30"
                    : "bg-red-50 border-red-200 dark:bg-red-500/10 dark:border-red-500/30"
                )}>
                  <div className="flex items-center gap-2">
                    <MapPin className={cn("h-4 w-4", selectedImprovisedKitchenSede ? "text-emerald-700 dark:text-emerald-300" : "text-red-700 dark:text-red-300")} />
                    <p className={cn("text-xs font-semibold uppercase tracking-[0.08em]", selectedImprovisedKitchenSede ? "text-emerald-700 dark:text-emerald-300" : "text-red-700 dark:text-red-300")}>
                      Destino de Cocina
                    </p>
                  </div>
                  <p className={cn("mt-1.5 text-sm font-semibold", selectedImprovisedKitchenSede ? "text-emerald-900 dark:text-emerald-100" : "text-red-900 dark:text-red-100")}>
                    {selectedImprovisedKitchenSede
                      ? `${selectedImprovisedKitchenSede.nombre} (${selectedImprovisedKitchenSede.tipo})`
                      : "Selecciona una sede antes de agregar el plato improvisado"}
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-white/70 mb-2">
                    Enviar a cocina de
                  </label>

                  {improvisedKitchenSedes.length === 0 ? (
                    <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-3 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-200">
                      No hay sedes activas de tipo POLLERIA o RESTAURANTE disponibles.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-2">
                      {improvisedKitchenSedes.map((sede) => {
                        const isSelected = improvisedSedeCocinaId === sede.id;
                        return (
                          <button
                            key={sede.id}
                            type="button"
                            onClick={() => setImprovisedSedeCocinaId(sede.id)}
                            className={cn(
                              "w-full rounded-xl border px-3 py-3 text-left transition-all",
                              isSelected
                                ? "border-emerald-500 bg-emerald-50 ring-2 ring-emerald-500/25 dark:border-emerald-400 dark:bg-emerald-500/15"
                                : "border-zinc-200 bg-zinc-50 hover:border-zinc-300 dark:border-white/10 dark:bg-zinc-800/40 dark:hover:border-white/20"
                            )}
                          >
                            <p className={cn("text-sm font-semibold", isSelected ? "text-emerald-900 dark:text-emerald-100" : "text-zinc-900 dark:text-white")}>
                              {sede.tipo === "POLLERIA" ? "🍗" : "🍽️"} {sede.nombre}
                            </p>
                            <p className={cn("text-xs mt-1", isSelected ? "text-emerald-700 dark:text-emerald-200" : "text-zinc-500 dark:text-zinc-400")}>
                              Tipo: {sede.tipo}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Título de sección */}
                <h3 className="text-lg font-semibold text-zinc-900 dark:text-white">Detalles del pedido</h3>

                {/* Descripción del Plato */}
                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-white/70 mb-2">
                    Descripción del Plato
                  </label>
                  <textarea
                    value={improvisedDescription}
                    onChange={(e) => setImprovisedDescription(e.target.value)}
                    placeholder="Ej: 1/4 Pollo con papas extra doradas y ensalada fresca sin vinagreta. Agregar cremas aparte."
                    className="w-full h-32 px-4 py-3 bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200 dark:border-white/10 rounded-lg text-zinc-900 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-orange-500/50 resize-none"
                  />
                </div>

                {/* Precio */}
                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-white/70 mb-2">
                    Precio (S/)
                  </label>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500 dark:text-white/50 font-medium">
                      S/
                    </span>
                    <input
                      type="number"
                      value={improvisedPrice}
                      onChange={(e) => setImprovisedPrice(e.target.value)}
                      placeholder="0.00"
                      step="0.01"
                      min="0"
                      className="w-full pl-12 pr-12 py-3 bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200 dark:border-white/10 rounded-lg text-zinc-900 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-orange-500/50"
                    />
                    <span className="absolute right-4 top-1/2 -translate-y-1/2 text-zinc-400 dark:text-white/30 text-lg">
                      $
                    </span>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-white/70 mb-2">
                    Cantidad
                  </label>
                  <input
                    type="number"
                    value={improvisedQuantity}
                    onChange={(e) => setImprovisedQuantity(e.target.value)}
                    min="1"
                    className="w-full px-4 py-3 bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200 dark:border-white/10 rounded-lg text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-orange-500/50"
                  />
                </div>

                {/* Advertencia */}
                <div className="flex items-start gap-3 p-3 bg-orange-50 dark:bg-orange-500/10 border border-orange-200 dark:border-orange-500/20 rounded-lg">
                  <div className="w-5 h-5 rounded-full bg-orange-500 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <span className="text-white text-xs font-bold">i</span>
                  </div>
                  <p className="text-xs text-orange-800 dark:text-orange-200/90 leading-relaxed">
                    Este plato se registrará como un ítem personalizado en la comanda.
                    Asegúrate de verificar el precio con caja.
                  </p>
                </div>

                {!improvisedSedeCocinaId && (
                  <div className="flex items-start gap-3 p-3 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 rounded-lg">
                    <div className="w-5 h-5 rounded-full bg-red-600 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <span className="text-white text-xs font-bold">!</span>
                    </div>
                    <p className="text-xs text-red-800 dark:text-red-200/90 leading-relaxed">
                      Debes seleccionar una sede de cocina para poder agregar este plato improvisado.
                    </p>
                  </div>
                )}
              </div>

              {/* Footer con botón */}
              <div className="px-5 pb-5">
                <button
                  onClick={handleAddImprovisedDish}
                  disabled={!canAddImprovisedDish}
                  className="w-full h-12 bg-orange-500 hover:bg-orange-600 disabled:bg-zinc-300 dark:disabled:bg-zinc-700 disabled:text-zinc-500 text-white font-semibold rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg disabled:shadow-none"
                >
                  <Plus className="h-5 w-5" />
                  {selectedImprovisedKitchenSede
                    ? `Agregar al Pedido (${selectedImprovisedKitchenSede.nombre})`
                    : "Selecciona sede de cocina"}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal de Editar Notas de Item */}
      <AnimatePresence>
        {editingItemId && (
          <motion.div
            key="edit-notes-modal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setEditingItemId(null)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md bg-white dark:bg-[#1a1512] rounded-2xl shadow-2xl border border-zinc-200 dark:border-white/10 overflow-hidden"
            >
              {/* Header */}
              <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-200 dark:border-white/10">
                <h2 className="text-xl font-bold text-zinc-900 dark:text-white">Editar Notas</h2>
                <button
                  onClick={() => setEditingItemId(null)}
                  className="text-orange-500 dark:text-orange-400 hover:text-orange-600 dark:hover:text-orange-300 font-semibold text-sm"
                >
                  Cancelar
                </button>
              </div>

              <div className="p-5 space-y-4">
                {/* Nombre del producto */}
                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-white/70 mb-2">
                    Producto
                  </label>
                  <div className="text-zinc-900 dark:text-white font-semibold">
                    {draftItems[editingItemId]?.item.name}
                  </div>
                </div>

                {/* Notas */}
                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-white/70 mb-2">
                    Notas Especiales
                  </label>
                  <textarea
                    value={editingItemNotes}
                    onChange={(e) => setEditingItemNotes(e.target.value)}
                    placeholder="Ej: Sin cebolla, extra salsa, término medio, etc."
                    className="w-full h-32 px-4 py-3 bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200 dark:border-white/10 rounded-lg text-zinc-900 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-orange-500/50 resize-none"
                    autoFocus
                  />
                </div>

                {/* Info */}
                <div className="flex items-start gap-3 p-3 bg-orange-50 dark:bg-orange-500/10 border border-orange-200 dark:border-orange-500/20 rounded-lg">
                  <div className="w-5 h-5 rounded-full bg-orange-500 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <span className="text-white text-xs font-bold">i</span>
                  </div>
                  <p className="text-xs text-orange-800 dark:text-orange-200/90 leading-relaxed">
                    Estas notas se enviarán a cocina junto con el pedido.
                  </p>
                </div>
              </div>

              {/* Footer */}
              <div className="px-5 pb-5">
                <button
                  onClick={handleSaveItemNotes}
                  className="w-full h-12 bg-orange-500 hover:bg-orange-600 text-white font-semibold rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg"
                >
                  <UtensilsCrossed className="h-5 w-5" />
                  Guardar Notas
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
