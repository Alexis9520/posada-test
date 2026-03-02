"use client";

import { useMemo, useState, useCallback, useEffect } from "react";
import { startOfDay } from "date-fns";
import { toYmd, weekRange } from "@/lib/utils/date-utils";
import { useMenusCalendario } from "@/hooks/useMenusCalendario";
import { useMenuKeyboard } from "@/hooks/useMenuKeyboard";
import { useSedes } from "@/hooks/useSedes";
import { usePOSStore } from "@/lib/store";
import { usePreferencesStore } from "@/lib/store/preferences-store";
import { DayDetail } from "@/components/menus/DayDetail";
import { WeekView } from "@/app/admin/menus/_components/WeekView";
import { PolleriaMenuPage } from "@/app/admin/menus/_components/PolleriaMenuPage";
import { toast } from "react-hot-toast";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { isAdminSedeUser } from "@/lib/auth/roles";

export function MenusCalendarPage() {
  const { currentUser } = usePOSStore();
  const { selectedSedeId: preferredSedeId, setSelectedSedeId: setPreferredSedeId } = usePreferencesStore();
  const { sedes, loading: loadingSedes } = useSedes();
  const isAdminSede = isAdminSedeUser(currentUser);

  const [weekAnchor, setWeekAnchor] = useState(() => new Date());
  const [selectedDate, setSelectedDate] = useState(() => startOfDay(new Date()));
  const [selectedSedeId, setSelectedSedeId] = useState<string | null>(null);

  useEffect(() => {
    if (!currentUser) return;

    if (isAdminSede && currentUser.sedeId) {
      if (selectedSedeId !== currentUser.sedeId) {
        setSelectedSedeId(currentUser.sedeId);
      }
      return;
    }

    if (selectedSedeId && sedes.some((s) => s.id === selectedSedeId)) return;

    if (preferredSedeId && sedes.some((s) => s.id === preferredSedeId)) {
      setSelectedSedeId(preferredSedeId);
      return;
    }

    if (currentUser.sedeId && sedes.some((s) => s.id === currentUser.sedeId)) {
      setSelectedSedeId(currentUser.sedeId);
      return;
    }

    if (sedes.length > 0) {
      setSelectedSedeId(sedes[0].id);
    }
  }, [currentUser, isAdminSede, preferredSedeId, sedes, selectedSedeId]);

  useEffect(() => {
    if (!selectedSedeId) return;
    if (preferredSedeId === selectedSedeId) return;
    setPreferredSedeId(selectedSedeId);
  }, [preferredSedeId, selectedSedeId, setPreferredSedeId]);

  const selectedSede = useMemo(() => sedes.find((s) => s.id === selectedSedeId) ?? null, [sedes, selectedSedeId]);
  const isPolleriaSede = selectedSede?.tipo === "POLLERIA";

  const { menus, loading, error, refetch, range } = useMenusCalendario({
    sedeId: selectedSedeId,
    month: weekAnchor,
    mode: isPolleriaSede ? "sede" : "weekly",
  });
  const week = useMemo(() => weekRange(weekAnchor, 1), [weekAnchor]);

  const selectedYmd = toYmd(selectedDate);

  const handleWeekChange = useCallback(
    (nextAnchor: Date) => {
      const currentWeek = weekRange(weekAnchor, 1);
      const nextWeek = weekRange(nextAnchor, 1);

      setWeekAnchor(nextAnchor);

      const selectedInsideCurrentWeek = selectedDate >= currentWeek.start && selectedDate <= currentWeek.end;
      if (selectedInsideCurrentWeek) {
        const deltaDays = Math.round((nextWeek.start.getTime() - currentWeek.start.getTime()) / 86_400_000);
        const shifted = new Date(selectedDate);
        shifted.setDate(shifted.getDate() + deltaDays);
        setSelectedDate(shifted);
        return;
      }

      const today = startOfDay(new Date());
      if (today >= nextWeek.start && today <= nextWeek.end) {
        setSelectedDate(today);
        return;
      }

      setSelectedDate(nextWeek.start);
    },
    [selectedDate, weekAnchor]
  );

  // Configurar atajos de teclado
  useMenuKeyboard({
    selectedDate,
    onChangeDate: (date) => {
      setSelectedDate(date);
      if (date < range.start || date > range.end) {
        setWeekAnchor(date);
      }
    },
    onCreateMenu: useCallback(() => {
      if (isPolleriaSede) return;
      // El DayDetail manejará esto
      toast("Presiona 'Crear menú del día' para crear uno nuevo", { icon: "ℹ️" });
    }, [isPolleriaSede]),
    onDuplicateYesterday: useCallback(() => {
      if (isPolleriaSede) return;
      // Esta acción se maneja en DayDetail
    }, [isPolleriaSede]),
    onPublish: useCallback(() => {
      if (isPolleriaSede) return;
      // Esta acción se maneja en DayDetail
    }, [isPolleriaSede]),
    onFocusSearch: useCallback(() => {
      // Podríamos enfocar el select de productos si hay un menú activo
    }, []),
    onEscape: useCallback(() => {
      // Cerrar cualquier modal o limpiar selección
    }, []),
  });

  if (isPolleriaSede) {
    return (
      <div className="space-y-4 md:space-y-6 h-full flex flex-col">
        <div className="bg-card/60 backdrop-blur-xl rounded-2xl border border-border shadow-xl p-4 md:p-5 shrink-0">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <div>
              <div className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">Sede de trabajo</div>
              <div className="text-sm text-muted-foreground">Polleria usa menu unico activo y no utiliza plantillas.</div>
            </div>
            {isAdminSede ? (
              <Badge variant="secondary" className="w-fit text-sm px-3 py-1">
                {selectedSede?.nombre || "Mi sede"}
              </Badge>
            ) : (
              <div className="w-full md:w-[320px]">
                <Select value={selectedSedeId ?? undefined} onValueChange={(v) => setSelectedSedeId(v)} disabled={loadingSedes || sedes.length === 0}>
                  <SelectTrigger className="h-11 bg-background">
                    <SelectValue placeholder={loadingSedes ? "Cargando sedes..." : "Selecciona sede"} />
                  </SelectTrigger>
                  <SelectContent>
                    {sedes.map((sede) => (
                      <SelectItem key={sede.id} value={sede.id}>
                        {sede.nombre}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
        </div>

        <PolleriaMenuPage sedeId={selectedSedeId} menus={menus} loading={loading} error={error} onChanged={refetch} />
      </div>
    );
  }

  return (
    <div className="space-y-4 md:space-y-6 h-full flex flex-col">
      <div className="bg-card/60 backdrop-blur-xl rounded-2xl border border-border shadow-xl p-4 md:p-5 shrink-0">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <div className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">Sede de trabajo</div>
            <div className="text-sm text-muted-foreground">El planificador mostrara y editara menus solo de esta sede.</div>
          </div>
          {isAdminSede ? (
            <Badge variant="secondary" className="w-fit text-sm px-3 py-1">
              {selectedSede?.nombre || "Mi sede"}
            </Badge>
          ) : (
            <div className="w-full md:w-[320px]">
              <Select value={selectedSedeId ?? undefined} onValueChange={(v) => setSelectedSedeId(v)} disabled={loadingSedes || sedes.length === 0}>
                <SelectTrigger className="h-11 bg-background">
                  <SelectValue placeholder={loadingSedes ? "Cargando sedes..." : "Selecciona sede"} />
                </SelectTrigger>
                <SelectContent>
                  {sedes.map((sede) => (
                    <SelectItem key={sede.id} value={sede.id}>
                      {sede.nombre}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 md:gap-6 flex-1 min-h-[500px]">
        <div className="xl:col-span-2 bg-card/60 backdrop-blur-xl rounded-2xl border border-border shadow-xl overflow-hidden h-full flex flex-col">
          <WeekView
            weekStart={week.start}
            weekEnd={week.end}
            selectedDate={selectedDate}
            onSelectDate={setSelectedDate}
            onWeekChange={handleWeekChange}
            menus={menus}
            loading={loading}
          />
        </div>

        <div className="bg-card/60 backdrop-blur-xl rounded-2xl border border-border shadow-xl overflow-hidden h-full flex flex-col">
          <DayDetail
            sedeId={selectedSedeId}
            date={selectedDate}
            selectedYmd={selectedYmd}
            menus={menus}
            loading={loading}
            error={error}
            onChanged={refetch}
          />
        </div>
      </div>
    </div>
  );
}
