import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Camera, Package, X } from 'lucide-react';
import { useI18n } from '../../../core/locales/i18n.tsx';
import type { CustomMarketProduct, ProfessionId } from '../../../services/worklifeStore.ts';
import { PROFESSIONS_LIST } from '../../professions/ProfessionsModule.tsx';

interface ProductCreatorFormProps {
  storeName: string;
  editingProduct?: CustomMarketProduct | null;
  onCreate: (payload: {
    nameAz: string;
    price: number;
    category: ProfessionId;
    photoDataUrl?: string;
    inStock: boolean;
    stockQty?: number;
  }) => void;
  onCancel: () => void;
}

export function ProductCreatorForm({
  storeName,
  editingProduct,
  onCreate,
  onCancel,
}: ProductCreatorFormProps) {
  const { t } = useI18n();
  const [name, setName] = useState(editingProduct?.nameAz ?? '');
  const [price, setPrice] = useState(editingProduct ? String(editingProduct.price) : '');
  const [category, setCategory] = useState<ProfessionId>(
    editingProduct?.category ?? 'electrician'
  );
  const [photoDataUrl, setPhotoDataUrl] = useState<string | undefined>(
    editingProduct?.photoDataUrl
  );
  const [inStock, setInStock] = useState<boolean>(editingProduct?.inStock ?? true);
  const [stockQty, setStockQty] = useState<string>(
    editingProduct?.stockQty !== undefined ? String(editingProduct.stockQty) : ''
  );
  const [error, setError] = useState<string | null>(null);

  const handlePhotoChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setError('Şəkil ölçüsü 2MB-dan böyük olmamalıdır.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhotoDataUrl(reader.result);
        setError(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const numericPrice = Math.round(Number(price));
    if (!name.trim() || !Number.isFinite(numericPrice) || numericPrice <= 0) {
      setError('Məhsul adı və düzgün qiymət daxil edin.');
      return;
    }
    const parsedQty = stockQty.trim() !== '' ? Math.max(0, Math.round(Number(stockQty))) : undefined;
    setError(null);
    onCreate({
      nameAz: name.trim(),
      price: numericPrice,
      category,
      photoDataUrl,
      inStock: parsedQty === 0 ? false : inStock,
      stockQty: Number.isFinite(parsedQty) ? parsedQty : undefined,
    });
    if (!editingProduct) {
      setName('');
      setPrice('');
      setPhotoDataUrl(undefined);
      setStockQty('');
      setInStock(true);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      data-testid="product-creator-form"
      className="p-3.5 rounded-2xl bg-white dark:bg-[#1E293B] border border-teal-300 dark:border-teal-800 space-y-2.5 shadow-xs"
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
          <Package className="w-3.5 h-3.5 text-teal-600" />
          <span>
            {editingProduct ? 'Məhsulu Redaktə Et' : 'Vitrində Yeni Məhsul'} · {storeName}
          </span>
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
        data-testid="product-name-input"
        maxLength={80}
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Məs: Cat6 Mis Kabel (100 metr)"
        className="w-full min-h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-teal-500"
      />

      <div className="grid grid-cols-2 gap-2">
        <input
          type="number"
          data-testid="product-price-input"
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

      <div className="grid grid-cols-2 gap-2 items-center">
        <label className="min-h-9 px-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center gap-2 text-[11px] font-bold text-slate-700 dark:text-slate-200 cursor-pointer">
          <input
            type="checkbox"
            checked={inStock}
            onChange={(e) => setInStock(e.target.checked)}
            className="accent-teal-600"
          />
          <span>{inStock ? 'Stokda var' : 'Stok bitib'}</span>
        </label>
        <input
          type="number"
          min={0}
          max={99999}
          value={stockQty}
          onChange={(e) => setStockQty(e.target.value)}
          placeholder="Say / Stok (opsional)"
          className="min-h-9 px-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none"
        />
      </div>

      <div className="flex items-center gap-2">
        <label className="min-h-9 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer">
          <Camera className="w-3.5 h-3.5 text-teal-600" />
          <span>{photoDataUrl ? 'Şəkli dəyiş' : 'Məhsul şəkli'}</span>
          <input
            type="file"
            accept="image/*"
            onChange={handlePhotoChange}
            className="hidden"
          />
        </label>
        {photoDataUrl && (
          <div className="relative">
            <img
              src={photoDataUrl}
              alt="Məhsul şəkli"
              className="w-10 h-10 rounded-lg object-cover border border-slate-200 dark:border-slate-700"
            />
            <button
              type="button"
              onClick={() => setPhotoDataUrl(undefined)}
              aria-label="Şəkli sil"
              className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-rose-600 text-white flex items-center justify-center cursor-pointer"
            >
              <X className="w-2.5 h-2.5" />
            </button>
          </div>
        )}
      </div>

      {error && (
        <p role="alert" className="text-[11px] font-semibold text-rose-600 dark:text-rose-400">
          {error}
        </p>
      )}

      <button
        type="submit"
        data-testid="submit-product-btn"
        className="w-full min-h-10 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-extrabold cursor-pointer"
      >
        {editingProduct ? 'Dəyişiklikləri Yadda Saxla' : 'Məhsulu Mağaza Kataloquna Əlavə Et'}
      </button>
    </form>
  );
}
