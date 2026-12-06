import { useState, type FormEvent } from 'react';
import { Package } from 'lucide-react';
import { useI18n } from '../../../core/locales/i18n.tsx';
import type { ProfessionId } from '../../../services/worklifeStore.ts';
import { PROFESSIONS_LIST } from '../../professions/ProfessionsModule.tsx';

interface ProductCreatorFormProps {
  storeName: string;
  onCreate: (payload: { nameAz: string; price: number; category: ProfessionId }) => void;
  onCancel: () => void;
}

export function ProductCreatorForm({ storeName, onCreate, onCancel }: ProductCreatorFormProps) {
  const { t } = useI18n();
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [category, setCategory] = useState<ProfessionId>('electrician');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const numericPrice = Math.round(Number(price));
    if (!name.trim() || !Number.isFinite(numericPrice) || numericPrice <= 0) {
      setError('Məhsul adı və düzgün qiymət daxil edin.');
      return;
    }
    setError(null);
    onCreate({ nameAz: name.trim(), price: numericPrice, category });
    setName('');
    setPrice('');
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="p-3.5 rounded-2xl bg-white dark:bg-[#1E293B] border border-teal-300 dark:border-teal-800 space-y-2.5 shadow-xs"
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
          <Package className="w-3.5 h-3.5 text-teal-600" />
          <span>Vitrində Yeni Məhsul · {storeName}</span>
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
        maxLength={80}
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Məs: Cat6 Mis Kabel (100 metr)"
        className="w-full min-h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-teal-500"
      />

      <div className="grid grid-cols-2 gap-2">
        <input
          type="number"
          min={1}
          max={50000}
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          placeholder="Qiymət (₼)"
          className="min-h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-teal-500"
        />
        <select
          aria-label="Kateqoriya"
          value={category}
          onChange={(e) => setCategory(e.target.value as ProfessionId)}
          className="min-h-10 px-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-teal-500"
        >
          {PROFESSIONS_LIST.map((p) => (
            <option key={p.id} value={p.id}>
              {t(p.titleKey)}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <p role="alert" className="text-[11px] font-semibold text-rose-600 dark:text-rose-400">
          {error}
        </p>
      )}

      <button
        type="submit"
        className="w-full min-h-10 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-extrabold cursor-pointer"
      >
        Məhsulu Mağaza Kataloquna Əlavə Et
      </button>
    </form>
  );
}
