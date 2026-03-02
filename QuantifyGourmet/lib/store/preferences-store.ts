import { create } from "zustand";
import { persist } from "zustand/middleware";

type PreferencesState = {
  selectedSedeId: string | null;
  setSelectedSedeId: (sedeId: string | null) => void;
  desktopSidebarCollapsed: boolean;
  setDesktopSidebarCollapsed: (collapsed: boolean) => void;
};

export const usePreferencesStore = create<PreferencesState>()(
  persist(
    (set) => ({
      selectedSedeId: null,
      setSelectedSedeId: (selectedSedeId) => set({ selectedSedeId }),
      desktopSidebarCollapsed: false,
      setDesktopSidebarCollapsed: (desktopSidebarCollapsed) => set({ desktopSidebarCollapsed }),
    }),
    {
      name: "pos-preferences",
    }
  )
);
