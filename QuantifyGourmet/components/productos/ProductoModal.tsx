"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Package, ChevronDown, ChevronUp, Settings, Sparkles, ClipboardPaste } from "lucide-react";
import { usePerformance } from "@/app/contexts/PerformanceContext";
import { Categoria, Producto, TipoProducto } from "@/hooks/useProductos";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SafeImage } from "@/components/ui/safe-image";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { toast } from "react-hot-toast";

interface ProductoModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (producto: Partial<Producto>) => Promise<boolean>;
  producto?: Producto | null;
  sedes: { id: string; nombre: string }[];
  fieldErrors?: Record<string, string>;
  submitting?: boolean;
}

const categorias: { value: Categoria; label: string }[] = [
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

const tipos: { value: TipoProducto; label: string }[] = [
  { value: "ELABORADO", label: "Elaborado (Cocina)" },
  { value: "BEBIDA", label: "Bebida (Barra)" },
  { value: "COMBO", label: "Combo" },
];

function buildDefaultForm(sedeId?: string): Partial<Producto> {
  return {
    nombre: "",
    descripcion: "",
    codigo: "",
    categoria: "POLLOS",
    tipo: "ELABORADO",
    precioVenta: undefined,
    imagenUrl: "",
    sedeCocinaId: sedeId,
    activo: true,
    esExtraSugerible: false,
  };
}

export function ProductoModal({
  isOpen,
  onClose,
  onSubmit,
  producto,
  sedes,
  fieldErrors,
  submitting = false,
}: ProductoModalProps) {
  const { isPerformanceMode } = usePerformance();

  const OverlayWrapper = isPerformanceMode ? "div" : motion.div;
  const ModalWrapper = isPerformanceMode ? "div" : motion.div;
  const AnimatePresenceWrapper = isPerformanceMode ? "div" : AnimatePresence;

  const [formData, setFormData] = useState<Partial<Producto>>(buildDefaultForm());
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [submitMode, setSubmitMode] = useState<"close" | "continue">("close");
  const nombreInputRef = useRef<HTMLInputElement>(null);

  // Estado para secciones colapsables
  const [expandedSections, setExpandedSections] = useState({
    basicos: true,      // Siempre abierto
    opcionales: false,  // Colapsado por defecto
    configuracion: false, // Colapsado por defecto
  });

  const isEditing = !!producto;
  const esCategoriaExtras = formData.categoria === "EXTRAS";

  useEffect(() => {
    if (!isOpen) return;

    setFormErrors({});
    setSubmitMode("close");

    if (producto) {
      setFormData({
        id: producto.id,
        nombre: producto.nombre || "",
        descripcion: producto.descripcion || "",
        codigo: producto.codigo || "",
        categoria: producto.categoria,
        tipo: producto.tipo,
        precioVenta: producto.precioVenta,
        imagenUrl: producto.imagenUrl || "",
        sedeCocinaId: producto.sedeCocinaId || undefined,
        activo: producto.activo ?? true,
        esExtraSugerible: producto.esExtraSugerible ?? false,
      });
    } else {
      setFormData(buildDefaultForm(sedes[0]?.id));
    }

    const timer = setTimeout(() => nombreInputRef.current?.focus(), 100);
    return () => clearTimeout(timer);
  }, [isOpen, producto, sedes]);

  useEffect(() => {
    if (formData.categoria !== "EXTRAS" && formData.esExtraSugerible) {
      setFormData((prev) => ({ ...prev, esExtraSugerible: false }));
    }
  }, [formData.categoria, formData.esExtraSugerible]);

  const focusField = (field: string) => {
    if (field === "nombre") nombreInputRef.current?.focus();
  };

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};

    if (!formData.nombre?.trim()) {
      errors.nombre = "El nombre es obligatorio";
    }

    if (!formData.categoria) {
      errors.categoria = "La categoria es obligatoria";
    }

    if (!formData.tipo) {
      errors.tipo = "El tipo es obligatorio";
    }

    if (!isEditing) {
      const precio = Number(formData.precioVenta);
      if (!Number.isFinite(precio) || precio < 0) {
        errors.precioVenta = "Ingresa un precio valido";
      }
    }

    setFormErrors(errors);

    const firstError = Object.keys(errors)[0];
    if (firstError) {
      toast.error("Revisa los campos obligatorios");
      focusField(firstError);
      return false;
    }

    return true;
  };

  const handleChange = (field: keyof Producto, value: unknown) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const buildPayload = (): Partial<Producto> => {
    const dataToSubmit: Partial<Producto> = {
      nombre: formData.nombre?.trim(),
      descripcion: formData.descripcion?.trim() || undefined,
      codigo: formData.codigo?.trim() || undefined,
      categoria: formData.categoria,
      tipo: formData.tipo,
      imagenUrl: formData.imagenUrl?.trim() || undefined,
      sedeCocinaId: formData.sedeCocinaId || undefined,
      activo: formData.activo,
      esExtraSugerible: !!formData.esExtraSugerible,
    };

    if (!isEditing) {
      dataToSubmit.precioVenta = Number(formData.precioVenta);
    }

    return dataToSubmit;
  };

  const resetForNextProduct = () => {
    setFormErrors({});
    setFormData((prev) => ({
      ...buildDefaultForm(prev.sedeCocinaId),
      categoria: prev.categoria || "POLLOS",
      tipo: prev.tipo || "ELABORADO",
      sedeCocinaId: prev.sedeCocinaId,
      activo: true,
      esExtraSugerible: false,
    }));
    setTimeout(() => nombreInputRef.current?.focus(), 50);
  };

  const submitCurrentForm = async (mode: "close" | "continue") => {
    if (submitting) return;

    setSubmitMode(mode);

    if (!validateForm()) return;

    const success = await onSubmit(buildPayload());
    if (!success) return;

    if (!isEditing && mode === "continue") {
      resetForNextProduct();
      return;
    }

    onClose();
  };

  if (!isOpen) return null;

  return (
    <AnimatePresenceWrapper>
      {isOpen && (
        <>
          <OverlayWrapper
            {...(!isPerformanceMode && {
              initial: { opacity: 0 },
              animate: { opacity: 1 },
              exit: { opacity: 0 },
            })}
            onClick={submitting ? undefined : onClose}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50"
          />

          <ModalWrapper
            {...(!isPerformanceMode && {
              initial: { opacity: 0, scale: 0.96, y: 20 },
              animate: { opacity: 1, scale: 1, y: 0 },
              exit: { opacity: 0, scale: 0.96, y: 20 },
            })}
            className="fixed inset-0 z-50 p-3 sm:p-4 flex items-end sm:items-center justify-center pointer-events-none"
          >
            <div className="bg-card border border-border rounded-2xl shadow-xl w-full max-w-xl max-h-[85vh] overflow-hidden pointer-events-auto flex flex-col">
              <div className="flex items-center justify-between px-4 sm:px-6 py-4 border-b border-border">
                <div>
                  <h2 className="text-lg sm:text-xl font-bold text-foreground">
                    {isEditing ? "Editar Producto" : "Nuevo Producto"}
                  </h2>
                  <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
                    {isEditing ? "Actualiza datos del producto" : "Crea productos rapido desde tu celular"}
                  </p>
                </div>
                <button
                  onClick={onClose}
                  disabled={submitting}
                  className="p-2 rounded-lg hover:bg-accent text-muted-foreground hover:text-foreground transition-colors disabled:opacity-50"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3">
                {/* SECCIÓN 1: DATOS BÁSICOS - Siempre abierta */}
                <div className="rounded-xl border border-primary/20 bg-primary/5 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setExpandedSections(prev => ({ ...prev, basicos: !prev.basicos }))}
                    className="w-full flex items-center justify-between p-3 sm:p-4 text-left"
                  >
                    <div className="flex items-center gap-2">
                      <Package className="h-4 w-4 text-primary" />
                      <span className="font-semibold text-sm text-foreground">Datos Básicos</span>
                      <span className="text-xs text-muted-foreground">(Obligatorios)</span>
                    </div>
                    {expandedSections.basicos ? (
                      <ChevronUp className="h-4 w-4 text-muted-foreground" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-muted-foreground" />
                    )}
                  </button>
                  
                  {expandedSections.basicos && (
                    <div className="px-3 sm:px-4 pb-3 sm:pb-4 space-y-3">
                      <div className="space-y-2">
                        <Label htmlFor="nombre" className={cn("flex items-center gap-2 text-sm", formErrors.nombre ? "text-destructive" : "")}>
                          Nombre *
                        </Label>
                        <Input
                          ref={nombreInputRef}
                          id="nombre"
                          value={formData.nombre || ""}
                          onChange={(e) => {
                            handleChange("nombre", e.target.value);
                            setFormErrors((prev) => ({ ...prev, nombre: "" }));
                          }}
                          placeholder="Ej: 1/4 Pollo a la Brasa"
                          className={cn("h-10", formErrors.nombre || fieldErrors?.nombre ? "border-destructive" : "")}
                        />
                        {(formErrors.nombre || fieldErrors?.nombre) && (
                          <p className="text-xs text-destructive">{formErrors.nombre || fieldErrors?.nombre}</p>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-2">
                          <Label className={cn(formErrors.categoria ? "text-destructive" : "", "text-sm")}>
                            Categoría *
                          </Label>
                          <Select
                            value={formData.categoria}
                            onValueChange={(v) => {
                              handleChange("categoria", v as Categoria);
                              setFormErrors((prev) => ({ ...prev, categoria: "" }));
                            }}
                          >
                            <SelectTrigger className={cn("h-10", formErrors.categoria ? "border-destructive" : "")}>
                              <SelectValue placeholder="Seleccionar" />
                            </SelectTrigger>
                            <SelectContent>
                              {categorias.map((cat) => (
                                <SelectItem key={cat.value} value={cat.value}>
                                  {cat.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          {formErrors.categoria && <p className="text-xs text-destructive">{formErrors.categoria}</p>}
                        </div>

                        <div className="space-y-2">
                          <Label className={cn(formErrors.tipo ? "text-destructive" : "", "text-sm")}>
                            Tipo *
                          </Label>
                          <Select
                            value={formData.tipo}
                            onValueChange={(v) => {
                              handleChange("tipo", v as TipoProducto);
                              setFormErrors((prev) => ({ ...prev, tipo: "" }));
                            }}
                          >
                            <SelectTrigger className={cn("h-10", formErrors.tipo ? "border-destructive" : "")}>
                              <SelectValue placeholder="Seleccionar" />
                            </SelectTrigger>
                            <SelectContent>
                              {tipos.map((tipo) => (
                                <SelectItem key={tipo.value} value={tipo.value}>
                                  {tipo.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          {formErrors.tipo && <p className="text-xs text-destructive">{formErrors.tipo}</p>}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        {!isEditing ? (
                          <div className="space-y-2">
                            <Label htmlFor="precio" className="text-sm">
                              Precio *
                            </Label>
                            <div className="relative">
                              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">S/</span>
                              <Input
                                id="precio"
                                inputMode="decimal"
                                type="number"
                                step="0.01"
                                min="0"
                                value={formData.precioVenta ?? ""}
                                onChange={(e) => {
                                  const raw = e.target.value;
                                  handleChange("precioVenta", raw === "" ? undefined : Number(raw));
                                  setFormErrors((prev) => ({ ...prev, precioVenta: "" }));
                                }}
                                className={cn("h-10 pl-8", formErrors.precioVenta ? "border-destructive" : "")}
                                placeholder="0.00"
                              />
                            </div>
                            {(formErrors.precioVenta || fieldErrors?.precioVenta) && (
                              <p className="text-xs text-destructive">{formErrors.precioVenta || fieldErrors?.precioVenta}</p>
                            )}
                          </div>
                        ) : (
                          <div className="space-y-2">
                            <Label className="text-sm">Precio Actual</Label>
                            <div className="h-10 px-3 rounded-md border border-border bg-muted flex items-center text-muted-foreground text-sm">
                              S/ {Number(formData.precioVenta ?? 0).toFixed(2)}
                            </div>
                            <p className="text-[10px] text-muted-foreground">Usa el botón Precio en la tarjeta</p>
                          </div>
                        )}

                        <div className="space-y-2">
                          <Label className="text-sm">Sede Cocina</Label>
                          <Select
                            value={formData.sedeCocinaId || "none"}
                            onValueChange={(v) => handleChange("sedeCocinaId", v === "none" ? undefined : v)}
                          >
                            <SelectTrigger className="h-10">
                              <SelectValue placeholder="Sin asignar" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="none">Sin asignar</SelectItem>
                              {sedes.map((sede) => (
                                <SelectItem key={sede.id} value={sede.id}>
                                  {sede.nombre}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* SECCIÓN 2: CAMPOS OPCIONALES - Colapsable */}
                <div className="rounded-xl border border-border overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setExpandedSections(prev => ({ ...prev, opcionales: !prev.opcionales }))}
                    className="w-full flex items-center justify-between p-3 sm:p-4 text-left hover:bg-muted/50 transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <Sparkles className="h-4 w-4 text-muted-foreground" />
                      <span className="font-semibold text-sm text-foreground">Campos Opcionales</span>
                      <span className="text-xs text-muted-foreground">(Código, Imagen, Descripción)</span>
                    </div>
                    {expandedSections.opcionales ? (
                      <ChevronUp className="h-4 w-4 text-muted-foreground" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-muted-foreground" />
                    )}
                  </button>
                  
                  {expandedSections.opcionales && (
                    <div className="px-3 sm:px-4 pb-3 sm:pb-4 space-y-3 border-t border-border">
                      <div className="grid grid-cols-2 gap-3 pt-3">
                        <div className="space-y-2">
                          <Label htmlFor="codigo" className="text-sm">
                            Código
                          </Label>
                          <Input
                            id="codigo"
                            value={formData.codigo || ""}
                            onChange={(e) => handleChange("codigo", e.target.value)}
                            placeholder="Ej: P001"
                            className={cn("h-10", fieldErrors?.codigo ? "border-destructive" : "")}
                          />
                          {fieldErrors?.codigo && <p className="text-xs text-destructive">{fieldErrors.codigo}</p>}
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="imagenUrl" className="text-sm">
                            URL de Imagen
                          </Label>
                          <div className="flex gap-2">
                            <Input
                              id="imagenUrl"
                              type="url"
                              value={formData.imagenUrl || ""}
                              onChange={(e) => handleChange("imagenUrl", e.target.value)}
                              placeholder="https://..."
                              className="h-10 flex-1"
                            />
                            <Button
                              type="button"
                              variant="outline"
                              size="icon"
                              className="h-10 w-10 shrink-0"
                              onClick={async () => {
                                try {
                                  const text = await navigator.clipboard.readText();
                                  if (text) {
                                    handleChange("imagenUrl", text);
                                    toast.success("URL pegada");
                                  } else {
                                    toast.error("Portapapeles vacío");
                                  }
                                } catch {
                                  toast.error("No se pudo pegar. Usa Ctrl+V");
                                }
                              }}
                              title="Pegar URL"
                            >
                              <ClipboardPaste className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="descripcion" className="text-sm">
                          Descripción
                        </Label>
                        <Textarea
                          id="descripcion"
                          value={formData.descripcion || ""}
                          onChange={(e) => handleChange("descripcion", e.target.value)}
                          placeholder="Descripción corta para ayudar al equipo..."
                          rows={2}
                          className="resize-none"
                        />
                      </div>

                      {formData.imagenUrl && (
                        <div className="rounded-lg overflow-hidden border border-border h-24 w-full">
                          <SafeImage
                            src={formData.imagenUrl}
                            alt="Preview"
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              (e.target as HTMLImageElement).src = "https://placehold.co/400x200?text=Imagen+no+disponible";
                            }}
                          />
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* SECCIÓN 3: CONFIGURACIÓN - Colapsable */}
                <div className="rounded-xl border border-border overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setExpandedSections(prev => ({ ...prev, configuracion: !prev.configuracion }))}
                    className="w-full flex items-center justify-between p-3 sm:p-4 text-left hover:bg-muted/50 transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <Settings className="h-4 w-4 text-muted-foreground" />
                      <span className="font-semibold text-sm text-foreground">Configuración</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={cn(
                        "text-xs px-2 py-0.5 rounded-full",
                        formData.activo ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-600"
                      )}>
                        {formData.activo ? "Activo" : "Inactivo"}
                      </span>
                      {expandedSections.configuracion ? (
                        <ChevronUp className="h-4 w-4 text-muted-foreground" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-muted-foreground" />
                      )}
                    </div>
                  </button>
                  
                  {expandedSections.configuracion && (
                    <div className="px-3 sm:px-4 pb-3 sm:pb-4 border-t border-border">
                      <div className="flex items-center justify-between pt-3">
                        <div>
                          <Label className="text-sm font-medium">Estado del Producto</Label>
                          <p className="text-xs text-muted-foreground">
                            {formData.activo ? "Visible en el menú" : "Oculto del menú"}
                          </p>
                        </div>
                        <Switch
                          checked={!!formData.activo}
                          onCheckedChange={(v) => handleChange("activo", v)}
                        />
                      </div>

                      <div className="flex items-center justify-between pt-4 mt-4 border-t border-border/70">
                        <div>
                          <Label className="text-sm font-medium">Extra sugerido global</Label>
                          <p className="text-xs text-muted-foreground">
                            {esCategoriaExtras
                              ? "Disponible como sugerencia para pedidos LLEVAR/DELIVERY."
                              : "Solo aplica para productos de categoria Extras."}
                          </p>
                        </div>
                        <Switch
                          checked={!!formData.esExtraSugerible}
                          onCheckedChange={(v) => handleChange("esExtraSugerible", v)}
                          disabled={!esCategoriaExtras}
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="sticky bottom-0 border-t border-border bg-card px-4 sm:px-6 py-3">
                <div className="grid grid-cols-2 gap-2 sm:gap-3">
                  <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>
                    Cancelar
                  </Button>

                  {isEditing ? (
                    <Button
                      type="button"
                      className="bg-primary hover:bg-primary/90"
                      onClick={() => submitCurrentForm("close")}
                      disabled={submitting}
                    >
                      {submitting ? "Guardando..." : "Guardar Cambios"}
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      className="bg-primary hover:bg-primary/90"
                      onClick={() => submitCurrentForm("close")}
                      disabled={submitting}
                    >
                      {submitting && submitMode === "close" ? "Guardando..." : "Guardar"}
                    </Button>
                  )}
                </div>

                {!isEditing && (
                  <Button
                    type="button"
                    variant="secondary"
                    className="w-full mt-2"
                    onClick={() => submitCurrentForm("continue")}
                    disabled={submitting}
                  >
                    {submitting && submitMode === "continue" ? "Guardando..." : "Guardar y crear otro"}
                  </Button>
                )}
              </div>
            </div>
          </ModalWrapper>
        </>
      )}
    </AnimatePresenceWrapper>
  );
}
