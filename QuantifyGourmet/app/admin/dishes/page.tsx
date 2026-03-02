"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Search, AlertCircle, RefreshCw, Package, Building2, MapPin, Filter, Eye, EyeOff, Layers, History, Calendar, User, ChevronDown, CheckCircle2 } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Sidebar } from "@/components/sidebar";
import { Header } from "@/components/header";
import { useProductos, Producto } from "@/hooks/useProductos";
import { ProductoCard, FiltrosCategorias, ProductoModal, Paginacion, CambiarPrecioModal } from "@/components/productos";
import { SafeImage } from "@/components/ui/safe-image";
import { usePOSStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { API_URL } from "@/lib/config";
import { usePerformance } from "@/app/contexts/PerformanceContext";

type FiltroEstado = "todos" | "activos" | "inactivos";
type AdminDishesTab = "catalogo" | "historial-precios";

const CATEGORIA_VISUAL: Record<string, { label: string; bg: string; chip: string; emoji: string }> = {
  POLLOS: { label: "Pollos", bg: "bg-amber-50", chip: "bg-amber-100 text-amber-700", emoji: "🍗" },
  PARRILLAS: { label: "Parrillas", bg: "bg-red-50", chip: "bg-red-100 text-red-700", emoji: "🥩" },
  CHAUFAS: { label: "Chaufas", bg: "bg-orange-50", chip: "bg-orange-100 text-orange-700", emoji: "🍛" },
  SEGUNDOS: { label: "Segundos", bg: "bg-blue-50", chip: "bg-blue-100 text-blue-700", emoji: "🍽️" },
  SOPAS: { label: "Sopas", bg: "bg-yellow-50", chip: "bg-yellow-100 text-yellow-700", emoji: "🍲" },
  LICORES: { label: "Licores", bg: "bg-purple-50", chip: "bg-purple-100 text-purple-700", emoji: "🍷" },
  GASEOSAS: { label: "Gaseosas", bg: "bg-cyan-50", chip: "bg-cyan-100 text-cyan-700", emoji: "🥤" },
  REFRESCOS: { label: "Refrescos", bg: "bg-teal-50", chip: "bg-teal-100 text-teal-700", emoji: "🧋" },
  COMBOS: { label: "Combos", bg: "bg-pink-50", chip: "bg-pink-100 text-pink-700", emoji: "🍱" },
  MATES: { label: "Mates", bg: "bg-indigo-50", chip: "bg-indigo-100 text-indigo-700", emoji: "🧉" },
  EXTRAS: { label: "Extras", bg: "bg-emerald-50", chip: "bg-emerald-100 text-emerald-700", emoji: "➕" },
};

export default function AdminDishesPage() {
  const { currentUser } = usePOSStore();
  const [sedes, setSedes] = useState<{ id: string; nombre: string }[]>([]);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<AdminDishesTab>("catalogo");
  
  // Filtros
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState("");
  const [categoriaActiva, setCategoriaActiva] = useState("all");
  const [sedeActiva, setSedeActiva] = useState<string>("all");
  const [filtroEstado, setFiltroEstado] = useState<FiltroEstado>("activos");
  const [selectedProductoHistorialId, setSelectedProductoHistorialId] = useState<string>("");
  const [historialSearchTerm, setHistorialSearchTerm] = useState("");
  const [soloVigente, setSoloVigente] = useState(false);
  const [isProductoPickerOpen, setIsProductoPickerOpen] = useState(false);
  const [productoPickerSearchTerm, setProductoPickerSearchTerm] = useState("");
  const [pickerCategoria, setPickerCategoria] = useState<string>("all");
  
  // Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [productoEditando, setProductoEditando] = useState<Producto | null>(null);
  
  // Modal Cambiar Precio
  const [isPrecioModalOpen, setIsPrecioModalOpen] = useState(false);
  const [productoCambiandoPrecio, setProductoCambiandoPrecio] = useState<Producto | null>(null);
  
  // Field errors para validaciones del backend
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [isProductoSubmitting, setIsProductoSubmitting] = useState(false);

  const {
    productos,
    historicoPrecios,
    historicoLoading,
    historicoError,
    loading,
    resumenLoading,
    error,
    pagination,
    resumenProductos,
    fetchProductos,
    fetchResumenProductos,
    createProducto,
    updateProducto,
    deleteProducto,
    updatePrecio,
    reactivarProducto,
    fetchHistoricoPrecios,
  } = useProductos();

  // Performance mode
  const { isPerformanceMode } = usePerformance();

  // Wrapper components condicionales
  const ContentWrapper = isPerformanceMode ? "div" : motion.div;
  const AnimatePresenceWrapper = isPerformanceMode ? "div" : AnimatePresence;

  // Fetch sedes
  useEffect(() => {
    const fetchSedes = async () => {
      if (!currentUser?.token) return;
      try {
        const response = await fetch(`${API_URL}/sedes`, {
          headers: { Authorization: `Bearer ${currentUser.token}` },
        });
        if (response.ok) {
          const data: unknown = await response.json();
          const sedesActivas = Array.isArray(data)
            ? (data as SedeApiResponse[]).filter((sede) => sede.activo)
            : [];
          setSedes(sedesActivas.map((sede) => ({ id: sede.id, nombre: sede.nombre })));
        }
      } catch (err) {
        console.error("Error fetching sedes:", err);
      }
    };
    fetchSedes();
  }, [currentUser?.token]);

  // Fetch productos when filters change
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm.trim());
    }, 320);

    return () => clearTimeout(handler);
  }, [searchTerm]);

  useEffect(() => {
    if (currentUser?.token) {
      const activoParam = filtroEstado === "todos" ? null : filtroEstado === "activos";
      // Reset a página 0 cuando cambian los filtros
      fetchProductos({
        nombre: debouncedSearchTerm || undefined,
        categoria: categoriaActiva === "all" ? undefined : categoriaActiva,
        sedeCocinaId: sedeActiva === "all" ? undefined : sedeActiva,
        activo: activoParam,
        page: 0,
      });

      fetchResumenProductos({
        nombre: debouncedSearchTerm || undefined,
        sedeCocinaId: sedeActiva === "all" ? undefined : sedeActiva,
        activo: activoParam,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearchTerm, categoriaActiva, sedeActiva, filtroEstado, currentUser?.token]);

  useEffect(() => {
    if (productos.length === 0) return;

    const selectedStillExists = productos.some((producto) => producto.id === selectedProductoHistorialId);
    if (!selectedProductoHistorialId || !selectedStillExists) {
      setSelectedProductoHistorialId(productos[0].id);
    }
  }, [productos, selectedProductoHistorialId]);

  useEffect(() => {
    if (activeTab !== "historial-precios" || !selectedProductoHistorialId) return;
    fetchHistoricoPrecios(selectedProductoHistorialId);
  }, [activeTab, selectedProductoHistorialId, fetchHistoricoPrecios]);

  // Conteos por categoría (catálogo completo, respetando filtros globales)
  const conteos = useMemo(() => {
    const counts: Record<string, number> = { all: resumenProductos.total };
    resumenProductos.categorias.forEach((item) => {
      counts[item.categoria] = item.total;
    });
    return counts;
  }, [resumenProductos]);

  const detalleConteos = useMemo(() => {
    const details: Record<string, { total: number; activos: number; inactivos: number }> = {
      all: {
        total: resumenProductos.total,
        activos: resumenProductos.activos,
        inactivos: resumenProductos.inactivos,
      },
    };

    resumenProductos.categorias.forEach((item) => {
      details[item.categoria] = {
        total: item.total,
        activos: item.activos,
        inactivos: item.inactivos,
      };
    });

    return details;
  }, [resumenProductos]);

  // Conteos por estado
  const conteosEstado = useMemo(() => {
    return {
      activos: resumenProductos.activos,
      inactivos: resumenProductos.inactivos,
      total: resumenProductos.total,
    };
  }, [resumenProductos]);

  const productoHistorialSeleccionado = useMemo(
    () => productos.find((producto) => producto.id === selectedProductoHistorialId) || null,
    [productos, selectedProductoHistorialId]
  );

  const categoriasPicker = useMemo(() => {
    const unique = new Set(productos.map((producto) => producto.categoria));
    return ["all", ...Array.from(unique)];
  }, [productos]);

  const productosFiltradosPicker = useMemo(() => {
    const term = productoPickerSearchTerm.trim().toLowerCase();

    return productos.filter((producto) => {
      if (pickerCategoria !== "all" && producto.categoria !== pickerCategoria) return false;
      if (!term) return true;

      return (
        producto.nombre.toLowerCase().includes(term) ||
        (producto.codigo || "").toLowerCase().includes(term) ||
        (producto.sedeCocinaNombre || "").toLowerCase().includes(term)
      );
    });
  }, [productos, productoPickerSearchTerm, pickerCategoria]);

  const historicoFiltrado = useMemo(() => {
    const term = historialSearchTerm.trim().toLowerCase();

    return historicoPrecios.filter((item) => {
      if (soloVigente && item.fechaFin) return false;
      if (!term) return true;

      const bucket = [
        item.motivoCambio || "",
        item.usuarioNombre || "",
        item.fechaInicio || "",
        item.fechaFin || "",
      ]
        .join(" ")
        .toLowerCase();

      return bucket.includes(term);
    });
  }, [historicoPrecios, historialSearchTerm, soloVigente]);

  const precioVigente = useMemo(
    () => historicoPrecios.find((item) => !item.fechaFin) || null,
    [historicoPrecios]
  );

  // Handlers
  const handleCategoriaChange = (cat: string) => {
    setCategoriaActiva(cat);
  };

  const handlePageChange = useCallback((page: number) => {
    const activoParam = filtroEstado === "todos" ? null : filtroEstado === "activos";
    fetchProductos({
      nombre: debouncedSearchTerm || undefined,
      categoria: categoriaActiva === "all" ? undefined : categoriaActiva,
      sedeCocinaId: sedeActiva === "all" ? undefined : sedeActiva,
      activo: activoParam,
      page,
    });
  }, [fetchProductos, filtroEstado, debouncedSearchTerm, categoriaActiva, sedeActiva]);

  const handleSedeChange = (value: string) => {
    setSedeActiva(value);
  };

  const handleEstadoChange = (value: FiltroEstado) => {
    setFiltroEstado(value);
  };

  const refreshResumen = async () => {
    const activoParam = filtroEstado === "todos" ? null : filtroEstado === "activos";
    await fetchResumenProductos({
      nombre: debouncedSearchTerm || undefined,
      sedeCocinaId: sedeActiva === "all" ? undefined : sedeActiva,
      activo: activoParam,
    });
  };

  const handleCreate = async (data: Partial<Producto>): Promise<boolean> => {
    setFieldErrors({});
    setIsProductoSubmitting(true);
    try {
      const success = await createProducto(data as Omit<Producto, "id">);
      if (success) {
        setFieldErrors({});
        await refreshResumen();
      }
      return success;
    } catch (err: unknown) {
      // Intentar parsear errores de validación del backend
      const errorMsg = err instanceof Error ? err.message : "";
      if (errorMsg.includes("nombre")) {
        setFieldErrors(prev => ({ ...prev, nombre: errorMsg }));
      } else if (errorMsg.includes("código") || errorMsg.includes("codigo")) {
        setFieldErrors(prev => ({ ...prev, codigo: errorMsg }));
      } else {
        // Error general
        console.error("Error al crear producto:", err);
      }
      return false;
    } finally {
      setIsProductoSubmitting(false);
    }
  };

  const handleUpdate = async (data: Partial<Producto>): Promise<boolean> => {
    if (!productoEditando) return false;
    setFieldErrors({});
    setIsProductoSubmitting(true);
    try {
      const success = await updateProducto(productoEditando.id, data);
      if (success) {
        setFieldErrors({});
        await refreshResumen();
      }
      return success;
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : "";
      if (errorMsg.includes("nombre")) {
        setFieldErrors(prev => ({ ...prev, nombre: errorMsg }));
      } else if (errorMsg.includes("código") || errorMsg.includes("codigo")) {
        setFieldErrors(prev => ({ ...prev, codigo: errorMsg }));
      }
      return false;
    } finally {
      setIsProductoSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (typeof window !== 'undefined' && window.confirm("¿Estás seguro de eliminar este producto?")) {
      try {
        await deleteProducto(id);
        await refreshResumen();
      } catch (err) {
        console.error("Error al eliminar producto", err);
      }
    }
  };

  const openCreateModal = () => {
    setFieldErrors({});
    setProductoEditando(null);
    setIsModalOpen(true);
  };

  const openEditModal = (producto: Producto) => {
    setFieldErrors({});
    setProductoEditando(producto);
    setIsModalOpen(true);
  };

  const handleCambiarPrecio = (producto: Producto) => {
    setProductoCambiandoPrecio(producto);
    setIsPrecioModalOpen(true);
  };

  const handleSubmitCambioPrecio = async (nuevoPrecio: number, motivo: string) => {
    if (!productoCambiandoPrecio) return;
    try {
      const success = await updatePrecio(productoCambiandoPrecio.id, nuevoPrecio, motivo);
      if (success) {
        if (activeTab === "historial-precios" && selectedProductoHistorialId === productoCambiandoPrecio.id) {
          await fetchHistoricoPrecios(productoCambiandoPrecio.id);
        }
        setIsPrecioModalOpen(false);
        setProductoCambiandoPrecio(null);
      }
    } catch (err) {
      console.error("Error al cambiar precio", err);
    }
  };

  const handleReactivar = async (id: string) => {
    if (typeof window !== 'undefined' && window.confirm("¿Estás seguro de reactivar este producto?")) {
      try {
        await reactivarProducto(id);
        await refreshResumen();
      } catch (err) {
        console.error("Error al reactivar producto", err);
      }
    }
  };

  // Configuración de filtros de estado
  const estadoOptions: { value: FiltroEstado; label: string; icon: LucideIcon; color: string }[] = [
    { value: "activos", label: "Activos", icon: Eye, color: "text-green-500" },
    { value: "inactivos", label: "Inactivos", icon: EyeOff, color: "text-gray-400" },
    { value: "todos", label: "Todos", icon: Layers, color: "text-blue-500" },
  ];

  return (
    <div className="flex h-screen bg-background">
      <Sidebar isMobileOpen={isMobileSidebarOpen} onMobileClose={() => setIsMobileSidebarOpen(false)} />
      
      <div className="flex flex-1 flex-col overflow-hidden">
        <Header onMobileMenuToggle={() => setIsMobileSidebarOpen(!isMobileSidebarOpen)} />
        
        <main className="flex-1 overflow-auto p-3 sm:p-4 lg:p-6">
          <div className="mx-auto w-full max-w-7xl">
          {/* Header - Mobile First */}
          <div className="mb-4 sm:mb-6">
            <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-3 sm:p-4 shadow-sm">
              <div className="flex items-start gap-3">
                <div className="p-2 bg-primary/10 rounded-xl shrink-0">
                  <Package className="h-5 w-5 sm:h-6 sm:w-6 text-primary" />
                </div>
                <div className="min-w-0">
                  <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-foreground leading-tight">
                    Gestión de Productos
                  </h1>
                  <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                    Catálogo de platos, bebidas y combos optimizado para móvil.
                  </p>
                </div>
              </div>

              <Button 
                onClick={openCreateModal} 
                size="sm"
                className="w-full sm:w-fit bg-primary hover:bg-primary/90 text-primary-foreground shadow-lg shadow-primary/20"
              >
                <Plus className="h-4 w-4 mr-2" />
                Nuevo Producto
              </Button>
            </div>
          </div>

          <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as AdminDishesTab)} className="space-y-4 sm:space-y-5">
            <TabsList className="bg-card border border-border h-11 p-1 rounded-xl shadow-sm w-full sm:w-fit">
              <TabsTrigger value="catalogo" className="gap-2 px-4 text-xs sm:text-sm">
                <Package className="h-4 w-4" /> Catálogo
              </TabsTrigger>
              <TabsTrigger value="historial-precios" className="gap-2 px-4 text-xs sm:text-sm">
                <History className="h-4 w-4" /> Historial de precios
              </TabsTrigger>
            </TabsList>

            <TabsContent value="catalogo" className="space-y-0">
              {/* Filtros de Categoría - Horizontal scroll en mobile */}
              <div className="mb-3 sm:mb-4">
                <FiltrosCategorias
                  categoriaActiva={categoriaActiva}
                  onCategoriaChange={handleCategoriaChange}
                  conteos={conteos}
                  detalleConteos={detalleConteos}
                  loading={resumenLoading}
                />
              </div>

              {/* Toolbar - Mobile First */}
              <div className="bg-card p-2.5 sm:p-4 rounded-xl shadow-sm border border-border mb-3 sm:mb-4">
                <div className="grid grid-cols-3 gap-2 mb-2.5 sm:mb-3">
                  <div className="rounded-xl border border-border bg-muted/20 px-2.5 py-2 text-center">
                    <p className="text-[10px] sm:text-xs text-muted-foreground uppercase tracking-wide">Total</p>
                    {resumenLoading ? (
                      <div className="h-5 sm:h-6 w-12 mx-auto rounded bg-muted animate-pulse" />
                    ) : (
                      <p className="text-base sm:text-lg font-bold text-foreground">{conteosEstado.total}</p>
                    )}
                  </div>
                  <div className="rounded-xl border border-green-200 bg-green-50 px-2.5 py-2 text-center">
                    <p className="text-[10px] sm:text-xs text-green-700 uppercase tracking-wide">Activos</p>
                    {resumenLoading ? (
                      <div className="h-5 sm:h-6 w-12 mx-auto rounded bg-green-200/70 animate-pulse" />
                    ) : (
                      <p className="text-base sm:text-lg font-bold text-green-700">{conteosEstado.activos}</p>
                    )}
                  </div>
                  <div className="rounded-xl border border-gray-200 bg-gray-50 px-2.5 py-2 text-center">
                    <p className="text-[10px] sm:text-xs text-gray-600 uppercase tracking-wide">Inactivos</p>
                    {resumenLoading ? (
                      <div className="h-5 sm:h-6 w-12 mx-auto rounded bg-gray-200 animate-pulse" />
                    ) : (
                      <p className="text-base sm:text-lg font-bold text-gray-700">{conteosEstado.inactivos}</p>
                    )}
                  </div>
                </div>

                <div className="mb-2.5 sm:mb-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2">
                  <p className="text-xs text-emerald-800">
                    Los productos marcados como <span className="font-semibold">Extra sugerido</span> se proponen globalmente en pedidos LLEVAR/DELIVERY.
                  </p>
                </div>

                {/* Fila 1: Búsqueda y contador */}
                <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 mb-2.5 sm:mb-3">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Buscar producto..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-9 h-10"
                    />
                    {searchTerm.trim() !== debouncedSearchTerm && (
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] text-muted-foreground animate-pulse">
                        Buscando...
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 text-xs sm:text-sm text-muted-foreground shrink-0 px-2 py-1 rounded-lg bg-muted/40">
                    <Building2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                    <span>{pagination.totalElements} en lista</span>
                  </div>
                </div>

                {/* Fila 2: Filtros */}
                <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
                  {/* Filtro por Estado */}
                  <div className="flex items-center gap-2">
                    <Filter className="h-4 w-4 text-muted-foreground shrink-0" />
                    <Select value={filtroEstado} onValueChange={(v) => handleEstadoChange(v as FiltroEstado)}>
                      <SelectTrigger className="w-full sm:w-[160px] h-9">
                        <SelectValue placeholder="Estado" />
                      </SelectTrigger>
                      <SelectContent>
                        {estadoOptions.map((opt) => (
                          <SelectItem key={opt.value} value={opt.value}>
                            <div className="flex items-center gap-2">
                              <opt.icon className={cn("h-4 w-4", opt.color)} />
                              <span>{opt.label}</span>
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Filtro por Sede */}
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-muted-foreground shrink-0" />
                    <Select value={sedeActiva} onValueChange={handleSedeChange}>
                      <SelectTrigger className="w-full sm:w-[180px] h-9">
                        <SelectValue placeholder="Todas las sedes" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Todas las sedes</SelectItem>
                        {sedes.map((sede) => (
                          <SelectItem key={sede.id} value={sede.id}>
                            {sede.nombre}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="hidden sm:flex sm:ml-auto items-center gap-2 text-xs text-muted-foreground">
                    <Eye className="h-3.5 w-3.5 text-green-600" />
                    <span>{conteosEstado.activos} activos</span>
                    <EyeOff className="h-3.5 w-3.5 text-gray-500 ml-2" />
                    <span>{conteosEstado.inactivos} inactivos</span>
                  </div>
                </div>
              </div>

              {/* Content */}
              <AnimatePresenceWrapper {...(!isPerformanceMode && { mode: "wait" })}>
                {loading ? (
                  <ContentWrapper
                    {...(!isPerformanceMode && { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } })}
                    className="flex flex-col items-center justify-center py-12 sm:py-20"
                  >
                    <div className="w-12 h-12 sm:w-16 sm:h-16 border-4 border-primary/20 border-t-primary rounded-full animate-spin mb-3 sm:mb-4" />
                    <p className="text-muted-foreground text-sm">Cargando productos...</p>
                  </ContentWrapper>
                ) : error ? (
                  <ContentWrapper
                    {...(!isPerformanceMode && { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } })}
                    className="text-center py-12 sm:py-20 px-4"
                  >
                    <div className="bg-destructive/10 border border-destructive/20 rounded-xl p-6 sm:p-8 max-w-md mx-auto">
                      <AlertCircle className="mx-auto h-12 w-12 sm:h-16 sm:w-16 mb-3 sm:mb-4 text-destructive" />
                      <h3 className="text-base sm:text-lg font-bold text-destructive mb-2">Error al cargar</h3>
                      <p className="text-destructive/80 mb-4 text-sm">{error}</p>
                      <Button onClick={() => fetchProductos()} variant="outline" size="sm">
                        <RefreshCw className="mr-2 h-4 w-4" />
                        Reintentar
                      </Button>
                    </div>
                  </ContentWrapper>
                ) : (!productos || productos.length === 0) ? (
                  <ContentWrapper
                    {...(!isPerformanceMode && { initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0 } })}
                    className="flex flex-col items-center justify-center py-12 sm:py-16 px-4"
                  >
                    <div className="w-24 h-24 sm:w-32 sm:h-32 bg-muted rounded-full flex items-center justify-center mb-4 sm:mb-6">
                      <Package className="h-12 w-12 sm:h-16 sm:w-16 text-muted-foreground/40" />
                    </div>
                    <h3 className="text-lg sm:text-2xl font-bold text-foreground mb-2 text-center">
                      {searchTerm || categoriaActiva !== "all" || filtroEstado !== "activos"
                        ? "No se encontraron productos"
                        : "Comienza tu catálogo"}
                    </h3>
                    <p className="text-muted-foreground text-center max-w-md mb-6 text-sm sm:text-base">
                      {searchTerm || categoriaActiva !== "all" || filtroEstado !== "activos"
                        ? "Intenta ajustar los filtros de búsqueda o cambia la categoría seleccionada."
                        : "Tu menú está vacío. Crea tu primer producto para comenzar a gestionar tu restaurante."}
                    </p>
                    <Button
                      onClick={openCreateModal}
                      size="default"
                      className="bg-primary hover:bg-primary/90 text-primary-foreground shadow-lg"
                    >
                      <Plus className="mr-2 h-4 w-4" />
                      {searchTerm || categoriaActiva !== "all" || filtroEstado !== "activos"
                        ? "Crear Producto"
                        : "Crear mi primer producto"}
                    </Button>

                    {!searchTerm && categoriaActiva === "all" && filtroEstado === "activos" && (
                      <div className="mt-8 sm:mt-12 grid grid-cols-3 gap-2 sm:gap-4 max-w-2xl w-full">
                        <div className="bg-card border border-border rounded-xl p-3 sm:p-4 text-center">
                          <div className="w-8 h-8 sm:w-10 sm:h-10 bg-primary/10 rounded-lg flex items-center justify-center mx-auto mb-2 sm:mb-3">
                            <span className="text-base sm:text-lg">🍗</span>
                          </div>
                          <h4 className="font-semibold text-xs sm:text-sm mb-0.5 sm:mb-1">Platos principales</h4>
                          <p className="text-[10px] sm:text-xs text-muted-foreground hidden sm:block">Pollos, parrillas</p>
                        </div>
                        <div className="bg-card border border-border rounded-xl p-3 sm:p-4 text-center">
                          <div className="w-8 h-8 sm:w-10 sm:h-10 bg-primary/10 rounded-lg flex items-center justify-center mx-auto mb-2 sm:mb-3">
                            <span className="text-base sm:text-lg">🥤</span>
                          </div>
                          <h4 className="font-semibold text-xs sm:text-sm mb-0.5 sm:mb-1">Bebidas</h4>
                          <p className="text-[10px] sm:text-xs text-muted-foreground hidden sm:block">Gaseosas, licores</p>
                        </div>
                        <div className="bg-card border border-border rounded-xl p-3 sm:p-4 text-center">
                          <div className="w-8 h-8 sm:w-10 sm:h-10 bg-primary/10 rounded-lg flex items-center justify-center mx-auto mb-2 sm:mb-3">
                            <span className="text-base sm:text-lg">🍱</span>
                          </div>
                          <h4 className="font-semibold text-xs sm:text-sm mb-0.5 sm:mb-1">Combos</h4>
                          <p className="text-[10px] sm:text-xs text-muted-foreground hidden sm:block">Promociones</p>
                        </div>
                      </div>
                    )}
                  </ContentWrapper>
                ) : (
                  <ContentWrapper
                    {...(!isPerformanceMode && { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } })}
                    className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4"
                  >
                    {productos.map((producto) => (
                      <ProductoCard
                        key={producto.id}
                        producto={producto}
                        onEdit={openEditModal}
                        onDelete={handleDelete}
                        onCambiarPrecio={handleCambiarPrecio}
                        onReactivar={handleReactivar}
                      />
                    ))}
                  </ContentWrapper>
                )}
              </AnimatePresenceWrapper>

              {!loading && !error && productos.length > 0 && (
                <div className="mt-10 sm:mt-12 pt-6 border-t border-border/50">
                  <Paginacion
                    page={pagination.page}
                    totalPages={pagination.totalPages}
                    totalElements={pagination.totalElements}
                    onPageChange={handlePageChange}
                  />
                </div>
              )}
            </TabsContent>

            <TabsContent value="historial-precios" className="space-y-4 sm:space-y-5">
              <div className="rounded-2xl border border-border bg-card p-3 sm:p-4 shadow-sm space-y-3">
                <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-2.5 sm:gap-3">
                  <Button
                    variant="outline"
                    className="h-12 justify-between"
                    onClick={() => setIsProductoPickerOpen(true)}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <Package className="h-4 w-4 text-muted-foreground" />
                      <span className="truncate text-sm font-medium">
                        {productoHistorialSeleccionado?.nombre || "Seleccionar producto"}
                      </span>
                    </span>
                    <ChevronDown className="h-4 w-4 text-muted-foreground" />
                  </Button>

                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Buscar en historial: motivo, usuario, fecha"
                      value={historialSearchTerm}
                      onChange={(e) => setHistorialSearchTerm(e.target.value)}
                      className="pl-9 h-12"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant={soloVigente ? "default" : "outline"}
                    className="h-9"
                    onClick={() => setSoloVigente((prev) => !prev)}
                  >
                    {soloVigente ? "Solo vigente" : "Ver todo"}
                  </Button>
                  <Button
                    variant="outline"
                    className="h-9"
                    onClick={() => selectedProductoHistorialId && fetchHistoricoPrecios(selectedProductoHistorialId)}
                    disabled={!selectedProductoHistorialId || historicoLoading}
                  >
                    <RefreshCw className={cn("mr-2 h-4 w-4", historicoLoading && "animate-spin")} />
                    Actualizar
                  </Button>
                </div>

                {productoHistorialSeleccionado && (() => {
                  const visual = CATEGORIA_VISUAL[productoHistorialSeleccionado.categoria] || {
                    label: productoHistorialSeleccionado.categoria,
                    bg: "bg-muted/30",
                    chip: "bg-muted text-muted-foreground",
                    emoji: "🍽",
                  };

                  return (
                    <div className="rounded-2xl border border-border bg-muted/10 p-3 sm:p-4">
                      <div className="flex gap-3">
                        <div className={cn("w-16 h-16 rounded-xl overflow-hidden flex items-center justify-center shrink-0", productoHistorialSeleccionado.imagenUrl ? visual.bg : "bg-gray-100")}>
                          {productoHistorialSeleccionado.imagenUrl ? (
                            <SafeImage
                              src={productoHistorialSeleccionado.imagenUrl}
                              alt={productoHistorialSeleccionado.nombre}
                              className="w-full h-full object-cover"
                              onError={(e) => {
                                (e.target as HTMLImageElement).style.display = "none";
                              }}
                            />
                          ) : null}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5 mb-1">
                            <span className={cn("text-[10px] px-2 py-0.5 rounded-full font-semibold", visual.chip)}>
                              {visual.label}
                            </span>
                            <span className="text-[10px] px-2 py-0.5 rounded-full font-medium bg-primary/10 text-primary">
                              {productoHistorialSeleccionado.tipo}
                            </span>
                          </div>

                          <p className="text-sm sm:text-base font-bold text-foreground truncate">
                            {productoHistorialSeleccionado.nombre}
                          </p>

                          <div className="grid grid-cols-3 gap-2 mt-2">
                            <div>
                              <p className="text-[10px] uppercase text-muted-foreground">Vigente</p>
                              <p className="text-sm font-bold text-primary">
                                {precioVigente ? `S/ ${precioVigente.precio.toFixed(2)}` : "S/ 0.00"}
                              </p>
                            </div>
                            <div>
                              <p className="text-[10px] uppercase text-muted-foreground">Cambios</p>
                              <p className="text-sm font-bold text-foreground">{historicoPrecios.length}</p>
                            </div>
                            <div>
                              <p className="text-[10px] uppercase text-muted-foreground">Ultimo</p>
                              <p className="text-xs font-semibold text-foreground truncate">{historicoPrecios[0]?.fechaInicio || "-"}</p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>

              {!selectedProductoHistorialId ? (
                <div className="rounded-2xl border border-dashed border-border bg-card p-8 text-center">
                  <History className="h-10 w-10 mx-auto text-muted-foreground mb-3" />
                  <h3 className="text-base font-semibold text-foreground">Selecciona un producto para auditar</h3>
                  <p className="text-sm text-muted-foreground mt-1">Usa el selector visual para ver su historial de cambios de precio.</p>
                  <Button className="mt-4" onClick={() => setIsProductoPickerOpen(true)}>
                    <Package className="mr-2 h-4 w-4" /> Seleccionar producto
                  </Button>
                </div>
              ) : historicoLoading ? (
                <div className="rounded-2xl border border-border bg-card p-8 text-center">
                  <RefreshCw className="h-8 w-8 animate-spin mx-auto text-primary mb-3" />
                  <p className="text-sm text-muted-foreground">Cargando historial de precios...</p>
                </div>
              ) : historicoError ? (
                <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-6 text-center">
                  <AlertCircle className="h-8 w-8 mx-auto text-destructive mb-2" />
                  <p className="text-sm text-destructive font-medium">{historicoError}</p>
                </div>
              ) : historicoFiltrado.length === 0 ? (
                <div className="rounded-2xl border border-border bg-card p-8 text-center">
                  <History className="h-10 w-10 mx-auto text-muted-foreground mb-3" />
                  <h3 className="text-base font-semibold text-foreground">Sin registros para este filtro</h3>
                  <p className="text-sm text-muted-foreground mt-1">Prueba limpiando la búsqueda o desactivando &quot;Solo vigente&quot;.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {historicoFiltrado.map((item, index) => {
                    const vigente = !item.fechaFin;

                    return (
                      <div key={item.id} className="relative pl-6 sm:pl-8">
                        <div className="absolute left-2.5 sm:left-3.5 top-0 bottom-0 w-px bg-border" />
                        <div className={cn(
                          "absolute left-0 sm:left-1 top-5 h-4 w-4 rounded-full border-2 bg-background",
                          vigente ? "border-emerald-500" : "border-muted-foreground/40"
                        )} />

                        <div className="rounded-xl border border-border bg-card p-3 sm:p-3.5 shadow-sm">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <p className="text-base font-bold text-foreground">S/ {item.precio.toFixed(2)}</p>
                              <span className={cn(
                                "text-[10px] px-2 py-0.5 rounded-full border font-semibold",
                                vigente
                                  ? "bg-emerald-500/15 text-emerald-700 border-emerald-500/30"
                                  : "bg-muted text-muted-foreground border-border"
                              )}>
                                {vigente ? "Vigente" : "Historico"}
                              </span>
                            </div>
                            <p className="text-xs text-muted-foreground">
                              Cambio #{historicoFiltrado.length - index}
                            </p>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mt-2.5 text-sm">
                            <div>
                              <p className="text-[11px] text-muted-foreground uppercase tracking-wide flex items-center gap-1">
                                <Calendar className="h-3.5 w-3.5" /> Vigencia
                              </p>
                              <p className="font-medium text-foreground text-xs sm:text-sm">
                                {item.fechaInicio} {item.fechaFin ? `- ${item.fechaFin}` : "- Actual"}
                              </p>
                            </div>

                            <div className="sm:col-span-2">
                              <p className="text-[11px] text-muted-foreground uppercase tracking-wide">Motivo</p>
                              <p className="text-foreground text-xs sm:text-sm">{item.motivoCambio || "Sin motivo"}</p>
                            </div>
                          </div>

                          <div className="mt-2.5 pt-2 border-t border-border/70 flex items-center gap-1.5 text-xs text-muted-foreground">
                            <User className="h-3.5 w-3.5" />
                            <span>{item.usuarioNombre || "Sin usuario registrado"}</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <Sheet open={isProductoPickerOpen} onOpenChange={setIsProductoPickerOpen}>
                <SheetContent side="bottom" className="h-[88vh] rounded-t-2xl border-t border-border/60 px-0">
                  <SheetHeader>
                    <SheetTitle>Seleccionar producto</SheetTitle>
                    <SheetDescription>
                      Elige un producto en formato catálogo para revisar su auditoría de precios.
                    </SheetDescription>
                  </SheetHeader>

                  <div className="px-4 pb-4 space-y-3 overflow-y-auto h-[calc(88vh-86px)]">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        placeholder="Buscar producto por nombre, código o sede"
                        value={productoPickerSearchTerm}
                        onChange={(e) => setProductoPickerSearchTerm(e.target.value)}
                        className="pl-9 h-10"
                      />
                    </div>

                    <div className="flex items-center gap-2 overflow-x-auto pb-1">
                      {categoriasPicker.map((categoria) => (
                        <Button
                          key={categoria}
                          variant={pickerCategoria === categoria ? "default" : "outline"}
                          size="sm"
                          className="h-8 rounded-full text-xs whitespace-nowrap"
                          onClick={() => setPickerCategoria(categoria)}
                        >
                          {categoria === "all" ? "Todas" : (CATEGORIA_VISUAL[categoria]?.label || categoria)}
                        </Button>
                      ))}
                    </div>

                    {productosFiltradosPicker.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-border bg-muted/20 p-6 text-center">
                        <p className="text-sm font-medium text-foreground">No hay productos para mostrar</p>
                        <p className="text-xs text-muted-foreground mt-1">Prueba otro filtro o término de búsqueda.</p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {productosFiltradosPicker.map((producto) => {
                          const visual = CATEGORIA_VISUAL[producto.categoria] || {
                            label: producto.categoria,
                            bg: "bg-muted/30",
                            chip: "bg-muted text-muted-foreground",
                            emoji: "🍽",
                          };

                          const selected = producto.id === selectedProductoHistorialId;

                          return (
                            <button
                              type="button"
                              key={producto.id}
                              onClick={() => {
                                setSelectedProductoHistorialId(producto.id);
                                setIsProductoPickerOpen(false);
                              }}
                              className={cn(
                                "text-left rounded-xl border bg-card overflow-hidden transition-all",
                                selected
                                  ? "border-primary ring-2 ring-primary/20"
                                  : "border-border hover:border-primary/40"
                              )}
                            >
                              <div className={cn("h-20 relative", producto.imagenUrl ? visual.bg : "bg-gray-100")}>
                                {producto.imagenUrl ? (
                                  <SafeImage
                                    src={producto.imagenUrl}
                                    alt={producto.nombre}
                                    className="w-full h-full object-cover"
                                    onError={(e) => {
                                      (e.target as HTMLImageElement).style.display = "none";
                                    }}
                                  />
                                ) : null}

                                <span className={cn("absolute top-2 left-2 text-[10px] px-2 py-0.5 rounded-full font-semibold", visual.chip)}>
                                  {visual.label}
                                </span>

                                {selected && (
                                  <span className="absolute top-2 right-2 bg-primary text-primary-foreground rounded-full p-1">
                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                  </span>
                                )}
                              </div>

                              <div className="p-2.5 space-y-1">
                                <p className="text-sm font-semibold text-foreground line-clamp-2">{producto.nombre}</p>
                                <p className="text-xs text-muted-foreground truncate">
                                  {producto.sedeCocinaNombre || "Sin sede cocina"}
                                </p>
                                <p className="text-sm font-bold text-primary">S/ {Number(producto.precioVenta || 0).toFixed(2)}</p>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </SheetContent>
              </Sheet>
            </TabsContent>
          </Tabs>
          </div>
        </main>
      </div>

      <ProductoModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setProductoEditando(null);
          setFieldErrors({});
        }}
        onSubmit={productoEditando ? handleUpdate : handleCreate}
        producto={productoEditando}
        sedes={sedes}
        fieldErrors={fieldErrors}
        submitting={isProductoSubmitting}
      />

      <CambiarPrecioModal
        isOpen={isPrecioModalOpen}
        onClose={() => {
          setIsPrecioModalOpen(false);
          setProductoCambiandoPrecio(null);
        }}
        onSubmit={handleSubmitCambioPrecio}
        productoNombre={productoCambiandoPrecio?.nombre || ""}
        precioActual={Number(productoCambiandoPrecio?.precioVenta || 0)}
      />
    </div>
  );
}
  type SedeApiResponse = { id: string; nombre: string; activo?: boolean }
