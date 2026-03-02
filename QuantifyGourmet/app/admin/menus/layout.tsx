"use client";

import { useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Header } from "@/components/header";
import { Sidebar } from "@/components/sidebar";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CalendarRange, LayoutTemplate } from "lucide-react";
import { usePOSStore } from "@/lib/store";
import { useSedes } from "@/hooks/useSedes";
import { usePreferencesStore } from "@/lib/store/preferences-store";
import { isAdminSedeUser } from "@/lib/auth/roles";

export default function MenusLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const { currentUser } = usePOSStore();
  const { sedes } = useSedes();
  const { selectedSedeId } = usePreferencesStore();

  const isAdminSede = isAdminSedeUser(currentUser);

  const activeSedeId = useMemo(() => {
    if (isAdminSede) {
      return currentUser?.sedeId ?? null;
    }
    if (selectedSedeId) {
      return selectedSedeId;
    }
    if (currentUser?.sedeId) {
      return currentUser.sedeId;
    }
    return sedes[0]?.id ?? null;
  }, [currentUser?.sedeId, isAdminSede, selectedSedeId, sedes]);

  const isPolleriaSede = useMemo(() => {
    if (!activeSedeId) return false;
    return sedes.find((s) => s.id === activeSedeId)?.tipo === "POLLERIA";
  }, [activeSedeId, sedes]);

  const tabValue = useMemo(() => {
    if (isPolleriaSede) return "planificador";
    if (searchParams.get("view") === "semana") return "plantillas";
    if (pathname?.includes("/plantillas")) return "plantillas";
    return "planificador";
  }, [isPolleriaSede, pathname, searchParams]);

  useEffect(() => {
    if (!isPolleriaSede) return;
    const isTemplateRoute = pathname?.includes("/plantillas") || searchParams.get("view") === "semana";
    if (!isTemplateRoute) return;
    router.replace("/admin/menus");
  }, [isPolleriaSede, pathname, router, searchParams]);
  const headerText = "Planificador de Menús";
  const headerDesc = "Arrastra los platos desde la librería para armar el menú del día.";

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      <Sidebar isMobileOpen={isMobileSidebarOpen} onMobileClose={() => setIsMobileSidebarOpen(false)} />
      <div className="flex flex-1 flex-col overflow-hidden">
        <Header onMobileMenuToggle={() => setIsMobileSidebarOpen((v) => !v)} />

        <main className="flex-1 overflow-auto p-6 relative z-0">
          <div
            className="absolute inset-0 z-0 opacity-[0.03] pointer-events-none"
            style={{
              backgroundImage: "radial-gradient(hsl(var(--primary)) 1px, transparent 1px)",
              backgroundSize: "20px 20px",
            }}
          />

          <div className="relative z-10">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-6">
              <div>
                <h1 className="text-3xl font-extrabold tracking-tight">
                  <span className="text-foreground">{headerText.split(" ")[0]} </span>
                  <span className="text-primary">{headerText.split(" ").slice(1).join(" ")}</span>
                </h1>
                <p className="text-muted-foreground font-medium mt-1">{headerDesc}</p>
              </div>
              <Tabs value={tabValue} className="w-fit">
                <TabsList className="bg-muted/60">
                  <TabsTrigger value="planificador" asChild className="gap-2">
                    <Link href="/admin/menus">
                      <CalendarRange className="h-4 w-4" /> Planificador Diario
                    </Link>
                  </TabsTrigger>
                  {!isPolleriaSede && (
                    <TabsTrigger value="plantillas" asChild className="gap-2">
                      <Link href="/admin/menus/plantillas">
                        <LayoutTemplate className="h-4 w-4" /> Plantillas
                      </Link>
                    </TabsTrigger>
                  )}
                </TabsList>
              </Tabs>
            </div>

            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
