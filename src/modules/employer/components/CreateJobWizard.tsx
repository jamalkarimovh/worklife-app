import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { Banknote, Camera, CreditCard, Handshake, ImagePlus, LocateFixed, Lock, MapPin, Trash2, X } from 'lucide-react';
import {
  AZERBAIJAN_REGIONS,
  findNearestAzRegion,
  getActiveCountry,
  type Coordinates,
  type PaymentMethodId,
} from '../../../core/countryConfig.ts';
import {
  clearPersistedDraft,
  loadPersistedDraft,
  savePersistedDraft,
} from '../../../core/draftPersistence.ts';
import { useI18n } from '../../../core/locales/i18n.tsx';
import type { ProfessionId } from '../../../services/worklifeStore.ts';
import { ModalSheet } from '../../../shared/components/ModalSheet.tsx';
import { processUploadedImage } from '../../../shared/utils/imageUpload.ts';
import { PROFESSIONS_LIST } from '../../professions/ProfessionsModule.tsx';
import { getQuickTasksForProfession } from '../constants/quickTasks.ts';
import { useGeolocationAddress } from '../hooks/useGeolocationAddress.ts';

export interface DraftJobPayload {
  professionId: ProfessionId;
  title: string;
  exactAddressNote: string;
  price: number;
  priceNegotiable?: boolean;
  paymentMethod: PaymentMethodId;
  paymentMethods: PaymentMethodId[];
  urgent: boolean;
  photoDataUrl?: string;
}

interface PersistedWizardDraft {
  professionId?: ProfessionId;
  title?: string;
  addressNote?: string;
  price?: string;
  priceNegotiable?: boolean;
  paymentMethods?: PaymentMethodId[];
  urgent?: boolean;
  photoDataUrl?: string;
}

interface CreateJobWizardProps {
  currentCoords: Coordinates;
  defaultProfession: ProfessionId;
  inline?: boolean;
  draftKey?: string;
  onClose: () => void;
  onConfirmAndPublish: (draft: DraftJobPayload, coords: Coordinates) => void;
  onStartBoltMapPick: (draft: DraftJobPayload) => void;
}

const ALLOWED_CREATE_PROFESSIONS: ProfessionId[] = [
  'electrician',
  'plumber',
  'cleaning',
  'construction',
  'it_digital',
];

