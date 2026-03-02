"use client";

import { useEffect, useMemo } from "react";
import { useSedes } from "@/hooks/useSedes";
import { usePOSStore } from "@/lib/store";
import { usePreferencesStore } from "@/lib/store/preferences-store";
import { inferSedeKeyFromNombre, SEDE_COLORS } from "@/lib/config/site-colors";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export function SiteSwitcher() {
  const { currentUser } = usePOSStore();
  const { sedes } = useSedes();
  const { selectedSedeId, setSelectedSedeId } = usePreferencesStore();

  const allowedSedes = useMemo(() => {
    if (!currentUser) return [];
    // Si el backend devuelve sedes según permisos del token, esta lista ya viene filtrada.
    // (ADMIN_SISTEMA: 2 sedes; ADMIN_SEDE: 1 sede)
    return sedes;
  }, [currentUser, sedes]);

  // Inicializar sede seleccionada:
  // - si ya hay preferencia, usarla si existe en sedes
  // - si no, usar currentUser.sedeId
  // - si no, usar primera sede activa
  useEffect(() => {
    if (!currentUser) return;

    // ADMIN_SEDE: no permitir cambio. Forzamos a su sede.
    if (currentUser.backendRole === "ADMIN_SEDE" && currentUser.sedeId) {
      if (selectedSedeId !== currentUser.sedeId) setSelectedSedeId(currentUser.sedeId);
      return;
    }

    const sedeIds = new Set(allowedSedes.map((s) => s.id));

    if (selectedSedeId && sedeIds.has(selectedSedeId)) return;

    if (currentUser.sedeId && (!allowedSedes.length || sedeIds.has(currentUser.sedeId))) {
      setSelectedSedeId(currentUser.sedeId);
      return;
    }

    if (allowedSedes.length > 0) {
      setSelectedSedeId(allowedSedes[0].id);
    }
  }, [currentUser, allowedSedes, selectedSedeId, setSelectedSedeId]);

  const selectedSede = allowedSedes.find((s) => s.id === selectedSedeId) ?? null;
  const sedeKey = inferSedeKeyFromNombre(selectedSede?.nombre);
  const sedeMeta = SEDE_COLORS[sedeKey];

  // Si el usuario no es admin, no mostramos switcher
  if (!currentUser || currentUser.role !== "admin") return null;

  // ADMIN_SEDE: solo label
  if (currentUser.backendRole === "ADMIN_SEDE") {
    return (
      <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
        <span aria-hidden>{sedeMeta.icon}</span>
        <span>{selectedSede?.nombre ?? sedeMeta.name}</span>
      </div>
    );
  }

  // Si solo hay 1 sede, mostramos label (sin selector)
  if (allowedSedes.length <= 1) {
    return (
      <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
        <span aria-hidden>{sedeMeta.icon}</span>
        <span>{selectedSede?.nombre ?? sedeMeta.name}</span>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <span className="text-sm font-semibold text-foreground" aria-hidden>
        {sedeMeta.icon}
      </span>
      <Select value={selectedSedeId ?? undefined} onValueChange={(v) => setSelectedSedeId(v)}>
        <SelectTrigger className="h-9 w-[220px]">
          <SelectValue placeholder="Selecciona sede" />
        </SelectTrigger>
        <SelectContent>
          {allowedSedes.map((s) => {
            const key = inferSedeKeyFromNombre(s.nombre);
            const meta = SEDE_COLORS[key];
            return (
              <SelectItem key={s.id} value={s.id}>
                {meta.icon} {s.nombre}
              </SelectItem>
            );
          })}
        </SelectContent>
      </Select>
    </div>
  );
}
