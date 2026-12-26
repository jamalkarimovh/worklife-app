import { useCallback, useEffect, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import type { LayoutSurfaceId } from './adminLayoutStore.ts';

export type DragHoverMode =
  | 'shift'
  | 'folder'
  | 'dock_overview'
  | 'dock_menu'
  | 'dock_hide';

export interface DraggingLayoutState {
  itemId: string;
  surface: LayoutSurfaceId;
  label: string;
  pointerX: number;
  pointerY: number;
}

export interface DragHoverTarget {
  targetId: string;
  surface: LayoutSurfaceId;
  mode: DragHoverMode;
}

interface UseLongPressDragOptions {
  isEditMode: boolean;
  locked: boolean;
  folderIds: string[];
  onAutoEnterEditMode: (itemId: string, surface: LayoutSurfaceId, label: string) => void;
  onLiveShiftPreview: (surface: LayoutSurfaceId, fromId: string, toId: string) => void;
  onMergeFolder: (surface: 'menu_grid' | 'overview_cards', fromId: string, targetId: string) => void;
  onCrossPanelDrop: (itemId: string, targetSurface: 'overview_cards' | 'menu_grid') => void;
  onHideDrop: (itemId: string) => void;
  onSelectItem?: (itemId: string, surface: LayoutSurfaceId, label: string) => void;
}

export function useLongPressDrag({
  isEditMode,
  locked,
  folderIds,
  onAutoEnterEditMode,
  onLiveShiftPreview,
  onMergeFolder,
  onCrossPanelDrop,
  onHideDrop,
  onSelectItem,
}: UseLongPressDragOptions) {
  const [dragging, setDragging] = useState<DraggingLayoutState | null>(null);
  const [hoverTarget, setHoverTarget] = useState<DragHoverTarget | null>(null);

  const pressTimerRef = useRef<number | null>(null);
  const pendingRef = useRef<{
    itemId: string;
    surface: LayoutSurfaceId;
    label: string;
    startX: number;
    startY: number;
    active: boolean;
  } | null>(null);
  const draggingRef = useRef<DraggingLayoutState | null>(null);
  const hoverTargetRef = useRef<DragHoverTarget | null>(null);
  const lastShiftKeyRef = useRef<string>('');
  const suppressClickUntilRef = useRef<number>(0);

  const clearTimer = () => {
    if (pressTimerRef.current !== null) {
      window.clearTimeout(pressTimerRef.current);
      pressTimerRef.current = null;
    }
  };

  useEffect(() => {
    draggingRef.current = dragging;
  }, [dragging]);

  useEffect(() => {
    hoverTargetRef.current = hoverTarget;
  }, [hoverTarget]);

  const computeHitTarget = useCallback(
    (clientX: number, clientY: number, current: DraggingLayoutState): DragHoverTarget | null => {
      if (typeof document === 'undefined' || typeof document.elementsFromPoint !== 'function') {
        return null;
      }
      const stack = document.elementsFromPoint(clientX, clientY);
      for (const el of stack) {
        if (!(el instanceof HTMLElement)) continue;
        const dockType = el.dataset.layoutDock;
        if (dockType === 'overview') {
          return { targetId: 'dock_overview', surface: current.surface, mode: 'dock_overview' };
        }
        if (dockType === 'menu') {
          return { targetId: 'dock_menu', surface: current.surface, mode: 'dock_menu' };
        }
        if (dockType === 'hide') {
          return { targetId: 'dock_hide', surface: current.surface, mode: 'dock_hide' };
        }
        const dropId = el.dataset.layoutDropId;
        const dropSurface = el.dataset.layoutDropSurface as LayoutSurfaceId | undefined;
        if (
          dropId &&
          dropSurface === current.surface &&
          dropId !== current.itemId
        ) {
          const canFolderMerge =
            (dropSurface === 'menu_grid' || dropSurface === 'overview_cards') &&
            !folderIds.includes(current.itemId);
          if (canFolderMerge) {
            const rect = el.getBoundingClientRect();
            const relX = rect.width > 0 ? (clientX - rect.left) / rect.width : 0.5;
            const relY = rect.height > 0 ? (clientY - rect.top) / rect.height : 0.5;
            const inCenterZone = relX > 0.28 && relX < 0.72 && relY > 0.25 && relY < 0.75;
            if (inCenterZone) {
              return { targetId: dropId, surface: dropSurface, mode: 'folder' };
            }
          }
          return { targetId: dropId, surface: dropSurface, mode: 'shift' };
        }
      }
      return null;
    },
    [folderIds]
  );

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const pending = pendingRef.current;
      const activeDrag = draggingRef.current;

      if (!activeDrag && pending) {
        const dist = Math.hypot(e.clientX - pending.startX, e.clientY - pending.startY);
        if (isEditMode && !locked && dist >= 7) {
          clearTimer();
          const started: DraggingLayoutState = {
            itemId: pending.itemId,
            surface: pending.surface,
            label: pending.label,
            pointerX: e.clientX,
            pointerY: e.clientY,
          };
          pending.active = true;
          draggingRef.current = started;
          setDragging(started);
          return;
        }
        if (!isEditMode && dist > 10) {
          clearTimer();
          pendingRef.current = null;
        }
        return;
      }

      if (!activeDrag) return;
      const updated: DraggingLayoutState = {
        ...activeDrag,
        pointerX: e.clientX,
        pointerY: e.clientY,
      };
      draggingRef.current = updated;
      setDragging(updated);

      const hit = computeHitTarget(e.clientX, e.clientY, updated);
      hoverTargetRef.current = hit;
      setHoverTarget(hit);

      if (hit && hit.mode === 'shift') {
        const shiftKey = `${hit.surface}:${updated.itemId}->${hit.targetId}`;
        if (lastShiftKeyRef.current !== shiftKey) {
          lastShiftKeyRef.current = shiftKey;
          onLiveShiftPreview(hit.surface, updated.itemId, hit.targetId);
        }
      }
    };

    const onUp = () => {
      clearTimer();
      const activeDrag = draggingRef.current;
      const hit = hoverTargetRef.current;

      if (activeDrag) {
        suppressClickUntilRef.current = Date.now() + 260;
        if (hit) {
          if (hit.mode === 'folder' && (hit.surface === 'menu_grid' || hit.surface === 'overview_cards')) {
            onMergeFolder(hit.surface, activeDrag.itemId, hit.targetId);
          } else if (hit.mode === 'dock_overview') {
            onCrossPanelDrop(activeDrag.itemId, 'overview_cards');
          } else if (hit.mode === 'dock_menu') {
            onCrossPanelDrop(activeDrag.itemId, 'menu_grid');
          } else if (hit.mode === 'dock_hide') {
            onHideDrop(activeDrag.itemId);
          }
        }
      }

      pendingRef.current = null;
      draggingRef.current = null;
      hoverTargetRef.current = null;
      lastShiftKeyRef.current = '';
      setDragging(null);
      setHoverTarget(null);
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [
    computeHitTarget,
    isEditMode,
    locked,
    onCrossPanelDrop,
    onHideDrop,
    onLiveShiftPreview,
    onMergeFolder,
  ]);

  const handleTilePointerDown = useCallback(
    (
      e: ReactPointerEvent<HTMLElement>,
      itemId: string,
      surface: LayoutSurfaceId,
      label: string
    ) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      clearTimer();
      pendingRef.current = {
        itemId,
        surface,
        label,
        startX: e.clientX,
        startY: e.clientY,
        active: false,
      };

      if (!isEditMode && !locked) {
        pressTimerRef.current = window.setTimeout(() => {
          if (!pendingRef.current) return;
          suppressClickUntilRef.current = Date.now() + 350;
          try {
            if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
              navigator.vibrate(18);
            }
          } catch {
            // Vibration unavailable in desktop browsers
          }
          onAutoEnterEditMode(itemId, surface, label);
          const started: DraggingLayoutState = {
            itemId,
            surface,
            label,
            pointerX: pendingRef.current.startX,
            pointerY: pendingRef.current.startY,
          };
          draggingRef.current = started;
          setDragging(started);
          onSelectItem?.(itemId, surface, label);
        }, 550);
      } else if (isEditMode && !locked) {
        pressTimerRef.current = window.setTimeout(() => {
          if (!pendingRef.current) return;
          suppressClickUntilRef.current = Date.now() + 260;
          const started: DraggingLayoutState = {
            itemId,
            surface,
            label,
            pointerX: pendingRef.current.startX,
            pointerY: pendingRef.current.startY,
          };
          draggingRef.current = started;
          setDragging(started);
          onSelectItem?.(itemId, surface, label);
        }, 160);
      }
    },
    [isEditMode, locked, onAutoEnterEditMode, onSelectItem]
  );

  const shouldSuppressClick = useCallback(() => {
    return Date.now() < suppressClickUntilRef.current;
  }, []);

  useEffect(() => () => clearTimer(), []);

  return {
    dragging,
    hoverTarget,
    handleTilePointerDown,
    shouldSuppressClick,
  };
}
