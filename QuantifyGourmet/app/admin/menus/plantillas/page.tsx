"use client";

import { useEffect, useMemo, useState, useCallback } from "react";
import { Plus, Search, Trash2, Copy, LayoutTemplate, Edit3, Building2 } from "lucide-react";
import { plantillasApi, type MenuPlantillaResponse, type MenuPlantillaSummaryResponse } from "@/lib/api/menu-plantillas";
import { usePOSStore } from "@/lib/store";
import { usePreferencesStore } from "@/lib/store/preferences-store";
import { useSedes } from "@/hooks/useSedes";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "react-hot-toast";
import { PlantillaBuilder } from "@/components/menus/builder/PlantillaBuilder";
import { isAdminSedeUser } from "@/lib/auth/roles";
import Link from "next/link";

export default function PlantillasPage() {
  const { currentUser } = usePOSStore();
  const { selectedSedeId } = usePreferencesStore();
  const { sedes, loading: loadingSedes } = useSedes();
  const token = currentUser?.token ?? null;
  const isAdminSede = isAdminSedeUser(currentUser);

  const [sedeFiltroId, setSedeFiltroId] = useState<string | null>(null);

  const [loading, setLoading] = useState(false);
  const [plantillas, setPlantillas] = useState<MenuPlantillaSummaryResponse[]>([]);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<MenuPlantillaResponse | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [builderOpen, setBuilderOpen] = useState(false);

  const [nombre, setNombre] = useState("");
  const [descripcion, setDescripcion] = useState("");

  const effectiveSedeId = useMemo(() => {
    if (isAdminSede) {
      return currentUser?.sedeId || null;
    }
    return sedeFiltroId || selectedSedeId || null;
  }, [currentUser?.sedeId, isAdminSede, sedeFiltroId, selectedSedeId]);

  useEffect(() => {
    if (!isAdminSede && !sedeFiltroId && selectedSedeId) {
      setSedeFiltroId(selectedSedeId);
    }
  }, [isAdminSede, sedeFiltroId, selectedSedeId]);

  useEffect(() => {
    if (isAdminSede) return;
    if (effectiveSedeId) return;
    if (sedes.length === 0) return;
    setSedeFiltroId(sedes[0].id);
  }, [effectiveSedeId, isAdminSede, sedes]);

  const loadPlantillas = useCallback(async () => {
    if (!token || !effectiveSedeId) return;
    setLoading(true);
    try {
      const data = await plantillasApi.listBySede(token, effectiveSedeId);
      setPlantillas(data);
    } catch {
      toast.error("Error cargando plantillas");
    } finally {
      setLoading(false);
    }
  }, [effectiveSedeId, token]);

  useEffect(() => {
    void loadPlantillas();
  }, [loadPlantillas]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return plantillas;
    return plantillas.filter((p) => p.nombre.toLowerCase().includes(q));
  }, [plantillas, query]);

  const sedeTipoSeleccionada = useMemo(() => {
    if (!effectiveSedeId) return null;
    return sedes.find((s) => s.id === effectiveSedeId)?.tipo ?? null;
  }, [effectiveSedeId, sedes]);

  if (sedeTipoSeleccionada === "POLLERIA") {
    return (
      <div className="rounded-xl border border-amber-300/70 bg-amber-50 px-4 py-5 text-sm text-amber-900 space-y-3">
        <p className="font-semibold">Las plantillas no estan disponibles para sedes Polleria.</p>
        <p>Esta sede usa menu unico activo con edicion en vivo.</p>
        <Button asChild className="w-fit">
          <Link href="/admin/menus">Ir al planificador</Link>
        </Button>
      </div>
    );
  }

  const openCreate = () => {
    setNombre("");
    setDescripcion("");
    setCreateOpen(true);
  };

  const handleCreate = async () => {
    if (!token || !effectiveSedeId) {
      toast.error("Selecciona una sede para crear plantillas");
      return;
    }
    if (!nombre.trim()) {
      toast.error("Ingresa un nombre");
      return;
    }
    try {
      await plantillasApi.create(token, {
        nombre: nombre.trim(),
        descripcion: descripcion.trim() || null,
        sedeId: effectiveSedeId,
      });
      toast.success("Plantilla creada");
      setCreateOpen(false);
      loadPlantillas();
    } catch {
      toast.error("No se pudo crear");
    }
  };

  const handleOpenEdit = async (id: string) => {
    if (!token) return;
    try {
      const data = await plantillasApi.getById(token, id);
      setSelected(data);
      setNombre(data.nombre);
      setDescripcion(data.descripcion || "");
      setEditOpen(true);
    } catch {
      toast.error("No se pudo cargar la plantilla");
    }
  };

  const handleSaveEdit = async () => {
    if (!token || !selected) return;
    try {
      await plantillasApi.update(token, selected.id, { nombre: nombre.trim(), descripcion: descripcion.trim() || null });
      toast.success("Plantilla actualizada");
      setEditOpen(false);
      loadPlantillas();
    } catch {
      toast.error("No se pudo actualizar");
    }
  };

  const handleDelete = async (id: string) => {
    if (!token) return;
    if (!confirm("¿Eliminar esta plantilla?")) return;
    try {
      await plantillasApi.delete(token, id);
      toast.success("Plantilla eliminada");
      loadPlantillas();
    } catch {
      toast.error("No se pudo eliminar");
    }
  };

  const handleOpenBuilder = async (id: string) => {
    if (!token) return;
    try {
      const data = await plantillasApi.getById(token, id);
      setSelected(data);
      setBuilderOpen(true);
    } catch {
      toast.error("No se pudo cargar la plantilla");
    }
  };

  const handleDuplicate = async (id: string) => {
    if (!token) return;
    try {
      const data = await plantillasApi.getById(token, id);
      const baseName = `${data.nombre} (Copia)`;
      const existingNames = new Set(plantillas.map((p) => p.nombre.trim().toLowerCase()));
      let nextName = baseName;
      let suffix = 2;
      while (existingNames.has(nextName.trim().toLowerCase())) {
        nextName = `${baseName} ${suffix}`;
        suffix += 1;
      }

      const created = await plantillasApi.create(token, {
        nombre: nextName,
        descripcion: data.descripcion,
        sedeId: data.sedeId,
      });
      for (const item of data.items) {
        await plantillasApi.addItem(token, created.id, { productoId: item.productoId, seccion: item.seccion, ordenVisual: item.ordenVisual });
      }
      toast.success("Plantilla duplicada");
      loadPlantillas();
    } catch {
      toast.error("No se pudo duplicar");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <span className="p-2 bg-primary/10 rounded-xl">
              <LayoutTemplate className="h-5 w-5 text-primary" />
            </span>
            Plantillas de Menús
          </h2>
          <p className="text-muted-foreground mt-1">
            Crea plantillas reutilizables con drag & drop. Arrastra productos desde el inventario a las secciones.
          </p>
        </div>
        <Button onClick={openCreate} disabled={!effectiveSedeId} className="bg-primary hover:bg-primary/90 text-primary-foreground">
          <Plus className="h-4 w-4 mr-2" /> Nueva Plantilla
        </Button>
      </div>

      <div className="bg-card p-4 rounded-xl shadow-sm border border-border space-y-4">
        <div className="rounded-xl border border-primary/20 bg-primary/5 p-3 md:p-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
              <Building2 className="h-5 w-5 text-primary" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <p className="text-sm font-semibold text-foreground">Sede activa para plantillas</p>
                <Badge variant="secondary" className="text-[10px] uppercase">Obligatorio</Badge>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Toda creación, edición y carga de productos se aplicará a esta sede.
              </p>
              <div className="mt-3 w-full md:max-w-[360px]">
                {isAdminSede ? (
                  <Badge variant="secondary" className="w-fit text-sm px-3 py-1.5">
                    {sedes.find((s) => s.id === effectiveSedeId)?.nombre || "Mi sede"}
                  </Badge>
                ) : (
                  <Select value={effectiveSedeId ?? undefined} onValueChange={(v) => setSedeFiltroId(v)} disabled={loadingSedes || sedes.length === 0}>
                    <SelectTrigger className="h-11 bg-background">
                      <SelectValue placeholder={loadingSedes ? "Cargando sedes..." : "Selecciona una sede para continuar"} />
                    </SelectTrigger>
                    <SelectContent>
                      {sedes.map((sede) => (
                        <SelectItem key={sede.id} value={sede.id}>
                          {sede.nombre}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-col md:flex-row gap-3 md:items-center md:justify-between">
          <div className="relative flex-1 w-full md:max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Buscar plantilla..." value={query} onChange={(e) => setQuery(e.target.value)} className="pl-9 h-11" />
        </div>
          <div className="text-sm text-muted-foreground">{filtered.length} plantillas</div>
        </div>
      </div>

      {!effectiveSedeId && !isAdminSede && (
        <div className="rounded-xl border border-amber-300/70 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          Selecciona una sede para listar y gestionar sus plantillas.
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 md:gap-5">
        {loading && (
          <div className="col-span-full text-center text-muted-foreground py-10">Cargando plantillas...</div>
        )}
        {!loading && filtered.map((tpl) => (
            <div key={tpl.id} className="rounded-2xl border border-border bg-card/60 p-4 md:p-5 shadow-sm hover:shadow-md transition-all">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-sm font-semibold text-foreground">{tpl.nombre}</div>
                <div className="text-xs text-muted-foreground">{tpl.descripcion || "Sin descripcion"}</div>
              </div>
              <Badge variant="outline">{tpl.cantidadItems} items</Badge>
            </div>
            <div className="mt-4 grid grid-cols-2 md:flex md:items-center gap-2">
              <Button 
                size="sm" 
                variant="outline" 
                onClick={() => handleOpenBuilder(tpl.id)}
                className="col-span-2 md:flex-1 gap-1 h-10"
              >
                <Edit3 className="h-3.5 w-3.5" />
                Editar Items
              </Button>
              <Button size="icon" variant="ghost" className="h-10 w-10" onClick={() => handleOpenEdit(tpl.id)}>
                <LayoutTemplate className="h-4 w-4" />
              </Button>
              <Button size="icon" variant="ghost" className="h-10 w-10" onClick={() => handleDuplicate(tpl.id)}>
                <Copy className="h-4 w-4" />
              </Button>
              <Button size="icon" variant="ghost" className="h-10 w-10 text-destructive" onClick={() => handleDelete(tpl.id)}>
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </div>
        ))}
        {!loading && filtered.length === 0 && (
          <div className="col-span-full text-center text-muted-foreground py-10">No hay plantillas.</div>
        )}
      </div>

      {/* Crear */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-[520px]">
          <DialogHeader>
            <DialogTitle>Nueva plantilla</DialogTitle>
            <DialogDescription>Define el nombre y descripcion. Luego agrega items.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-2">
            <div className="space-y-2">
              <Label>Nombre</Label>
              <Input value={nombre} onChange={(e) => setNombre(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Descripcion</Label>
              <Input value={descripcion} onChange={(e) => setDescripcion(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setCreateOpen(false)}>Cancelar</Button>
            <Button onClick={handleCreate}>Crear</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Editar */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="sm:max-w-[520px]">
          <DialogHeader>
            <DialogTitle>Editar plantilla</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-2">
            <div className="space-y-2">
              <Label>Nombre</Label>
              <Input value={nombre} onChange={(e) => setNombre(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Descripcion</Label>
              <Input value={descripcion} onChange={(e) => setDescripcion(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setEditOpen(false)}>Cancelar</Button>
            <Button onClick={handleSaveEdit}>Guardar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Plantilla Builder (Drag & Drop) */}
      {builderOpen && selected && (
        <PlantillaBuilder
          plantilla={selected}
          sedeId={effectiveSedeId}
          onClose={() => setBuilderOpen(false)}
          onChanged={() => {
            void loadPlantillas();
          }}
        />
      )}
    </div>
  );
}