export function CreateJobWizard({
  currentCoords,
  defaultProfession,
  inline = false,
  draftKey = 'create_job_wizard_default',
  onClose,
  onConfirmAndPublish,
  onStartBoltMapPick,
}: CreateJobWizardProps) {
  const { locale, t } = useI18n();
  const country = getActiveCountry('AZ');
  const savedDraft = loadPersistedDraft<PersistedWizardDraft>(draftKey, {});

  const initialProfession =
    savedDraft.professionId && ALLOWED_CREATE_PROFESSIONS.includes(savedDraft.professionId)
      ? savedDraft.professionId
      : ALLOWED_CREATE_PROFESSIONS.includes(defaultProfession)
        ? defaultProfession
        : 'electrician';

  const [professionId, setProfessionId] = useState<ProfessionId>(initialProfession);
  const allowedProfessionsList = PROFESSIONS_LIST.filter((p) =>
    ALLOWED_CREATE_PROFESSIONS.includes(p.id)
  );
  const [title, setTitle] = useState(savedDraft.title ?? '');
  const [addressNote, setAddressNote] = useState(savedDraft.addressNote ?? '');
  const [resolvedCoords, setResolvedCoords] = useState<Coordinates>(currentCoords);
  const [selectedRegionId, setSelectedRegionId] = useState<string>(() => findNearestAzRegion(currentCoords).id);
  const [sharedCurrentLocation, setSharedCurrentLocation] = useState(false);
  const [price, setPrice] = useState(savedDraft.price ?? '50');
  const [priceNegotiable, setPriceNegotiable] = useState(savedDraft.priceNegotiable ?? false);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethodId[]>(
    savedDraft.paymentMethods && savedDraft.paymentMethods.length > 0
      ? savedDraft.paymentMethods
      : ['card', 'cash']
  );
  const [urgent, setUrgent] = useState(savedDraft.urgent ?? false);
  const [photoDataUrl, setPhotoDataUrl] = useState<string | undefined>(savedDraft.photoDataUrl);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    savePersistedDraft<PersistedWizardDraft>(draftKey, {
      professionId,
      title,
      addressNote,
      price,
      priceNegotiable,
      paymentMethods,
      urgent,
      photoDataUrl,
    });
  }, [draftKey, professionId, title, addressNote, price, priceNegotiable, paymentMethods, urgent, photoDataUrl]);

  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);

  const { locating, gpsError, resolveCurrentAddress, cancelPending } =
    useGeolocationAddress(currentCoords);

  const togglePaymentMethod = (method: PaymentMethodId) => {
    setPaymentMethods((prev) => {
      if (prev.includes(method)) {
        return prev.length > 1 ? prev.filter((m) => m !== method) : prev;
      }
      return [...prev, method];
    });
  };

  const handlePhotoSelected = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setFormError(null);
    const res = await processUploadedImage(file, { maxDimension: 960, quality: 0.78 });
    if (!res.ok || !res.dataUrl) {
      setFormError(res.error || 'Şəkil yüklənə bilmədi.');
      return;
    }
    setPhotoDataUrl(res.dataUrl);
  };

  const handleShareCurrentAddress = () => {
    setFormError(null);
    resolveCurrentAddress((coords, label) => {
      setResolvedCoords(coords);
      setAddressNote(label);
      setSharedCurrentLocation(true);
    });
  };

  const quickTasks = getQuickTasksForProfession(professionId, locale);

  const buildDraft = (): DraftJobPayload | null => {
    const numericPrice = priceNegotiable ? 0 : Math.round(Number(price));
    if (!priceNegotiable && (!Number.isFinite(numericPrice) || numericPrice < 10)) {
      setFormError(`Qiymət ən azı 10 ${country.currencySymbol} olmalıdır.`);
      return null;
    }
    setFormError(null);
    const chosenTitle = title.trim() || quickTasks[0];
    const nearestReg = findNearestAzRegion(resolvedCoords);
    return {
      professionId,
      title: chosenTitle,
      exactAddressNote: addressNote.trim() || `Mövcud ünvan (${nearestReg.nameAz}, Azərbaycan)`,
      price: numericPrice,
      priceNegotiable,
      paymentMethod: paymentMethods[0] ?? 'card',
      paymentMethods,
      urgent,
      photoDataUrl,
    };
  };

  const handlePublishConfirm = () => {
    const draft = buildDraft();
    if (!draft) return;
    clearPersistedDraft(draftKey);
    onConfirmAndPublish(draft, resolvedCoords);
  };

  const formContent = (
    <div className="space-y-3.5">
      {formError && (
        <div
          role="alert"
          className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-[11px] font-semibold text-rose-700 dark:text-rose-300"
        >
          {formError}
        </div>
      )}

        {/* 1. Profession Selection (5 core professions + coming soon) */}
        <div className="space-y-1.5">
          <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
            1. Peşə seçimi
          </p>
          <div className="grid grid-cols-2 gap-1.5" data-testid="create-job-professions-grid">
            {allowedProfessionsList.map((p) => {
              const active = professionId === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  data-testid={`create-job-prof-${p.id}`}
                  onClick={() => setProfessionId(p.id)}
                  className={`min-h-10 px-2 py-2 rounded-xl border text-[11px] font-bold text-center truncate cursor-pointer shadow-none transition-colors ${
                    active
                      ? 'bg-teal-600 text-white border-teal-600'
                      : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {t(p.titleKey)}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            disabled
            data-testid="other-professions-soon-btn"
            className="w-full min-h-9 px-3 py-2 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-100/80 dark:bg-slate-900/60 text-[11px] font-bold text-slate-500 dark:text-slate-400 inline-flex items-center justify-center gap-1.5 shadow-none cursor-not-allowed"
          >
            <Lock className="w-3.5 h-3.5 shrink-0" />
            <span>{t('emp.otherProfessionsSoon')}</span>
          </button>
        </div>

        {/* 2. Task description & quick presets */}
        <div className="space-y-1.5">
          <label
            htmlFor="create-job-title"
            className="text-[11px] font-bold text-slate-500 dark:text-slate-400"
          >
            2. {t('emp.jobTitleLabel')}
          </label>
          <div className="flex flex-wrap gap-1.5">
            {quickTasks.map((qt) => (
              <button
                key={qt}
                type="button"
                onClick={() => setTitle(qt)}
                className={`min-h-9 px-2.5 py-1 rounded-full text-[10.5px] font-semibold border cursor-pointer shadow-none transition-colors ${
                  title === qt
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                }`}
              >
                {qt}
              </button>
            ))}
          </div>
          <textarea
            id="create-job-title"
            rows={3}
            maxLength={400}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={t('emp.jobTitlePlaceholder')}
            className="w-full min-h-24 p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-teal-500"
          />
        </div>

        {/* 3. Optional Photo Attachment */}
        <div className="space-y-1.5">
          <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
            3. Şəkil əlavə et (istəyə bağlı)
          </p>
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            capture="environment"
            className="hidden"
            onChange={(e) => void handlePhotoSelected(e)}
          />
          <input
            ref={galleryInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => void handlePhotoSelected(e)}
          />
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => cameraInputRef.current?.click()}
              className="min-h-9 px-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-teal-500 text-slate-700 dark:text-slate-200 text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5 text-teal-600" />
              <span>Şəkil çək</span>
            </button>
            <button
              type="button"
              onClick={() => galleryInputRef.current?.click()}
              className="min-h-9 px-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-indigo-500 text-slate-700 dark:text-slate-200 text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <ImagePlus className="w-3.5 h-3.5 text-indigo-500" />
              <span>Qalereyadan seç</span>
            </button>
          </div>
          {photoDataUrl && (
            <div className="relative rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700">
              <img src={photoDataUrl} alt="İş şəkli" className="w-full h-24 object-cover" />
              <button
                type="button"
                aria-label="Şəkli sil"
                onClick={() => setPhotoDataUrl(undefined)}
                className="absolute top-1.5 right-1.5 w-8 h-8 rounded-full bg-slate-900/80 text-white flex items-center justify-center cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* 4. Address & Geolocation (All Azerbaijan Regions) */}
        <div className="space-y-1.5">
          <label
            htmlFor="create-job-address"
            className="text-[11px] font-bold text-slate-500 dark:text-slate-400"
          >
            4. {t('emp.addressLabel')}
          </label>
          <select
            aria-label={t('emp.regionSelectLabel')}
            data-testid="create-job-region-select"
            value={selectedRegionId}
            onChange={(e) => {
              const region = AZERBAIJAN_REGIONS.find((r) => r.id === e.target.value);
              if (!region) return;
              setSelectedRegionId(region.id);
              setResolvedCoords(region.coords);
              if (!addressNote.trim() || AZERBAIJAN_REGIONS.some((r) => addressNote.startsWith(r.nameAz))) {
                setAddressNote(`${region.nameAz}, Azərbaycan`);
              }
            }}
            className="w-full min-h-9 px-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-teal-500"
          >
            {AZERBAIJAN_REGIONS.map((reg) => (
              <option key={reg.id} value={reg.id}>
                {reg.nameAz} ({reg.coords.lat.toFixed(2)}, {reg.coords.lng.toFixed(2)})
              </option>
            ))}
          </select>
          <input
            id="create-job-address"
            type="text"
            maxLength={180}
            value={addressNote}
            onChange={(e) => {
              cancelPending();
              setAddressNote(e.target.value);
              setSharedCurrentLocation(false);
            }}
            placeholder={t('emp.addressPlaceholder')}
            className="w-full min-h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-teal-500"
          />

          {gpsError && (
            <p className="text-[10.5px] font-semibold text-amber-700 dark:text-amber-300">
              {gpsError}
            </p>
          )}

          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              data-testid="current-location-btn"
              onClick={handleShareCurrentAddress}
              className={`min-h-9 px-2.5 rounded-xl border text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                sharedCurrentLocation
                  ? 'bg-emerald-600 text-white border-emerald-600'
                  : 'bg-teal-50 dark:bg-teal-950/50 border-teal-200 dark:border-teal-800 text-teal-700 dark:text-teal-300'
              }`}
            >
              <LocateFixed className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{locating ? 'Axtarılır...' : 'Hazırki konum'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                const draft = buildDraft();
                if (draft) onStartBoltMapPick(draft);
              }}
              className="min-h-9 px-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <MapPin className="w-3.5 h-3.5 shrink-0" />
              <span>Xəritədən seç</span>
            </button>
          </div>
        </div>

        {/* 5. Price & Negotiable side-by-side (50% + 50% on 1 row) + 2 Payments + Coming Soon */}
        <div className="space-y-2.5">
          <label
            htmlFor="create-job-price"
            className="block text-[11px] font-bold text-slate-500 dark:text-slate-400"
          >
            5. {t('emp.priceLabel')} ({country.currencySymbol})
          </label>
          <div
            data-testid="price-negotiable-row"
            className="grid grid-cols-2 gap-2 items-center"
          >
            {priceNegotiable ? (
              <div
                data-testid="price-negotiable-active-badge"
                className="min-h-9 px-2.5 rounded-xl bg-teal-50 dark:bg-teal-950/40 border border-teal-300 dark:border-teal-700 text-teal-800 dark:text-teal-200 text-[11px] font-extrabold flex items-center justify-center truncate"
              >
                <span>{t('emp.priceNegotiable')}</span>
              </div>
            ) : (
              <div className="relative">
                <input
                  id="create-job-price"
                  type="number"
                  min={10}
                  max={50000}
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className="w-full min-h-9 px-2.5 pr-7 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-teal-500"
                />
                <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[11px] font-bold text-slate-400">
                  {country.currencySymbol}
                </span>
              </div>
            )}
            <button
              type="button"
              data-testid="price-negotiable-btn"
              aria-pressed={priceNegotiable}
              onClick={() => {
                setFormError(null);
                setPriceNegotiable((v) => !v);
              }}
              className={`min-h-9 px-2 rounded-xl text-[11px] font-extrabold border inline-flex items-center justify-center gap-1 shadow-none cursor-pointer transition-colors ${
                priceNegotiable
                  ? 'bg-teal-600 text-white border-teal-600'
                  : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-teal-500'
              }`}
            >
              <Handshake className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{t('emp.priceNegotiable')}</span>
            </button>
          </div>

          <div className="space-y-1.5">
            <span className="text-[10.5px] font-bold text-slate-500 dark:text-slate-400">
              {t('emp.paymentLabel')}
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                data-testid="payment-method-card"
                onClick={() => togglePaymentMethod('card')}
                className={`min-h-9 rounded-xl text-[11px] font-bold border flex items-center justify-center gap-1 shadow-none cursor-pointer ${
                  paymentMethods.includes('card')
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                }`}
              >
                <CreditCard className="w-3.5 h-3.5" />
                <span>Kart</span>
              </button>
              <button
                type="button"
                data-testid="payment-method-cash"
                onClick={() => togglePaymentMethod('cash')}
                className={`min-h-9 rounded-xl text-[11px] font-bold border flex items-center justify-center gap-1 shadow-none cursor-pointer ${
                  paymentMethods.includes('cash')
                    ? 'bg-teal-600 text-white border-teal-600'
                    : 'bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                }`}
              >
                <Banknote className="w-3.5 h-3.5" />
                <span>Nağd</span>
              </button>
            </div>
            <button
              type="button"
              disabled
              data-testid="payment-methods-soon-btn"
              className="w-full min-h-9 px-3 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-100/80 dark:bg-slate-900/60 text-[11px] font-bold text-slate-500 dark:text-slate-400 inline-flex items-center justify-center gap-1.5 shadow-none cursor-not-allowed"
            >
              <Lock className="w-3.5 h-3.5 shrink-0" />
              <span>{t('emp.morePaymentsSoon')}</span>
            </button>
          </div>

          <label className="flex items-center gap-2 pt-1 cursor-pointer">
            <input
              type="checkbox"
              checked={urgent}
              onChange={(e) => setUrgent(e.target.checked)}
              className="rounded border-slate-300 text-rose-600 focus:ring-rose-500"
            />
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              {t('emp.urgentLabel')}
            </span>
          </label>
        </div>
      </div>
  );

  if (inline) {
    return (
      <div
        data-testid="inline-create-job-wizard"
        className="mx-3 p-3.5 rounded-2xl bg-white dark:bg-[#1E293B] border-2 border-indigo-400 dark:border-indigo-700 space-y-3"
      >
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-800">
          <h3 className="font-display text-sm font-extrabold text-slate-900 dark:text-white">
            {t('emp.createTitle')}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('common.close')}
            className="min-w-9 min-h-9 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center shadow-none cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {formContent}

        <button
          type="button"
          data-testid="publish-job-confirm-btn"
          onClick={handlePublishConfirm}
          className="w-full min-h-11 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-extrabold shadow-none cursor-pointer"
        >
          {t('emp.confirmAndPublishBtn')}
        </button>
      </div>
    );
  }

  return (
    <ModalSheet
      title={t('emp.createTitle')}
      closeLabel={t('common.close')}
      onClose={onClose}
      footer={
        <button
          type="button"
          data-testid="publish-job-confirm-btn"
          onClick={handlePublishConfirm}
          className="w-full min-h-11 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-extrabold shadow-none cursor-pointer"
        >
          {t('emp.confirmAndPublishBtn')}
        </button>
      }
    >
      {formContent}
    </ModalSheet>
  );
}
