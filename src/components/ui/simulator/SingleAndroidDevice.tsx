import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { BatteryFull, Signal, Smartphone, Wifi } from 'lucide-react';
import { DeviceScrollNotch } from './DeviceScrollNotch.tsx';
import { VirtualKeyboard } from './VirtualKeyboard.tsx';

interface SinglePhoneProps {
  label: string;
  accentColor: 'indigo' | 'teal' | 'amber' | 'sky';
  scale: number;
  width: number;
  height: number;
  isFocused: boolean;
  onSetFocused: (focused: boolean) => void;
  children: ReactNode;
}

export function SingleAndroidDevice({
  label,
  accentColor,
  scale,
  width,
  height,
  isFocused,
  onSetFocused,
  children,
}: SinglePhoneProps) {
  const [clock, setClock] = useState<string>(() =>
    new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })
  );
  const [keyboardMode, setKeyboardMode] = useState<'text' | 'numeric' | null>(null);
  const [keyboardShift, setKeyboardShift] = useState(false);
  const [keyboardSymbols, setKeyboardSymbols] = useState(false);

  const activeInputRef = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null);
  const scrollViewportRef = useRef<HTMLDivElement | null>(null);

  const handleViewportFocusCapture = useCallback((target: EventTarget | null) => {
    if (target instanceof HTMLTextAreaElement) {
      activeInputRef.current = target;
      setKeyboardMode('text');
      return;
    }
    if (target instanceof HTMLInputElement) {
      const ignored = ['checkbox', 'radio', 'file', 'hidden', 'submit', 'button', 'range', 'color'];
      if (ignored.includes(target.type)) return;
      activeInputRef.current = target;
      const isNum =
        target.type === 'tel' ||
        target.type === 'number' ||
        target.inputMode === 'tel' ||
        target.inputMode === 'numeric';
      setKeyboardMode(isNum ? 'numeric' : 'text');
      return;
    }
    // Dismiss virtual keyboard when tapping non-input elements inside the viewport
    if (target instanceof HTMLElement && !target.closest('[data-testid="phone-virtual-keyboard"]')) {
      setKeyboardMode(null);
    }
  }, []);

  const applyVirtualKey = useCallback(
    (key: string) => {
      const el = activeInputRef.current;
      if (!el || !document.contains(el)) {
        setKeyboardMode(null);
        return;
      }
      const start = el.selectionStart ?? el.value.length;
      const end = el.selectionEnd ?? el.value.length;
      let nextValue = el.value;
      let nextCaret = start;

      if (key === 'BACKSPACE') {
        if (start !== end) {
          nextValue = el.value.slice(0, start) + el.value.slice(end);
          nextCaret = start;
        } else if (start > 0) {
          nextValue = el.value.slice(0, start - 1) + el.value.slice(end);
          nextCaret = start - 1;
        }
      } else {
        const char = keyboardShift ? key.toUpperCase() : key;
        nextValue = el.value.slice(0, start) + char + el.value.slice(end);
        nextCaret = start + char.length;
      }

      const proto =
        el instanceof HTMLTextAreaElement
          ? window.HTMLTextAreaElement.prototype
          : window.HTMLInputElement.prototype;
      const nativeSetter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
      if (nativeSetter) {
        nativeSetter.call(el, nextValue);
      } else {
        el.value = nextValue;
      }
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.focus();
      try {
        el.setSelectionRange(nextCaret, nextCaret);
      } catch {
        // Some input types (e.g. email) do not support setSelectionRange
      }
    },
    [keyboardShift]
  );

  useEffect(() => {
    const t = window.setInterval(() => {
      setClock(
        new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })
      );
    }, 15000);
    return () => window.clearInterval(t);
  }, []);

  const outerW = width + 18;
  const outerH = height + 60;
  const scaledW = Math.round(outerW * scale);
  const scaledH = Math.round(outerH * scale);

  const badgeTone =
    accentColor === 'indigo'
      ? 'bg-indigo-500/20 border-indigo-400/40 text-indigo-200'
      : accentColor === 'amber'
        ? 'bg-amber-500/20 border-amber-400/40 text-amber-200'
        : accentColor === 'sky'
          ? 'bg-sky-500/20 border-sky-400/40 text-sky-200'
          : 'bg-teal-500/20 border-teal-400/40 text-teal-200';

  return (
    <div
      className={`flex flex-col items-center gap-1 flex-none transition-all duration-300 ${
        isFocused ? 'z-50' : 'z-10'
      }`}
    >
      <div
        style={{ maxWidth: scaledW + 26 }}
        className={`px-2 py-0.5 rounded-full border text-[10px] font-bold tracking-wide flex items-center gap-1 truncate ${badgeTone}`}
      >
        <Smartphone className="w-3 h-3 shrink-0" />
        <span className="truncate">{label}</span>
      </div>

      <div className="flex items-center gap-1.5 flex-none">
        <div
          style={{ width: scaledW, height: scaledH }}
          onScroll={(e) => {
            if (e.currentTarget.scrollTop !== 0) e.currentTarget.scrollTop = 0;
            if (e.currentTarget.scrollLeft !== 0) e.currentTarget.scrollLeft = 0;
          }}
          className={`relative flex-none overflow-hidden overscroll-none transition-all duration-300 ${
            isFocused
              ? 'ring-2 ring-teal-400 rounded-[28px] shadow-[0_24px_70px_rgba(20,184,166,0.35)]'
              : ''
          }`}
        >
          <div className="absolute top-1.5 right-1.5 z-30 inline-flex items-center rounded-full bg-slate-950/90 border border-slate-700/90 p-0.5 shadow-md backdrop-blur-xs">
            <button
              type="button"
              onClick={() => onSetFocused(true)}
              className={`px-1.5 py-0.5 rounded-full text-[9px] font-extrabold leading-none transition-colors cursor-pointer ${
                isFocused ? 'bg-teal-500 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              ON
            </button>
            <button
              type="button"
              onClick={() => onSetFocused(false)}
              className={`px-1.5 py-0.5 rounded-full text-[9px] font-extrabold leading-none transition-colors cursor-pointer ${
                !isFocused ? 'bg-rose-500 text-white' : 'text-slate-300 hover:text-white'
              }`}
            >
              OFF
            </button>
          </div>

          <div
            style={{
              width: outerW,
              height: outerH,
              transform: `scale(${scale})`,
              transformOrigin: 'top left',
            }}
            className="rounded-[38px] p-[9px] bg-gradient-to-b from-slate-700 via-slate-900 to-slate-950 shadow-[0_22px_60px_rgba(0,0,0,0.65)] border border-slate-700/80 flex flex-col"
          >
            <div className="w-full h-full rounded-[29px] overflow-hidden bg-[#F8FAFC] dark:bg-[#0B1120] flex flex-col relative">
              <div className="h-[26px] px-5 bg-[#0F172A] text-white flex items-center justify-between text-[10px] font-medium shrink-0">
                <span className="font-mono">{clock}</span>
                <div className="w-2.5 h-2.5 rounded-full bg-black border border-slate-700" />
                <div className="flex items-center gap-1.5">
                  <Signal className="w-3 h-3" />
                  <Wifi className="w-3 h-3" />
                  <BatteryFull className="w-3.5 h-3.5 text-teal-400" />
                </div>
              </div>

              <div
                ref={scrollViewportRef}
                onFocusCapture={(e) => handleViewportFocusCapture(e.target)}
                onClickCapture={(e) => handleViewportFocusCapture(e.target)}
                className="flex-1 w-full overflow-y-scroll overflow-x-hidden wl-fixed-scroll select-text relative"
              >
                {children}
              </div>

              {keyboardMode && (
                <VirtualKeyboard
                  mode={keyboardMode}
                  shift={keyboardShift}
                  symbols={keyboardSymbols}
                  onToggleShift={() => setKeyboardShift((s) => !s)}
                  onToggleSymbols={setKeyboardSymbols}
                  onKey={applyVirtualKey}
                  onDone={() => {
                    activeInputRef.current?.blur();
                    setKeyboardMode(null);
                  }}
                />
              )}

              <div className="h-[18px] bg-white dark:bg-[#0B1120] border-t border-slate-200/60 dark:border-slate-800/80 flex items-center justify-center shrink-0">
                <div className="w-24 h-1 rounded-full bg-slate-400/70 dark:bg-slate-600" />
              </div>
            </div>
          </div>
        </div>

        <DeviceScrollNotch scrollViewportRef={scrollViewportRef} scaledH={scaledH} />
      </div>
    </div>
  );
}
