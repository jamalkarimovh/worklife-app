interface VirtualKeyboardProps {
  mode: 'text' | 'numeric';
  shift: boolean;
  symbols: boolean;
  onToggleShift: () => void;
  onToggleSymbols: (val: boolean) => void;
  onKey: (key: string) => void;
  onDone: () => void;
}

const AZ_DIACRITICS = ['ə', 'ı', 'ö', 'ü', 'ç', 'ş', 'ğ'];

export function VirtualKeyboard({
  mode,
  shift,
  symbols,
  onToggleShift,
  onToggleSymbols,
  onKey,
  onDone,
}: VirtualKeyboardProps) {
  return (
    <div
      data-testid="phone-virtual-keyboard"
      onMouseDown={(e) => e.preventDefault()}
      className="bg-slate-200 dark:bg-slate-900 border-t border-slate-300 dark:border-slate-700 px-1.5 py-1.5 space-y-1 shrink-0 select-none relative z-[80]"
    >
      <div className="flex items-center justify-between px-1 pb-0.5">
        <span className="text-[9.5px] font-bold text-slate-600 dark:text-slate-400">
          WorkLife Klaviatura ({mode === 'numeric' ? 'Rəqəm' : 'Mətn · AZ/EN'})
        </span>
        <button
          type="button"
          onClick={onDone}
          className="px-2 py-0.5 rounded bg-teal-600 text-white text-[9.5px] font-extrabold cursor-pointer"
        >
          Tamam
        </button>
      </div>

      {mode === 'numeric' ? (
        <div className="grid grid-cols-3 gap-1">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9', '+', '0', 'BACKSPACE'].map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => onKey(k)}
              className="h-7 rounded-md bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-bold shadow-2xs active:bg-teal-500 active:text-white cursor-pointer"
            >
              {k === 'BACKSPACE' ? '⌫' : k}
            </button>
          ))}
        </div>
      ) : symbols ? (
        <div className="space-y-1">
          {['1234567890', '@._-+/*#?!', '()[]{}:;,'].map((row) => (
            <div key={row} className="flex gap-1 justify-center">
              {row.split('').map((ch) => (
                <button
                  key={ch}
                  type="button"
                  onClick={() => onKey(ch)}
                  className="flex-1 h-7 rounded bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-[11px] font-bold shadow-2xs active:bg-teal-500 active:text-white cursor-pointer"
                >
                  {ch}
                </button>
              ))}
            </div>
          ))}
          <div className="flex gap-1">
            <button
              type="button"
              onClick={() => onToggleSymbols(false)}
              className="w-12 h-7 rounded bg-slate-300 dark:bg-slate-700 text-[10px] font-extrabold text-slate-800 dark:text-slate-100 cursor-pointer"
            >
              ABC
            </button>
            <button
              type="button"
              onClick={() => onKey(' ')}
              className="flex-1 h-7 rounded bg-white dark:bg-slate-800 text-[10px] font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              Boşluq
            </button>
            <button
              type="button"
              onClick={() => onKey('BACKSPACE')}
              className="w-11 h-7 rounded bg-slate-300 dark:bg-slate-700 text-xs font-bold text-slate-900 dark:text-white cursor-pointer"
            >
              ⌫
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-1">
          {/* Azerbaijani special letters strip */}
          <div className="flex gap-1 justify-center">
            {AZ_DIACRITICS.map((ch) => (
              <button
                key={ch}
                type="button"
                onClick={() => onKey(ch)}
                className="flex-1 h-6 rounded bg-slate-100 dark:bg-slate-800/80 text-slate-900 dark:text-slate-100 text-[10.5px] font-bold active:bg-teal-500 active:text-white cursor-pointer"
              >
                {shift ? ch.toUpperCase() : ch}
              </button>
            ))}
          </div>
          {['qwertyuiop', 'asdfghjkl'].map((row) => (
            <div key={row} className="flex gap-1 justify-center">
              {row.split('').map((ch) => (
                <button
                  key={ch}
                  type="button"
                  onClick={() => onKey(ch)}
                  className="flex-1 h-7 rounded bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-[11px] font-bold shadow-2xs active:bg-teal-500 active:text-white cursor-pointer"
                >
                  {shift ? ch.toUpperCase() : ch}
                </button>
              ))}
            </div>
          ))}
          <div className="flex gap-1">
            <button
              type="button"
              onClick={onToggleShift}
              className={`w-9 h-7 rounded text-[11px] font-bold cursor-pointer ${
                shift
                  ? 'bg-teal-600 text-white'
                  : 'bg-slate-300 dark:bg-slate-700 text-slate-800 dark:text-slate-100'
              }`}
            >
              ⇧
            </button>
            {'zxcvbnm'.split('').map((ch) => (
              <button
                key={ch}
                type="button"
                onClick={() => onKey(ch)}
                className="flex-1 h-7 rounded bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-[11px] font-bold shadow-2xs active:bg-teal-500 active:text-white cursor-pointer"
              >
                {shift ? ch.toUpperCase() : ch}
              </button>
            ))}
            <button
              type="button"
              onClick={() => onKey('BACKSPACE')}
              className="w-9 h-7 rounded bg-slate-300 dark:bg-slate-700 text-xs font-bold text-slate-900 dark:text-white cursor-pointer"
            >
              ⌫
            </button>
          </div>
          <div className="flex gap-1">
            <button
              type="button"
              onClick={() => onToggleSymbols(true)}
              className="w-12 h-7 rounded bg-slate-300 dark:bg-slate-700 text-[10px] font-extrabold text-slate-800 dark:text-slate-100 cursor-pointer"
            >
              123/@
            </button>
            <button
              type="button"
              onClick={() => onKey('@')}
              className="w-8 h-7 rounded bg-white dark:bg-slate-800 text-[11px] font-bold text-slate-900 dark:text-white cursor-pointer"
            >
              @
            </button>
            <button
              type="button"
              onClick={() => onKey(' ')}
              className="flex-1 h-7 rounded bg-white dark:bg-slate-800 text-[10px] font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              Boşluq
            </button>
            <button
              type="button"
              onClick={() => onKey('.')}
              className="w-8 h-7 rounded bg-white dark:bg-slate-800 text-[11px] font-bold text-slate-900 dark:text-white cursor-pointer"
            >
              .
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
