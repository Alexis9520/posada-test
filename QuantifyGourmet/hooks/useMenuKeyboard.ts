"use client";

import { useEffect, useCallback } from "react";

interface UseMenuKeyboardOptions {
  /** Día seleccionado actualmente */
  selectedDate: Date;
  /** Cambiar el día seleccionado */
  onChangeDate: (date: Date) => void;
  /** Crear nuevo menú */
  onCreateMenu?: () => void;
  /** Duplicar menú de ayer */
  onDuplicateYesterday?: () => void;
  /** Publicar menú actual */
  onPublish?: () => void;
  /** Finalizar menú actual */
  onFinalize?: () => void;
  /** Guardar cambios */
  onSave?: () => void;
  /** Focus en buscador */
  onFocusSearch?: () => void;
  /** Cerrar modal/clear selection */
  onEscape?: () => void;
  /** Habilitar/deshabilitar atajos (ej: cuando un modal está abierto) */
  isEnabled?: boolean;
}

/**
 * Hook para manejar atajos de teclado en la vista de calendario de menús
 * 
 * Atajos disponibles:
 * - Ctrl/Cmd + N: Crear nuevo menú
 * - Ctrl/Cmd + D: Duplicar menú de ayer
 * - Ctrl/Cmd + P: Publicar menú actual
 * - Ctrl/Cmd + F: Focus en buscador
 * - Ctrl/Cmd + S: Guardar
 * - ← / →: Navegar entre días
 * - Esc: Cerrar modales / limpiar selección
 */
export function useMenuKeyboard({
  selectedDate,
  onChangeDate,
  onCreateMenu,
  onDuplicateYesterday,
  onPublish,
  onFinalize,
  onSave,
  onFocusSearch,
  onEscape,
  isEnabled = true,
}: UseMenuKeyboardOptions) {
  
  const handleKeyDown = useCallback((event: KeyboardEvent) => {
    if (!isEnabled) return;

    // Ignorar si estamos en un input, textarea o select
    const target = event.target as HTMLElement;
    if (
      target.tagName === "INPUT" ||
      target.tagName === "TEXTAREA" ||
      target.tagName === "SELECT" ||
      target.isContentEditable
    ) {
      // Solo permitir Escape en inputs
      if (event.key !== "Escape") return;
    }

    const isCtrlOrCmd = event.ctrlKey || event.metaKey;

    // ===== ATAJOS CON CTRL/CMD =====
    if (isCtrlOrCmd) {
      switch (event.key.toLowerCase()) {
        case "n":
          event.preventDefault();
          onCreateMenu?.();
          return;

        case "d":
          event.preventDefault();
          onDuplicateYesterday?.();
          return;

        case "p":
          event.preventDefault();
          onPublish?.();
          return;

        case "f":
          event.preventDefault();
          onFocusSearch?.();
          return;

        case "s":
          event.preventDefault();
          onSave?.();
          return;
      }
    }

    // ===== NAVEGACIÓN CON FLECHAS =====
    if (!isCtrlOrCmd) {
      const newDate = new Date(selectedDate);
      let shouldPreventDefault = false;

      switch (event.key) {
        case "ArrowLeft":
          newDate.setDate(newDate.getDate() - 1);
          shouldPreventDefault = true;
          break;

        case "ArrowRight":
          newDate.setDate(newDate.getDate() + 1);
          shouldPreventDefault = true;
          break;

        case "ArrowUp":
          newDate.setDate(newDate.getDate() - 7);
          shouldPreventDefault = true;
          break;

        case "ArrowDown":
          newDate.setDate(newDate.getDate() + 7);
          shouldPreventDefault = true;
          break;

        case "Escape":
          onEscape?.();
          return;
      }

      if (shouldPreventDefault) {
        event.preventDefault();
        onChangeDate(newDate);
      }
    }
  }, [
    isEnabled,
    selectedDate,
    onChangeDate,
    onCreateMenu,
    onDuplicateYesterday,
    onPublish,
    onFinalize,
    onSave,
    onFocusSearch,
    onEscape,
  ]);

  useEffect(() => {
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyDown]);
}

/**
 * Hook simple para detectar cuando una tecla específica se presiona
 */
export function useKeyPress(
  targetKey: string,
  callback: () => void,
  options?: { ctrl?: boolean; alt?: boolean; shift?: boolean }
) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const matchesKey = event.key === targetKey;
      const matchesCtrl = options?.ctrl ? event.ctrlKey || event.metaKey : true;
      const matchesAlt = options?.alt ? event.altKey : true;
      const matchesShift = options?.shift ? event.shiftKey : true;

      if (matchesKey && matchesCtrl && matchesAlt && matchesShift) {
        event.preventDefault();
        callback();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [targetKey, callback, options]);
}
