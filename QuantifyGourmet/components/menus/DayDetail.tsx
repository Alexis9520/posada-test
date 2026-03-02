"use client";

import { useEffect, useMemo, useState } from "react";
import { addDays, format } from "date-fns";
import { es } from "date-fns/locale";
import { toast } from "react-hot-toast";
import { usePerformance } from "@/app/contexts/PerformanceContext";
import {
  Plus,
  Copy,
  LayoutTemplate,
  UtensilsCrossed,
  CheckCircle2,
  CalendarClock,
  Sparkles,
  Search,
  MoreVertical,
  AlertCircle,
  ChefHat,
} from "lucide-react";

import type { MenuItemResponse, MenuResponse } from "@/lib/types/menus";
import type { ProductoResponse } from "@/lib/types/productos";
import { MenuItemBuilder } from "./builder";
import { menuCoversDate, toYmd } from "@/lib/utils/date-utils";
import { menusApi } from "@/lib/api/menus";
import { productosApi } from "@/lib/api/productos";
import { plantillasApi, type MenuPlantillaSummaryResponse } from "@/lib/api/menu-plantillas";
import { usePOSStore } from "@/lib/store";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { SafeImage } from "@/components/ui/safe-image";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";

type Props = {
  sedeId: string | null;
  date: Date;
  selectedYmd: string;
  menus: MenuResponse[];
  loading: boolean;
  error: string | null;
  onChanged: () => void;
  sedeTipo?: "POLLERIA" | "RESTAURANTE";
};

