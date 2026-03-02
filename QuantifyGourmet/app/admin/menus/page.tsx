"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { MenusCalendarPage } from "./_components/MenusCalendarPage";
import PlantillasPage from "./plantillas/page";
import { usePOSStore } from "@/lib/store";
import { useSedes } from "@/hooks/useSedes";
import { usePreferencesStore } from "@/lib/store/preferences-store";
import { isAdminSedeUser } from "@/lib/auth/roles";

function MenusPageContent() {
  const searchParams = useSearchParams();
  const { currentUser } = usePOSStore();
  const { sedes } = useSedes();
  const { selectedSedeId } = usePreferencesStore();
  const view = searchParams.get("view");

  const isAdminSede = isAdminSedeUser(currentUser);
  const activeSedeId = isAdminSede ? currentUser?.sedeId ?? null : selectedSedeId ?? currentUser?.sedeId ?? null;
  const isPolleriaSede = !!activeSedeId && sedes.find((s) => s.id === activeSedeId)?.tipo === "POLLERIA";

  if (view === "semana" && !isPolleriaSede) {
    return <PlantillasPage />;
  }

  return <MenusCalendarPage />;
}

export default function MenusPage() {
  return (
    <Suspense fallback={<div className="animate-pulse">Cargando...</div>}>
      <MenusPageContent />
    </Suspense>
  );
}
