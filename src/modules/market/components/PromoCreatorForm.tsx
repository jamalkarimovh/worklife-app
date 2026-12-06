import { useState, type FormEvent } from 'react';
import { Megaphone } from 'lucide-react';

const BADGE_PRESETS = ['-15% Endirim', 'Pulsuz Çatdırılma', 'Təcili Stok', 'Topdan Qiymət'];

interface PromoCreatorFormProps {
  storeName: string;
  onCreate: (payload: { title: string; badgeText: string; description: string }) => void;
  onCancel: () => void;
}

export function PromoCreatorForm({ storeName, onCreate, onCancel }: PromoCreatorFormProps) {
  const [title, setTitle] = useState('');
  const [badge, setBadge] = useState(BADGE_PRESETS[0]);
  const [desc, setDesc] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Zəhmət olmasa reklam başlığını yazın.');
      return;
    }
    setError(null);
    onCreate({ title: title.trim(), badgeText: badge, description: desc.trim() });
    setTitle('');
    setDesc('');
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="p-3.5 rounded-2xl bg-white dark:bg-[#1E293B] border border-amber-300 dark:border-amber-800 space-y-2.5 shadow-xs"
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
          <Megaphone className="w-3.5 h-3.5 text-amber-500" />
          <span>Yeni Reklam Elanı · {storeName}</span>
        </p>
        <button
          type="button"
          onClick={onCancel}
          className="text-[11px] font-bold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
        >
          Ləğv et
        </button>
      </div>

      <input
        type="text"
        maxLength={90}
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Məs: Bütün LED işıqlara -20% endirim"
        className="w-full min-h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-amber-500"
      />

      <div className="flex flex-wrap gap-1.5">
        {BADGE_PRESETS.map((b) => (
          <button
            key={b}
            type="button"
            onClick={() => setBadge(b)}
            className={`min-h-8 px-2.5 rounded-lg text-[10.5px] font-bold border cursor-pointer ${
              badge === b
                ? 'bg-amber-500 text-slate-950 border-amber-500'
                : 'bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
            }`}
          >
            {b}
          </button>
        ))}
      </div>

      <input
        type="text"
        maxLength={180}
        value={desc}
        onChange={(e) => setDesc(e.target.value)}
        placeholder="Qısa şərt və çatdırılma qeydi..."
        className="w-full min-h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-amber-500"
      />

      {error && (
        <p role="alert" className="text-[11px] font-semibold text-rose-600 dark:text-rose-400">
          {error}
        </p>
      )}

      <button
        type="submit"
        className="w-full min-h-10 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-extrabold cursor-pointer"
      >
        Reklamı Xəritə və Vitrində Paylaş
      </button>
    </form>
  );
}