export function DayDetail({ sedeId, date, selectedYmd, menus, loading, error, onChanged, sedeTipo = "RESTAURANTE" }: Props) {
  const { currentUser, isHydrated } = usePOSStore();
  const { isPerformanceMode } = usePerformance();
  const token = currentUser?.token ?? null;

  const isPolleria = sedeTipo === "POLLERIA";
  const dayMenus = useMemo(() => menus.filter((m) => menuCoversDate(m, date)), [menus, date]);
  const polleriaMenu = useMemo(() => {
    if (!isPolleria) return null;
    const activeMenu = menus.find((m) => m.estado === "ACTIVO");
    return activeMenu ?? menus[0] ?? null;
  }, [isPolleria, menus]);
  const menuFromProps = isPolleria ? polleriaMenu : dayMenus[0] ?? null;
  
  // Estado local para items del menú (evita recarga completa al cambiar disponibilidad)
  const [localMenuItems, setLocalMenuItems] = useState<MenuItemResponse[]>(menuFromProps?.items || []);
  
  // Sincronizar estado local cuando cambia el menú desde props
  useEffect(() => {
    setLocalMenuItems(menuFromProps?.items || []);
  }, [menuFromProps?.id, menuFromProps?.items]);
  
  // Crear menú con items locales para usar en el componente
  const menu = useMemo(() => {
    if (!menuFromProps) return null;
    return { ...menuFromProps, items: localMenuItems };
  }, [menuFromProps, localMenuItems]);

  const [busy, setBusy] = useState(false);

  // Crear menú manual
  const [createOpen, setCreateOpen] = useState(false);
  const [nombre, setNombre] = useState<string>(() => `Menú ${format(date, "EEEE", { locale: es })}`);
  const horaInicio = "00:00";
  const horaFin = "23:59";

  // Plantillas
  const [tplOpen, setTplOpen] = useState(false);
  const [tplLoading, setTplLoading] = useState(false);
  const [tpls, setTpls] = useState<MenuPlantillaSummaryResponse[]>([]);
  const [tplId, setTplId] = useState<string | null>(null);

  // Clonar desde fecha específica
  const [cloneOpen, setCloneOpen] = useState(false);
  const [cloneDate, setCloneDate] = useState(() => toYmd(addDays(date, -1)));
  const [clonePreview, setClonePreview] = useState<MenuResponse | null>(null);
  const [cloneLoading, setCloneLoading] = useState(false);

  // Publicación con confirmación
  const [publishOpen, setPublishOpen] = useState(false);
  const [finalizeOpen, setFinalizeOpen] = useState(false);

  // Previsualización / Edición rápida
  const [previewCategory, setPreviewCategory] = useState<string>("ALL");
  const [previewSearch, setPreviewSearch] = useState("");
  const [previewBusyItemId, setPreviewBusyItemId] = useState<string | null>(null);

  // Builder Drag & Drop
  const [builderOpen, setBuilderOpen] = useState(false);
  const [productos, setProductos] = useState<ProductoResponse[]>([]);
  const [draftMenuForBuilder, setDraftMenuForBuilder] = useState<MenuResponse | null>(null);

  // IMPORTANTE: Esperar a que el store se hidrate antes de determinar si puede operar
  const canOperate = isHydrated && !!token && !!sedeId;

  const isPublished = menu?.estado === "ACTIVO";
  const isFinalized = menu?.estado === "FINALIZADO";

  // Cargar productos del inventario para el builder
  useEffect(() => {
    if (!token || !sedeId) {
      setProductos([]);
      return;
    }

    productosApi
      .listBySede(token, sedeId)
      .then((prods) => setProductos(prods || []))
      .catch(() => toast.error("Error cargando productos de la sede"));
  }, [token, sedeId]);


  // Actualizar nombre cuando cambia la fecha
  useEffect(() => {
    setNombre(`Menú ${format(date, "EEEE", { locale: es })}`);
    setCloneDate(toYmd(addDays(date, -1)));
    setDraftMenuForBuilder(null);
  }, [date]);

  useEffect(() => {
    if (!canOperate || !cloneOpen) return;
    setCloneLoading(true);
    menusApi
      .listHistorial(token!, sedeId!, cloneDate, cloneDate)
      .then((data) => {
        const found = data.find((m) => menuCoversDate(m, new Date(`${cloneDate}T00:00:00`)));
        setClonePreview(found ?? null);
      })
      .catch(() => setClonePreview(null))
      .finally(() => setCloneLoading(false));
  }, [cloneDate, cloneOpen, canOperate, token, sedeId]);

  const loadPlantillas = async () => {
    if (!token) return;
    setTplLoading(true);
    try {
      const data = await plantillasApi.listAll(token);
      setTpls(data);
      if (!tplId && data.length > 0) setTplId(data[0].id);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Error cargando plantillas";
      toast.error(msg);
    } finally {
      setTplLoading(false);
    }
  };

  const handleCreateMenu = async (openBuilderAfterCreate = false) => {
    if (!canOperate) return;
    const existing = isPolleria ? menus[0] : menus.find((m) => menuCoversDate(m, date));
    if (existing) {
      toast.error(isPolleria ? "Ya existe un menú unico en esta sede" : "Ya existe un menú para este día en esta sede");
      return;
    }
    setBusy(true);
    try {
      const created = await menusApi.create(token!, {
        sedeId: sedeId!,
        nombre: nombre.trim() || (isPolleria ? "Menu unico" : `Menú ${selectedYmd}`),
        fechaInicio: selectedYmd,
        fechaFin: isPolleria ? null : selectedYmd,
        horaInicio,
        horaFin,
        tipo: isPolleria ? "PERMANENTE" : "DIARIO",
        esDefault: isPolleria,
      });

      const effectiveMenu = created;
      if (isPolleria) {
        toast.success("Menu unico creado");
      } else {
        toast.success("Menú creado");
      }

      setCreateOpen(false);
      if (openBuilderAfterCreate) {
        setDraftMenuForBuilder(effectiveMenu);
        setBuilderOpen(true);
      }
      onChanged();
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "No se pudo crear el menú";
      toast.error(msg);
    } finally {
      setBusy(false);
    }
  };

  const handleClonarAyer = async () => {
    if (!canOperate) return;
    const ymdAyer = toYmd(addDays(date, -1));
    setCloneDate(ymdAyer);
    setCloneOpen(true);
  };

  const handleAplicarPlantilla = async () => {
    if (!canOperate) return;
    if (!tplId) {
      toast.error("Selecciona una plantilla");
      return;
    }

    const existing = menus.find((m) => menuCoversDate(m, date));
    if (existing) {
      toast.error("Ya existe un menú para este día en esta sede");
      return;
    }

    setBusy(true);
    try {
      await menusApi.createFromPlantilla(token!, {
        sedeId: sedeId!,
        plantillaId: tplId,
        fechaInicio: selectedYmd,
        fechaFin: selectedYmd,
        horaInicio,
        horaFin,
        publicarInmediatamente: false,
      });
      toast.success("Menú creado desde plantilla");
      setTplOpen(false);
      onChanged();
    } catch (e: unknown) {
      const rawMsg = e instanceof Error ? e.message : "No se pudo aplicar plantilla";
      
      // Intentar extraer el mensaje legible del JSON de error del backend
      let errorMessage = rawMsg;
      try {
        // Si el mensaje es un JSON, extraer el campo "message"
        if (rawMsg.includes('"message"')) {
          const parsed = JSON.parse(rawMsg);
          if (parsed.message) {
            errorMessage = parsed.message;
          }
        }
      } catch {
        // Si no se puede parsear, usar el mensaje original
        errorMessage = rawMsg;
      }
      
      // Detectar error específico de producto de otra sede
      if (errorMessage.includes("pertenece a otra sede") || errorMessage.includes("otra sede de cocina")) {
        // Extraer nombre del producto si está en el mensaje
        const productoMatch = errorMessage.match(/'([^']+)'/);
        const productoNombre = productoMatch ? productoMatch[1] : "el producto";
        
        toast.error(
          <div className="space-y-2 max-w-md">
            <p className="font-semibold text-red-700">❌ No se puede aplicar la plantilla</p>
            <p className="text-sm">
              La plantilla contiene <strong>&quot;{productoNombre}&quot;</strong> que pertenece a otra sede.
            </p>
            <div className="text-sm bg-amber-50 p-3 rounded-lg border border-amber-200 mt-2">
              <p className="font-medium text-amber-800 mb-1">💡 ¿Qué puedes hacer?</p>
              <ul className="space-y-1 text-amber-700 text-xs">
                <li>• Usa una plantilla creada específicamente para esta sede</li>
                <li>• Crea el menú manualmente agregando productos de esta sede</li>
              </ul>
            </div>
          </div>,
          { duration: 10000 }
        );
        return;
      }
      
      // Para otros errores, mostrar solo el mensaje limpio
      toast.error(errorMessage);
    } finally {
      setBusy(false);
    }
  };

  const handlePublicar = async () => {
    if (!canOperate || !menu) return;
    if (isFinalized) return;
    setBusy(true);
    try {
      await menusApi.update(token!, menu.id, {
        fechaInicio: selectedYmd,
        fechaFin: selectedYmd,
        horaInicio,
        horaFin,
      });
      await menusApi.publicar(token!, menu.id);
      toast.success("Menú publicado");
      onChanged();
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "No se pudo publicar";
      toast.error(msg);
    } finally {
      setBusy(false);
    }
  };

  const handleFinalizar = async (): Promise<boolean> => {
    if (!canOperate || !menu) return false;
    setBusy(true);
    try {
      await menusApi.finalizar(token!, menu.id);
      toast.success("Menú finalizado");
      onChanged();
      return true;
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "No se pudo finalizar";
      toast.error(msg);
      return false;
    } finally {
      setBusy(false);
    }
  };

  const handleToggleDisponible = async (item: MenuItemResponse, checked: boolean) => {
    if (!menu || !token || !canOperate || isFinalized) return;
    setPreviewBusyItemId(item.id);
    
    // Optimistic update: actualizar UI inmediatamente
    setLocalMenuItems((prev) =>
      prev.map((i) => (i.id === item.id ? { ...i, disponible: checked } : i))
    );
    
    try {
      await menusApi.updateItemDisponible(token, menu.id, item.id, { disponible: checked });
      // No llamamos onChanged() para evitar recarga completa
      // El cambio ya se reflejó en la UI optimísticamente
    } catch {
      // Revertir cambio en caso de error
      setLocalMenuItems((prev) =>
        prev.map((i) => (i.id === item.id ? { ...i, disponible: !checked } : i))
      );
      toast.error("Error actualizando disponibilidad");
    } finally {
      setPreviewBusyItemId(null);
    }
  };

  // Obtener el nombre del día anterior para el subtexto
  const yesterdayName = useMemo(() => {
    const yesterday = addDays(date, -1);
    return format(yesterday, "EEEE d", { locale: es });
  }, [date]);

  // Formatear fecha para el header
  const formattedDate = useMemo(() => {
    return {
      dayName: format(date, "EEEE", { locale: es }),
      dayNumber: format(date, "dd"),
      monthYear: format(date, "MMMM yyyy", { locale: es }),
    };
  }, [date]);

  const builderMenu = menu ?? draftMenuForBuilder;
  const lockActiveMenuEdition = isPublished && !isPolleria;

  // Filtrado de items
  const itemsFiltered = useMemo(() => {
    if (!menu?.items?.length) return [] as MenuItemResponse[];

    const query = previewSearch.trim().toLowerCase();
    return menu.items.filter((item) => {
      const inCategory = previewCategory === "ALL" || (item.seccion || "SIN_SECCION").toUpperCase() === previewCategory;
      const inSearch = query === "" || item.productoNombre.toLowerCase().includes(query);
      return inCategory && inSearch;
    });
  }, [menu, previewCategory, previewSearch]);

  const categories = useMemo(() => {
    if (!menu?.items) return [];
    const cats = new Set<string>();
    menu.items.forEach(i => cats.add((i.seccion || "SIN_SECCION").toUpperCase()));
    return Array.from(cats);
  }, [menu]);

  return (
    <div className="flex flex-col h-full bg-background relative">
      {/* Header del día seleccionado */}
      <div className="p-5 border-b border-border/50 sticky top-0 bg-background/95 backdrop-blur-sm z-10 w-full">
        <div className="flex items-center justify-between mb-2">
          <Badge variant="outline" className="text-[10px] font-mono tracking-wider text-muted-foreground border-border/60">
            {selectedYmd}
          </Badge>
          {menu && (
            <div className="flex items-center gap-2">
              {isPublished && <span className={cn("flex h-2 w-2 rounded-full bg-emerald-500", !isPerformanceMode && "animate-pulse")} />}
              <span className={cn(
                "text-xs font-bold uppercase tracking-wider",
                isPublished ? "text-emerald-600 dark:text-emerald-400" :
                  isFinalized ? "text-zinc-500" : "text-amber-500"
              )}>
                {menu.estado}
              </span>
            </div>
          )}
        </div>

        <div className="flex justify-between items-end">
          <div>
            <h2 className="text-3xl font-extrabold text-foreground capitalize font-display">
              {formattedDate.dayName} {formattedDate.dayNumber}
            </h2>
            <div className="flex items-center gap-2 text-muted-foreground mt-1">
              <span className="capitalize text-sm">{formattedDate.monthYear}</span>
              {menu?.nombre && (
                <>
                  <span className="text-border/60">•</span>
                  <span className="text-sm font-medium text-foreground/80">{menu.nombre}</span>
                </>
              )}
            </div>
          </div>

          {menu && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-muted">
                  <MoreVertical className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => setCreateOpen(true)} disabled={isFinalized}>
                  Editar nombre
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>

      {/* Contenido Principal */}
      <div className="flex-1 overflow-hidden relative">
        {!sedeId ? (
          <div className="flex h-full items-center justify-center p-8 text-center">
            <div className="max-w-xs space-y-3">
              <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mx-auto text-muted-foreground">
                <AlertCircle className="h-6 w-6" />
              </div>
              <p className="text-muted-foreground">Selecciona una sede para comenzar a gestionar los menús.</p>
            </div>
          </div>
        ) : loading ? (
          <div className="p-8 space-y-4">
            <Skeleton className="h-12 w-full rounded-xl" />
            <Skeleton className="h-24 w-full rounded-xl" />
            <Skeleton className="h-12 w-full rounded-xl" />
          </div>
        ) : error ? (
          <div className="p-8 text-center text-destructive">{error}</div>
        ) : !menu ? (
          /* ESTADO: SIN MENÚ */
          <ScrollArea className="h-full">
            <div className="p-5 space-y-6">
              <div className="text-center py-6">
                <div className="w-16 h-16 rounded-full bg-zinc-100 dark:bg-zinc-800/50 flex items-center justify-center mx-auto mb-4">
                  <UtensilsCrossed className="h-7 w-7 text-zinc-400" />
                </div>
                <h3 className="text-lg font-bold text-foreground">{isPolleria ? "No hay menu unico" : "No hay menú asignado"}</h3>
                <p className="text-sm text-muted-foreground max-w-[280px] mx-auto mt-1">
                  {isPolleria
                    ? "Crea y activa el primer menu unico para esta sede."
                    : "Este día aún no tiene planificación. Elige una opción para comenzar."}
                </p>
              </div>

              <div className="grid gap-3">
                <button
                  disabled={!canOperate || busy}
                  onClick={() => handleCreateMenu(true)}
                  className={cn(
                  "group relative overflow-hidden rounded-xl border border-primary/20 bg-primary/5 p-4 hover:bg-primary/10 hover:border-primary/40 text-left",
                  isPerformanceMode ? "transition-none" : "transition-all"
                )}
                >
                  <div className="flex items-center gap-4">
                    <div className={cn(
                        "w-10 h-10 rounded-lg bg-primary text-primary-foreground flex items-center justify-center shadow-md shadow-primary/20 shrink-0",
                        isPerformanceMode ? "transition-none" : "group-hover:scale-110 transition-transform"
                      )}>
                      <Plus className="h-5 w-5" />
                    </div>
                    <div>
                      <h4 className="font-bold text-foreground">{isPolleria ? "Crear Menu Unico" : "Crear Nuevo Menú"}</h4>
                      <p className="text-xs text-muted-foreground">
                        {isPolleria ? "Se activara inmediatamente y podras editarlo en vivo." : "Empieza desde cero con el editor."}
                      </p>
                    </div>
                  </div>
                </button>

                {!isPolleria && (
                  <>
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        disabled={!canOperate || busy}
                        onClick={handleClonarAyer}
                        className={cn(
                        "flex flex-col gap-3 rounded-xl bg-orange-500/10 dark:bg-orange-500/20 p-4 hover:bg-orange-500/20 dark:hover:bg-orange-500/30 text-left px-5",
                        isPerformanceMode ? "transition-none" : "transition-all"
                      )}
                      >
                        <Copy className="h-5 w-5 text-orange-500 dark:text-orange-400" />
                        <div>
                          <h4 className="font-semibold text-sm text-foreground">Duplicar Anterior</h4>
                          <p className="text-[10px] text-muted-foreground mt-0.5">Copia del {yesterdayName}</p>
                        </div>
                      </button>

                      <button
                        disabled={!canOperate || busy}
                        onClick={() => { setTplOpen(true); loadPlantillas(); }}
                        className={cn(
                        "flex flex-col gap-3 rounded-xl bg-orange-500/10 dark:bg-orange-500/20 p-4 hover:bg-orange-500/20 dark:hover:bg-orange-500/30 text-left px-5",
                        isPerformanceMode ? "transition-none" : "transition-all"
                      )}
                      >
                        <LayoutTemplate className="h-5 w-5 text-orange-500 dark:text-orange-400" />
                        <div>
                          <h4 className="font-semibold text-sm text-foreground">Usar Plantilla</h4>
                          <p className="text-[10px] text-muted-foreground mt-0.5">Estructura predefinida</p>
                        </div>
                      </button>
                    </div>

                    <button
                      disabled={!canOperate || busy}
                      onClick={() => setCloneOpen(true)}
                      className={cn(
                      "flex items-center gap-3 rounded-xl border border-dashed border-orange-500/30 p-3 text-sm text-orange-600 dark:text-orange-400 hover:bg-orange-500/10 justify-center",
                      isPerformanceMode ? "transition-none" : "transition-colors"
                    )}
                    >
                      <CalendarClock className="h-4 w-4" />
                      Clonar desde otra fecha
                    </button>
                  </>
                )}
              </div>
            </div>
          </ScrollArea>
        ) : (
          /* ESTADO: CON MENÚ (LISTA DE ITEMS) */
          <div className="flex flex-col h-full">
            {/* Barra de herramientas */}
            <div className="px-5 py-3 border-b border-border/50 flex gap-2 items-center bg-muted/20 w-full overflow-x-auto">
              <div className="relative flex-1 min-w-[150px]">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                <Input
                  placeholder="Buscar plato..."
                  className="h-8 pl-8 text-xs bg-background border-border/60 focus-visible:ring-1"
                  value={previewSearch}
                  onChange={(e) => setPreviewSearch(e.target.value)}
                />
              </div>
              <Select value={previewCategory} onValueChange={setPreviewCategory}>
                <SelectTrigger className="w-[110px] h-8 text-xs bg-background border-border/60 shrink-0">
                  <div className="truncate"><SelectValue /></div>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">Todo</SelectItem>
                  {categories.map(c => (
                    <SelectItem key={c} value={c}>{c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Lista de Items */}
            <ScrollArea className="flex-1 bg-zinc-50/50 dark:bg-transparent">
              {itemsFiltered.length === 0 ? (
                <div className="py-12 text-center text-muted-foreground flex flex-col items-center">
                  <ChefHat className="h-8 w-8 mb-2 opacity-20" />
                  <p className="text-sm">No se encontraron platos</p>
                  {menu.items?.length === 0 && (
                    <Button
                      variant="link"
                      onClick={() => setBuilderOpen(true)}
                      className="text-primary text-xs mt-2"
                    >
                      Agregar platos ahora
                    </Button>
                  )}
                </div>
              ) : (
                <div className="p-4 space-y-2">
                  {itemsFiltered.map(item => (
                    <div
                      key={item.id}
                      className={cn(
                      "group flex gap-3 p-3 rounded-xl border border-orange-200/60 dark:border-orange-900/40 bg-white dark:bg-orange-950/20 shadow-sm hover:border-orange-300 dark:hover:border-orange-700 hover:shadow-md items-start",
                      isPerformanceMode ? "transition-none" : "transition-all"
                    )}
                    >
                      {/* Imagen o Placeholder */}
                      <div className={cn(
                        "w-16 h-16 rounded-xl flex items-center justify-center shrink-0 overflow-hidden shadow-sm",
                        item.imagenUrl 
                          ? "bg-gradient-to-br from-orange-100 to-orange-50 dark:from-orange-900/40 dark:to-orange-950/30 border border-orange-200/60"
                          : "bg-gray-100 border border-gray-200"
                      )}>
                        {item.imagenUrl ? (
                          <SafeImage 
                            src={item.imagenUrl} 
                            alt={item.productoNombre} 
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              // Si la imagen falla, ocultarla y mostrar placeholder
                              (e.target as HTMLImageElement).style.display = 'none';
                            }}
                          />
                        ) : null}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between items-start gap-2">
                          <div>
                            <h4 className="text-xs font-bold text-foreground line-clamp-2 leading-tight">
                              {item.productoNombre}
                            </h4>
                            <p className="text-[10px] text-muted-foreground mt-0.5 font-medium">
                              {item.seccion || "General"}
                            </p>
                          </div>
                          <div className="flex flex-col items-end gap-1">
                            <div className="flex items-center gap-1.5">
                              <span className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider">Disp</span>
                              <Switch
                                checked={item.disponible}
                                onCheckedChange={(c) => handleToggleDisponible(item, c)}
                                disabled={isFinalized || busy || previewBusyItemId === item.id}
                                className="scale-75 origin-right data-[state=checked]:bg-emerald-500"
                              />
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 mt-2">
                          <Badge variant="secondary" className="text-[10px] px-1.5 h-5 bg-orange-100 dark:bg-orange-900/40 text-orange-700 dark:text-orange-300 font-mono">
                            S/ {(item.precioFinal || item.precioBase || 0).toFixed(2)}
                          </Badge>
                          {item.precioEspecial && (
                            <Badge variant="outline" className="text-[10px] px-1.5 h-5 border-orange-200 text-orange-600 bg-orange-50 font-mono">
                              Oferta: S/ {item.precioEspecial.toFixed(2)}
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}

                  <div className="pt-2 pb-6 text-center">
                    <p className="text-[10px] text-muted-foreground mb-3">
                      Mostrando {itemsFiltered.length} de {menu.items?.length || 0} platos
                    </p>
                  </div>
                </div>
              )}
            </ScrollArea>

            {/* Footer de Acciones FIJO */}
            <div className="p-4 border-t border-border/60 bg-orange-50/50 dark:bg-orange-950/20 backdrop-blur-sm space-y-2">
              <Button
                onClick={() => setBuilderOpen(true)}
                className="w-full bg-primary hover:bg-primary/90 shadow-lg shadow-primary/20 h-10 font-bold"
                disabled={isFinalized || busy}
              >
                <Plus className="h-4 w-4 mr-2" />
                {menu.items?.length === 0 ? "Comenzar a agregar platos" : "Editar / Agregar Platos"}
              </Button>

              {!isPolleria && !isPublished && !isFinalized && (
                <Button
                  onClick={() => setPublishOpen(true)}
                  variant="outline"
                  className="w-full border-orange-300 dark:border-orange-700 hover:bg-orange-100 dark:hover:bg-orange-900/50 text-orange-700 dark:text-orange-200 h-9"
                  disabled={busy}
                >
                  <CheckCircle2 className="h-4 w-4 mr-2" />
                  Publicar Menú
                </Button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* --- MODALES --- */}

      {/* Crear menú manual */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle>{isPolleria ? "Crear menu unico" : "Crear menú"}</DialogTitle>
            <DialogDescription>Para el día {selectedYmd}</DialogDescription>
          </DialogHeader>
          <div className="py-2 space-y-4">
            <div className="space-y-2">
              <Label>Nombre del menú</Label>
              <Input value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Ej: Menú Fin de Semana" />
            </div>
            <div className="rounded-lg bg-blue-50 text-blue-700 p-3 text-xs flex gap-2">
              <Sparkles className="h-4 w-4 shrink-0" />
              <p>Se creará con vigencia de todo el día (00:00 - 23:59).</p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setCreateOpen(false)}>Cancelar</Button>
            {isPolleria ? (
              <Button disabled={busy || !canOperate} onClick={() => handleCreateMenu(true)} className="bg-primary">Crear y activar</Button>
            ) : (
              <>
                <Button disabled={busy || !canOperate} onClick={() => handleCreateMenu(false)}>Crear sin editar</Button>
                <Button disabled={busy || !canOperate} onClick={() => handleCreateMenu(true)} className="bg-primary">Crear y Editar</Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Plantillas */}
      <Dialog open={tplOpen} onOpenChange={setTplOpen}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle>Usar Plantilla</DialogTitle>
          </DialogHeader>
          <div className="py-2 space-y-4">
            <div className="rounded-lg bg-blue-50 text-blue-700 p-3 text-xs flex gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <p>
                <strong>Importante:</strong> Usa solo plantillas creadas para esta misma sede. 
                Las plantillas de otras sedes pueden contener productos que no están disponibles aquí.
              </p>
            </div>
            
            <div className="space-y-2">
              <Label>Selecciona una plantilla</Label>
              <Select value={tplId ?? undefined} onValueChange={(v) => setTplId(v)} disabled={tplLoading}>
                <SelectTrigger>
                  <SelectValue placeholder={tplLoading ? "Cargando…" : "Selecciona"} />
                </SelectTrigger>
                <SelectContent>
                  {tpls.map((t) => (
                    <SelectItem key={t.id} value={t.id}>
                      {t.nombre} ({t.cantidadItems} items)
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setTplOpen(false)}>Cancelar</Button>
            <Button disabled={busy || !canOperate || !tplId} onClick={handleAplicarPlantilla}>Aplicar Plantilla</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Builder Modal (Full screen) */}
      {
        builderOpen && builderMenu && (
          <MenuItemBuilder
            menu={builderMenu}
            productos={productos}
            sedeId={sedeId}
            isActive={lockActiveMenuEdition}
            allowDelete={!lockActiveMenuEdition}
            onClose={() => {
              setBuilderOpen(false);
              onChanged(); // Refresh al cerrar por si hubo cambios
            }}
            onChanged={onChanged}
          />
        )
      }

      {/* Confirmar Publicación */}
      <Dialog open={publishOpen} onOpenChange={setPublishOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>¿Publicar este menú?</DialogTitle>
            <DialogDescription>
              El menú será visible para los mozos y cajeros inmediatamente.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setPublishOpen(false)}>Cancelar</Button>
            <Button onClick={() => { setPublishOpen(false); void handlePublicar(); }} className="bg-black text-white hover:bg-zinc-800">Confirmar Publicación</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Clonar desde fecha */}
      <Dialog open={cloneOpen} onOpenChange={setCloneOpen}>
        <DialogContent className="sm:max-w-[560px]">
          <DialogHeader>
            <DialogTitle>Clonar menú desde fecha</DialogTitle>
            <DialogDescription>Selecciona un día anterior para copiar sus items.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-2">
            <div className="space-y-2">
              <Label>Fecha origen</Label>
              <Input type="date" value={cloneDate} onChange={(e) => setCloneDate(e.target.value)} />
            </div>

            <div className="rounded-lg border border-border/60 bg-muted/30 p-4">
              {cloneLoading ? (
                <div className="text-sm text-muted-foreground">Buscando menú…</div>
              ) : clonePreview ? (
                <div className="space-y-1">
                  <div className="text-sm font-semibold">{clonePreview.nombre || "Menú sin nombre"}</div>
                  <div className="text-xs text-muted-foreground">
                    {clonePreview.items?.length ?? 0} items • {clonePreview.estado}
                  </div>
                </div>
              ) : (
                <div className="text-sm text-muted-foreground">No hay menú para la fecha seleccionada.</div>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setCloneOpen(false)}>
              Cancelar
            </Button>
            <Button
              disabled={!canOperate || busy || !clonePreview}
              onClick={async () => {
                if (!clonePreview) return;
                const existing = menus.find((m) => menuCoversDate(m, date));
                if (existing) {
                  toast.error("Ya existe un menú para este día en esta sede");
                  return;
                }
                setBusy(true);
                try {
                  const created = await menusApi.clonar(token!, clonePreview.id, selectedYmd);
                  await menusApi.update(token!, created.id, {
                    fechaInicio: selectedYmd,
                    fechaFin: selectedYmd,
                    horaInicio,
                    horaFin,
                  });
                  toast.success("Menú clonado correctamente");
                  setCloneOpen(false);
                  onChanged();
                } catch {
                  toast.error("No se pudo clonar el menú");
                } finally {
                  setBusy(false);
                }
              }}
            >
              Clonar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Confirmación de finalización */}
      <Dialog open={finalizeOpen} onOpenChange={setFinalizeOpen}>
        <DialogContent className="sm:max-w-[560px]">
          <DialogHeader>
            <DialogTitle>Finalizar menú</DialogTitle>
            <DialogDescription>
              Confirma para cerrar el menú del día. Al finalizar quedará en solo lectura y no se podrán agregar ni editar platos.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-2">
            <div className="rounded-xl border border-border/60 bg-muted/20 p-4 space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Fecha</span>
                <span className="font-semibold">{formattedDate.dayName} {formattedDate.dayNumber} {formattedDate.monthYear}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Estado actual</span>
                <Badge variant="outline">{menu?.estado ?? "-"}</Badge>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Items totales</span>
                <span className="font-semibold">{menu?.items?.length ?? 0}</span>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setFinalizeOpen(false)}>Cancelar</Button>
            <Button
              onClick={async () => {
                const success = await handleFinalizar();
                if (success) setFinalizeOpen(false);
              }}
              className="bg-black text-white hover:bg-zinc-800"
            >
              Finalizar Menú
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div >
  );
}
