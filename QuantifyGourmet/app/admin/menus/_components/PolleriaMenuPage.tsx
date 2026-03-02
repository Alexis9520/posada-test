"use client";

import { useMemo } from "react";
import { startOfDay } from "date-fns";
import { Drumstick } from "lucide-react";
import type { MenuResponse } from "@/lib/types/menus";
import { toYmd } from "@/lib/utils/date-utils";
import { DayDetail } from "@/components/menus/DayDetail";

type Props = {
  sedeId: string | null;
  menus: MenuResponse[];
  loading: boolean;
  error: string | null;
  onChanged: () => void;
};

export function PolleriaMenuPage({ sedeId, menus, loading, error, onChanged }: Props) {
  const today = useMemo(() => startOfDay(new Date()), []);
  const selectedYmd = toYmd(today);

  return (
    <div className="grid grid-cols-1 gap-4 md:gap-6 flex-1 min-h-[500px]">
      <div className="bg-card/60 backdrop-blur-xl rounded-2xl border border-border shadow-xl overflow-hidden h-full flex flex-col">
        <div className="px-5 py-3 border-b border-border/50 bg-muted/20 text-xs text-muted-foreground flex items-center gap-2">
          <Drumstick className="h-4 w-4 text-primary" />
          Flujo Polleria: menu unico activo con edicion en vivo.
        </div>
        <DayDetail
          key={sedeId ?? "polleria"}
          sedeId={sedeId}
          date={today}
          selectedYmd={selectedYmd}
          menus={menus}
          loading={loading}
          error={error}
          onChanged={onChanged}
          sedeTipo="POLLERIA"
        />
      </div>
    </div>
  );
}
