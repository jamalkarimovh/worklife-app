import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type RefObject } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

interface DeviceScrollNotchProps {
  scrollViewportRef: RefObject<HTMLDivElement | null>;
  scaledH: number;
}

export function DeviceScrollNotch({ scrollViewportRef, scaledH }: DeviceScrollNotchProps) {
  const scrollTrackRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number>(0);
  const [scrollRatio, setScrollRatio] = useState<number>(0);
  const [draggingNotch, setDraggingNotch] = useState<boolean>(false);

  const getActiveScroller = useCallback((): HTMLElement | null => {
    const root = scrollViewportRef.current;
    if (!root) return null;
    const modalScroller = root.querySelector('[data-wl-scroll-target="true"]') as HTMLElement | null;
    return modalScroller ?? root;
  }, [scrollViewportRef]);

  const scheduleSync = useCallback(() => {
    if (rafRef.current) return;
    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = 0;
      const el = getActiveScroller();
      if (!el) return;
      const maxScroll = Math.max(0, el.scrollHeight - el.clientHeight);
      setScrollRatio(maxScroll > 0 ? el.scrollTop / maxScroll : 0);
    });
  }, [getActiveScroller]);

  useEffect(() => {
    const root = scrollViewportRef.current;
    if (!root) return;
    scheduleSync();
    const ro = new ResizeObserver(scheduleSync);
    ro.observe(root);
    if (root.firstElementChild) ro.observe(root.firstElementChild);
    const mo = new MutationObserver(scheduleSync);
    mo.observe(root, { childList: true, subtree: true });
    root.addEventListener('scroll', scheduleSync, { passive: true });
    return () => {
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
      ro.disconnect();
      mo.disconnect();
      root.removeEventListener('scroll', scheduleSync);
    };
  }, [scheduleSync, scrollViewportRef]);

  const scrollToTrackPosition = useCallback(
    (clientY: number) => {
      const el = getActiveScroller();
      const track = scrollTrackRef.current;
      if (!el || !track) return;
      const rect = track.getBoundingClientRect();
      if (rect.height <= 0) return;
      const ratio = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
      const maxScroll = Math.max(0, el.scrollHeight - el.clientHeight);
      el.scrollTop = ratio * maxScroll;
      setScrollRatio(ratio);
    },
    [getActiveScroller]
  );

  const handleTrackPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    setDraggingNotch(true);
    scrollToTrackPosition(e.clientY);
  };

  const handleTrackPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!draggingNotch) return;
    scrollToTrackPosition(e.clientY);
  };

  const handleTrackPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!draggingNotch) return;
    setDraggingNotch(false);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore
    }
  };

  return (
    <div
      style={{ height: Math.max(200, Math.round(scaledH * 0.72)) }}
      className="flex flex-col items-center justify-between py-1.5 px-0.5 rounded-full bg-slate-900/95 border border-slate-700/90 shadow-lg flex-none"
    >
      <button
        type="button"
        onClick={() => getActiveScroller()?.scrollBy({ top: -180, behavior: 'smooth' })}
        aria-label="Yuxarı sürüşdür"
        className="w-6 h-6 rounded-full bg-slate-800 hover:bg-teal-600 text-slate-200 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
      >
        <ChevronUp className="w-3.5 h-3.5" />
      </button>

      <div
        ref={scrollTrackRef}
        onPointerDown={handleTrackPointerDown}
        onPointerMove={handleTrackPointerMove}
        onPointerUp={handleTrackPointerUp}
        onPointerCancel={handleTrackPointerUp}
        className="relative flex-1 w-2.5 my-1.5 rounded-full bg-slate-800/90 cursor-ns-resize"
      >
        <div
          style={{
            top: `calc(${Math.round(scrollRatio * 100)}% - ${Math.round(scrollRatio * 40)}px)`,
          }}
          className={`absolute left-1/2 -translate-x-1/2 w-3.5 h-10 rounded-full border transition-colors flex flex-col items-center justify-center gap-0.5 shadow-md ${
            draggingNotch
              ? 'bg-teal-400 border-white'
              : 'bg-teal-500 hover:bg-teal-400 border-teal-300/60'
          }`}
        >
          <span className="w-1.5 h-[1.5px] rounded-full bg-slate-950/70" />
          <span className="w-1.5 h-[1.5px] rounded-full bg-slate-950/70" />
        </div>
      </div>

      <button
        type="button"
        onClick={() => getActiveScroller()?.scrollBy({ top: 180, behavior: 'smooth' })}
        aria-label="Aşağı sürüşdür"
        className="w-6 h-6 rounded-full bg-slate-800 hover:bg-teal-600 text-slate-200 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
      >
        <ChevronDown className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
