"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { usePOSStore } from "@/lib/store";
import { menusApi } from "@/lib/api/menus";
import type { MenuResponse } from "@/lib/types/menus";
import { weekRange } from "@/lib/utils/date-utils";
import { toast } from "react-hot-toast";

export function useMenusCalendario(args: { sedeId: string | null; month: Date; mode?: "weekly" | "sede" }) {
  const { currentUser, isHydrated } = usePOSStore();
  const token = currentUser?.token;

  const [menus, setMenus] = useState<MenuResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const range = useMemo(() => weekRange(args.month, 1), [args.month]);

  const refetch = useCallback(async () => {
    if (!isHydrated) return;
    if (!token || !args.sedeId) {
      setMenus([]);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const data =
        args.mode === "sede"
          ? await menusApi.listBySede(token, args.sedeId)
          : await menusApi.listHistorial(token, args.sedeId, range.desde, range.hasta);
      setMenus(data);
    } catch (e: any) {
      const msg = e?.message || "Error al cargar menús";
      setError(msg);
      toast.error(msg);
      setMenus([]);
    } finally {
      setLoading(false);
    }
  }, [args.mode, args.sedeId, token, isHydrated, range.desde, range.hasta]);

  useEffect(() => {
    refetch();
  }, [refetch]);

  return { menus, loading, error, refetch, range };
}
