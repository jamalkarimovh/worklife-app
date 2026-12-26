import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { Camera, Car, CheckCircle2, KeyRound, Pencil, Upload, User } from 'lucide-react';
import type { PortalId } from '../../../core/countryConfig.ts';
import { useI18n } from '../../../core/locales/i18n.tsx';
import { isSafeImageUrl, type PublicUserAccount } from '../../../core/security.ts';
import {
  MARKET_PRODUCT_CATEGORIES,
  WORKER_SKILL_OPTIONS,
  getMarketCategoryLabel,
  getWorkerSkillLabel,
} from '../../../core/registrationCatalogs.ts';
import { processUploadedImage } from '../../../shared/utils/imageUpload.ts';
import { formatAz7Digits } from '../../auth/utils/authValidation.ts';

export const AZ_MOBILE_OPERATORS = ['050', '051', '055', '070', '077', '099', '010', '060'] as const;

export function parseAzPhoneParts(raw: string): { operator: string; localNumber: string } {
  let digits = (raw || '').replace(/\D/g, '');
  if (digits.startsWith('994') && digits.length > 3) {
    digits = digits.slice(3);
  }
  for (const op of AZ_MOBILE_OPERATORS) {
    const shortOp = op.slice(1);
    if (digits.startsWith(op)) {
      return { operator: op, localNumber: digits.slice(op.length) };
    }
    if (digits.startsWith(shortOp) && digits.length >= shortOp.length + 1) {
      return { operator: op, localNumber: digits.slice(shortOp.length) };
    }
  }
  return { operator: '050', localNumber: digits };
}

export function composeAzPhone(operator: string, localNumber: string): string {
  const cleanDigits = localNumber.replace(/\D/g, '').slice(0, 10);
  if (!cleanDigits) return '';
  const shortOp = operator.replace(/^0/, '');
  return `+994 ${shortOp} ${cleanDigits}`;
}

interface PersonalDetailsFormProps {
  account: PublicUserAccount;
  activePortal: PortalId;
  contactPhone: string;
  whatsappPhone: string;
  whatsappBusinessPhone?: string;
  email: string;
  copiedId?: boolean;
  onCopyIdCode?: () => void;
  onShowToast: (msg: string) => void;
  onChangePassword?: (currentPassword: string, newPassword: string) => Promise<{ ok: boolean; error?: string }>;
  onSave: (payload: {
    displayName: string;
    phone: string;
    whatsapp: string;
    whatsappBusiness?: string;
    email: string;
    avatarUrl?: string;
    vehicleBrand: string;
    vehicleColor: string;
    vehiclePlate: string;
    vehiclePhotoUrl: string;
    marketName: string;
    marketAddress: string;
    marketHours: string;
    marketCategories?: string[];
    cityAddress?: string;
    workerProfession?: string;
    workerSkills?: string[];
    workerExperienceYears?: string;
    workerBio?: string;
  }) => { ok: boolean; error?: string };
  onRegisterPickers?: (pickers: { openGallery: () => void; openCamera: () => void }) => void;
  initialEditing?: boolean;
}

export function PersonalDetailsForm({
  account,
  activePortal,
  contactPhone,
  whatsappPhone,
  whatsappBusinessPhone = '',
  email,
  onShowToast,
  onChangePassword,
  onSave,
  onRegisterPickers,
  initialEditing = false,
}: PersonalDetailsFormProps) {
  const { t } = useI18n();
  const [isEditingPersonal, setIsEditingPersonal] = useState(initialEditing);

  const initialPhoneParts = parseAzPhoneParts(contactPhone);
  const initialWaParts = parseAzPhoneParts(whatsappPhone);
  const initialWaBizParts = parseAzPhoneParts(whatsappBusinessPhone);

  const [nameDraft, setNameDraft] = useState(account.displayName);
  const [phoneOperator, setPhoneOperator] = useState(initialPhoneParts.operator);
  const [phoneLocalDraft, setPhoneLocalDraft] = useState(initialPhoneParts.localNumber);
  const [hasSeparateWhatsapp, setHasSeparateWhatsapp] = useState(Boolean(whatsappPhone));
  const [waOperator, setWaOperator] = useState(initialWaParts.operator);
  const [waLocalDraft, setWaLocalDraft] = useState(initialWaParts.localNumber);
  const [waBizOperator, setWaBizOperator] = useState(initialWaBizParts.operator);
  const [waBizLocalDraft, setWaBizLocalDraft] = useState(
    initialWaBizParts.localNumber ? formatAz7Digits(initialWaBizParts.localNumber) : ''
  );
  const [emailDraft, setEmailDraft] = useState(email);
  const [avatarDraft, setAvatarDraft] = useState(account.avatarUrl ?? '');

  const [vehicleBrandDraft, setVehicleBrandDraft] = useState(account.vehicleBrand ?? '');
  const [vehicleColorDraft, setVehicleColorDraft] = useState(account.vehicleColor ?? '');
  const [vehiclePlateDraft, setVehiclePlateDraft] = useState(account.vehiclePlate ?? '');
  const [vehiclePhotoDraft, setVehiclePhotoDraft] = useState(account.vehiclePhotoUrl ?? '');

  const [marketNameDraft, setMarketNameDraft] = useState(account.marketName ?? '');
  const [marketAddressDraft, setMarketAddressDraft] = useState(account.marketAddress ?? '');
  const [marketHoursDraft, setMarketHoursDraft] = useState(account.marketHours ?? '');
  const [marketCategoriesDraft, setMarketCategoriesDraft] = useState<string[]>(
    account.marketCategories ?? []
  );
  const [cityAddressDraft, setCityAddressDraft] = useState(account.cityAddress ?? '');
  const [workerProfessionDraft] = useState(account.workerProfession ?? 'electrician');
  const [workerSkillsDraft, setWorkerSkillsDraft] = useState<string[]>(account.workerSkills ?? []);
  const [workerExpDraft, setWorkerExpDraft] = useState(account.workerExperienceYears ?? '');
  const [workerBioDraft, setWorkerBioDraft] = useState(account.workerBio ?? '');
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);

  const [showPasswordCard, setShowPasswordCard] = useState(false);
  const [currentPwd, setCurrentPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [pwdFeedback, setPwdFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const galleryRef = useRef<HTMLInputElement | null>(null);
  const cameraRef = useRef<HTMLInputElement | null>(null);
  const vehiclePhotoRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    onRegisterPickers?.({
      openGallery: () => galleryRef.current?.click(),
      openCamera: () => cameraRef.current?.click(),
    });
  }, [onRegisterPickers]);

  const buildPhoneString = () => composeAzPhone(phoneOperator, phoneLocalDraft) || contactPhone;
  const buildWhatsappString = () =>
    hasSeparateWhatsapp ? composeAzPhone(waOperator, waLocalDraft) : '';
  const buildWhatsappBusinessString = () => {
    const digits = waBizLocalDraft.replace(/\D/g, '');
    const shortOp = waBizOperator.replace(/^0/, '');
    return digits.length > 0 ? `+994 ${shortOp} ${formatAz7Digits(digits)}` : '';
  };

  const buildPayload = (avatarOverride?: string) => ({
    displayName: nameDraft,
    phone: buildPhoneString(),
    whatsapp: buildWhatsappString(),
    whatsappBusiness: buildWhatsappBusinessString(),
    email: emailDraft,
    avatarUrl: (avatarOverride ?? avatarDraft) || undefined,
    vehicleBrand: vehicleBrandDraft,
    vehicleColor: vehicleColorDraft,
    vehiclePlate: vehiclePlateDraft,
    vehiclePhotoUrl: vehiclePhotoDraft,
    marketName: marketNameDraft,
    marketAddress: marketAddressDraft,
    marketHours: marketHoursDraft,
    marketCategories: marketCategoriesDraft,
    cityAddress: cityAddressDraft,
    workerProfession: workerProfessionDraft,
    workerSkills: workerSkillsDraft,
    workerExperienceYears: workerExpDraft,
    workerBio: workerBioDraft,
  });

  const handleUpload = async (
    e: ChangeEvent<HTMLInputElement>,
    onLoaded: (dataUrl: string) => void
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const res = await processUploadedImage(file, { maxDimension: 720, quality: 0.78 });
    if (!res.ok || !res.dataUrl) {
      onShowToast(res.error || 'Şəkil yüklənə bilmədi.');
      return;
    }
    onLoaded(res.dataUrl);
  };

  const handleSave = (): boolean => {
    if (activePortal === 'delivery' && !vehiclePhotoDraft) {
      setSaveFeedback(t('profile.vehiclePhotoRequired'));
      onShowToast(t('profile.vehiclePhotoRequired'));
      return false;
    }

    const res = onSave(buildPayload());

    if (!res.ok) {
      setSaveFeedback(res.error || 'Yadda saxlamaq mümkün olmadı.');
      onShowToast(res.error || 'Yadda saxlamaq mümkün olmadı.');
      return false;
    }

    setSaveFeedback('Məlumatlar yadda saxlanıldı və bütün rollara sinxronlaşdırıldı!');
    onShowToast('Məlumatlar yadda saxlanıldı!');
    setIsEditingPersonal(false);
    return true;
  };

  const handleToggleEdit = () => {
    if (isEditingPersonal) {
      handleSave();
    } else {
      setSaveFeedback(null);
      setIsEditingPersonal(true);
    }
  };

  const displayedPhone = composeAzPhone(phoneOperator, phoneLocalDraft) || contactPhone || 'Qeyd edilməyib';
  const displayedWhatsapp = hasSeparateWhatsapp
    ? composeAzPhone(waOperator, waLocalDraft) || whatsappPhone || 'Qeyd edilməyib'
    : displayedPhone;
  const displayedWhatsappBusiness = buildWhatsappBusinessString() || whatsappBusinessPhone || 'Qeyd edilməyib';

  return (
    <div
      data-testid="personal-details-card"
      className="p-3.5 rounded-2xl bg-white dark:bg-[#111A2B] border border-slate-200/90 dark:border-slate-800 space-y-2.5"
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
          Şəxsi Məlumatlar
        </p>
        <button
          type="button"
          data-testid="personal-details-edit-btn"
          onClick={handleToggleEdit}
          className="min-h-7 px-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
        >
          <Pencil className="w-3 h-3" />
          <span>{isEditingPersonal ? t('profile.doneBtn') : t('profile.editBtn')}</span>
        </button>
      </div>

      {/* Hidden Photo Inputs */}
      <input
        ref={galleryRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) =>
          void handleUpload(e, (dataUrl) => {
            setAvatarDraft(dataUrl);
            onSave(buildPayload(dataUrl));
            onShowToast('Profil şəkli yeniləndi!');
          })
        }
      />
      <input
        ref={cameraRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        capture="environment"
        className="hidden"
        onChange={(e) =>
          void handleUpload(e, (dataUrl) => {
            setAvatarDraft(dataUrl);
            onSave(buildPayload(dataUrl));
            onShowToast('Profil şəkli kamera ilə yeniləndi!');
          })
        }
      />

      {/* Mandatory Profile Photo + Vehicle Photo */}
      <div className="space-y-1.5">
        <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden shrink-0 border border-slate-300 dark:border-slate-700 flex items-center justify-center">
              {isSafeImageUrl(avatarDraft) ? (
                <img src={avatarDraft} alt="Profil" className="w-full h-full object-cover" />
              ) : (
                <User className="w-5 h-5 text-slate-400" />
              )}
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-extrabold text-slate-900 dark:text-white">
                Profil Şəkli (Məcburi)
              </p>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                Bütün rollarda görünür
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => galleryRef.current?.click()}
            className="min-h-8 px-2.5 rounded-lg bg-teal-600 text-white text-[10.5px] font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer"
          >
            <Upload className="w-3 h-3" />
            <span>Dəyiş</span>
          </button>
        </div>

        {activePortal === 'delivery' && (
          <div className="p-2.5 rounded-xl bg-sky-50/70 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-10 h-10 rounded-lg bg-white dark:bg-slate-800 overflow-hidden shrink-0 border border-sky-300 dark:border-sky-700 flex items-center justify-center">
                {isSafeImageUrl(vehiclePhotoDraft) ? (
                  <img
                    src={vehiclePhotoDraft}
                    alt="Maşın"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <Car className="w-5 h-5 text-sky-500" />
                )}
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-extrabold text-sky-900 dark:text-sky-200">
                  Avtomobil Şəkli (Məcburi)
                </p>
                <p className="text-[10px] text-sky-700 dark:text-sky-400 truncate">
                  Market və Usta sifarişi zamanı görünür
                </p>
              </div>
            </div>
            <input
              ref={vehiclePhotoRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) =>
                void handleUpload(e, (url) => {
                  setVehiclePhotoDraft(url);
                  onSave({ ...buildPayload(), vehiclePhotoUrl: url });
                  onShowToast('Avtomobil şəkli əlavə edildi');
                })
              }
            />
            <button
              type="button"
              onClick={() => vehiclePhotoRef.current?.click()}
              className="min-h-8 px-2.5 rounded-lg bg-sky-600 text-white text-[10.5px] font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer"
            >
              <Camera className="w-3 h-3" />
              <span>Yüklə</span>
            </button>
          </div>
        )}
      </div>

      {/* Unified View vs Edit mode for ALL Personal + Category fields */}
      {!isEditingPersonal ? (
        <div
          data-testid="personal-details-readonly-list"
          className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300"
        >
          <p>
            <span className="font-bold text-slate-500">Ad və Soyad:</span> {nameDraft || account.displayName}
          </p>
          <p>
            <span className="font-bold text-slate-500">Telefon:</span> {displayedPhone}
          </p>
          <p>
            <span className="font-bold text-slate-500">WhatsApp:</span> {displayedWhatsapp}
          </p>
          <p data-testid="profile-readonly-whatsapp-business">
            <span className="font-bold text-slate-500">WhatsApp Business:</span> {displayedWhatsappBusiness}
          </p>
          <p>
            <span className="font-bold text-slate-500">E-poçt:</span> {emailDraft || email || 'Qeyd edilməyib'}
          </p>

          {activePortal === 'employer' && (
            <>
              <p data-testid="profile-readonly-city">
                <span className="font-bold text-slate-500">Şəhər / Ünvan:</span>{' '}
                {cityAddressDraft || 'Qeyd edilməyib'}
              </p>
              <p data-testid="profile-readonly-note">
                <span className="font-bold text-slate-500">Əlavə qeyd:</span>{' '}
                {workerBioDraft || 'Qeyd edilməyib'}
              </p>
            </>
          )}

          {activePortal === 'worker' && (
            <>
              <div data-testid="profile-readonly-worker-skills" className="space-y-1">
                <span className="font-bold text-slate-500">Bacarıqlar / İşlər:</span>{' '}
                {workerSkillsDraft.length > 0 ? (
                  <div className="flex flex-wrap gap-1 pt-0.5">
                    {workerSkillsDraft.map((id) => (
                      <span
                        key={id}
                        className="px-2 py-0.5 rounded-full bg-teal-50 dark:bg-teal-950/60 border border-teal-300 dark:border-teal-700 text-teal-800 dark:text-teal-200 text-[10.5px] font-bold"
                      >
                        {getWorkerSkillLabel(id)}
                      </span>
                    ))}
                  </div>
                ) : (
                  <span>Qeyd edilməyib</span>
                )}
              </div>
              <p data-testid="profile-readonly-experience">
                <span className="font-bold text-slate-500">İş təcrübəsi:</span>{' '}
                {workerExpDraft || 'Qeyd edilməyib'}
              </p>
              <p data-testid="profile-readonly-city">
                <span className="font-bold text-slate-500">Xidmət ərazisi:</span>{' '}
                {cityAddressDraft || 'Qeyd edilməyib'}
              </p>
              <p data-testid="profile-readonly-note">
                <span className="font-bold text-slate-500">Haqqında qeyd:</span>{' '}
                {workerBioDraft || 'Qeyd edilməyib'}
              </p>
            </>
          )}

          {activePortal === 'market' && (
            <>
              <p data-testid="profile-readonly-market-name">
                <span className="font-bold text-slate-500">Market adı:</span>{' '}
                {marketNameDraft || 'Qeyd edilməyib'}
              </p>
              <div data-testid="profile-readonly-market-categories" className="space-y-1">
                <span className="font-bold text-slate-500">Satılan mal növləri:</span>{' '}
                {marketCategoriesDraft.length > 0 ? (
                  <div className="flex flex-wrap gap-1 pt-0.5">
                    {marketCategoriesDraft.map((id) => (
                      <span
                        key={id}
                        className="px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-200 text-[10.5px] font-bold"
                      >
                        {getMarketCategoryLabel(id)}
                      </span>
                    ))}
                  </div>
                ) : (
                  <span>Qeyd edilməyib</span>
                )}
              </div>
              <p data-testid="profile-readonly-market-address">
                <span className="font-bold text-slate-500">Market ünvanı:</span>{' '}
                {marketAddressDraft || 'Qeyd edilməyib'}
              </p>
              <p data-testid="profile-readonly-market-hours">
                <span className="font-bold text-slate-500">İş saatları:</span>{' '}
                {marketHoursDraft || 'Qeyd edilməyib'}
              </p>
            </>
          )}

          {activePortal === 'delivery' && (
            <>
              <p data-testid="profile-readonly-vehicle-brand">
                <span className="font-bold text-slate-500">Avtomobil markası:</span>{' '}
                {vehicleBrandDraft || 'Qeyd edilməyib'}
              </p>
              <p data-testid="profile-readonly-vehicle-color">
                <span className="font-bold text-slate-500">Avtomobil rəngi:</span>{' '}
                {vehicleColorDraft || 'Qeyd edilməyib'}
              </p>
              <p data-testid="profile-readonly-vehicle-plate">
                <span className="font-bold text-slate-500">Dövlət nömrə nişanı:</span>{' '}
                {vehiclePlateDraft || 'Qeyd edilməyib'}
              </p>
            </>
          )}
        </div>
      ) : (
        <div data-testid="personal-details-edit-fields" className="space-y-2.5">
          <div className="space-y-1">
            <label htmlFor="prof-name" className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
              Ad və Soyad
            </label>
            <input
              id="prof-name"
              type="text"
              value={nameDraft}
              onChange={(e) => setNameDraft(e.target.value)}
              className="w-full min-h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-teal-500"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="prof-phone" className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
              Əlaqə nömrəsi
            </label>
            <div className="flex items-center gap-1.5">
              <select
                data-testid="prof-phone-operator"
                aria-label="Operator seçimi"
                value={phoneOperator}
                onChange={(e) => setPhoneOperator(e.target.value)}
                className="min-h-10 px-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-teal-500 shrink-0"
              >
                {AZ_MOBILE_OPERATORS.map((op) => (
                  <option key={op} value={op}>
                    +994 {op}
                  </option>
                ))}
              </select>
              <input
                id="prof-phone"
                data-testid="prof-phone-input"
                type="tel"
                inputMode="numeric"
                maxLength={9}
                value={phoneLocalDraft}
                onChange={(e) => setPhoneLocalDraft(formatAz7Digits(e.target.value))}
                placeholder="XXX XX XX"
                className="flex-1 min-w-0 min-h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-teal-500"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 cursor-pointer pt-0.5">
            <input
              type="checkbox"
              checked={hasSeparateWhatsapp}
              onChange={(e) => {
                const checked = e.target.checked;
                setHasSeparateWhatsapp(checked);
                if (!checked) setWaLocalDraft('');
              }}
              className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
            />
            <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
              WhatsApp nömrəm əlaqə nömrəmdən fərqlidir
            </span>
          </label>

          {hasSeparateWhatsapp && (
            <div className="space-y-1">
              <label htmlFor="prof-wa" className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                WhatsApp nömrəsi
              </label>
              <div className="flex items-center gap-1.5">
                <select
                  data-testid="prof-wa-operator"
                  aria-label="WhatsApp operator seçimi"
                  value={waOperator}
                  onChange={(e) => setWaOperator(e.target.value)}
                  className="min-h-10 px-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-teal-500 shrink-0"
                >
                  {AZ_MOBILE_OPERATORS.map((op) => (
                    <option key={op} value={op}>
                      +994 {op}
                    </option>
                  ))}
                </select>
                <input
                  id="prof-wa"
                  type="tel"
                  inputMode="numeric"
                  maxLength={9}
                  value={waLocalDraft}
                  onChange={(e) => setWaLocalDraft(formatAz7Digits(e.target.value))}
                  placeholder="XXX XX XX"
                  className="flex-1 min-w-0 min-h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-teal-500"
                />
              </div>
            </div>
          )}

          <div className="space-y-1">
            <label htmlFor="prof-wa-business" className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
              WhatsApp Business
            </label>
            <div className="flex items-center gap-1.5">
              <select
                data-testid="prof-wa-business-operator"
                aria-label="WhatsApp Business operator seçimi"
                value={waBizOperator}
                onChange={(e) => setWaBizOperator(e.target.value)}
                className="min-h-10 px-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-teal-500 shrink-0"
              >
                {AZ_MOBILE_OPERATORS.map((op) => (
                  <option key={op} value={op}>
                    +994 {op}
                  </option>
                ))}
              </select>
              <input
                id="prof-wa-business"
                data-testid="prof-wa-business-input"
                type="tel"
                inputMode="numeric"
                maxLength={9}
                value={waBizLocalDraft}
                onChange={(e) => setWaBizLocalDraft(formatAz7Digits(e.target.value))}
                placeholder="XXX XX XX"
                className="flex-1 min-w-0 min-h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-teal-500"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="prof-email" className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
              E-poçt ünvanı
            </label>
            <input
              id="prof-email"
              type="email"
              value={emailDraft}
              onChange={(e) => setEmailDraft(e.target.value)}
              placeholder="ad@mail.com"
              className="w-full min-h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-teal-500"
            />
          </div>

          {activePortal === 'employer' && (
            <>
              <div className="space-y-1">
                <label htmlFor="prof-city" className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                  Şəhər / Ünvan
                </label>
                <input
                  id="prof-city"
                  type="text"
                  value={cityAddressDraft}
                  onChange={(e) => setCityAddressDraft(e.target.value)}
                  placeholder="Şəhər / rayon ünvanı"
                  className="w-full min-h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-teal-500"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="prof-bio" className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                  Əlavə qeyd
                </label>
                <input
                  id="prof-bio"
                  type="text"
                  value={workerBioDraft}
                  onChange={(e) => setWorkerBioDraft(e.target.value)}
                  placeholder="Şəxsi məlumat / əlavə qeyd"
                  className="w-full min-h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-teal-500"
                />
              </div>
            </>
          )}

          {activePortal === 'worker' && (
            <>
              <div className="space-y-1">
                <label htmlFor="prof-worker-exp" className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                  İş təcrübəsi
                </label>
                <input
                  id="prof-worker-exp"
                  type="text"
                  value={workerExpDraft}
                  onChange={(e) => setWorkerExpDraft(e.target.value)}
                  placeholder="Təcrübə (məs: 5 il)"
                  className="w-full min-h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-teal-500"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="prof-worker-city" className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                  Xidmət ərazisi
                </label>
                <input
                  id="prof-worker-city"
                  type="text"
                  value={cityAddressDraft}
                  onChange={(e) => setCityAddressDraft(e.target.value)}
                  placeholder="Xidmət ərazisi"
                  className="w-full min-h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-teal-500"
                />
              </div>
              <div className="space-y-1.5">
                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                  Bacarıqlar / İşlər ({workerSkillsDraft.length} seçilib)
                </span>
                <div data-testid="profile-edit-worker-skills" className="flex flex-wrap gap-1.5">
                  {WORKER_SKILL_OPTIONS.map((skill) => {
                    const active = workerSkillsDraft.includes(skill.id);
                    return (
                      <button
                        key={skill.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() =>
                          setWorkerSkillsDraft((prev) =>
                            prev.includes(skill.id)
                              ? prev.filter((id) => id !== skill.id)
                              : [...prev, skill.id]
                          )
                        }
                        className={`min-h-8 px-2 py-1 rounded-lg border text-[10.5px] font-bold cursor-pointer ${
                          active
                            ? 'bg-teal-600 text-white border-teal-600'
                            : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        {active ? '✓ ' : ''}
                        {skill.label}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="space-y-1">
                <label htmlFor="prof-worker-bio" className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                  Haqqında qeyd
                </label>
                <input
                  id="prof-worker-bio"
                  type="text"
                  value={workerBioDraft}
                  onChange={(e) => setWorkerBioDraft(e.target.value)}
                  placeholder="Bacarıqlarınız və haqqınızda qısa məlumat"
                  className="w-full min-h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-teal-500"
                />
              </div>
            </>
          )}

          {activePortal === 'market' && (
            <>
              <div className="space-y-1">
                <label htmlFor="prof-market-name" className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                  Market adı
                </label>
                <input
                  id="prof-market-name"
                  type="text"
                  value={marketNameDraft}
                  onChange={(e) => setMarketNameDraft(e.target.value)}
                  placeholder="Marketin adı"
                  className="w-full min-h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-teal-500"
                />
              </div>
              <div className="space-y-1.5">
                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                  Satılan mal növləri ({marketCategoriesDraft.length} seçilib)
                </span>
                <div
                  data-testid="profile-edit-market-categories"
                  className="flex flex-wrap gap-1.5"
                >
                  {MARKET_PRODUCT_CATEGORIES.map((cat) => {
                    const active = marketCategoriesDraft.includes(cat.id);
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() =>
                          setMarketCategoriesDraft((prev) =>
                            prev.includes(cat.id)
                              ? prev.filter((id) => id !== cat.id)
                              : [...prev, cat.id]
                          )
                        }
                        className={`min-h-8 px-2 py-1 rounded-lg border text-[10.5px] font-bold cursor-pointer ${
                          active
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        {active ? '✓ ' : ''}
                        {cat.label}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="space-y-1">
                <label htmlFor="prof-market-address" className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                  Market ünvanı
                </label>
                <input
                  id="prof-market-address"
                  type="text"
                  value={marketAddressDraft}
                  onChange={(e) => setMarketAddressDraft(e.target.value)}
                  placeholder="Ünvan"
                  className="w-full min-h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-teal-500"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="prof-market-hours" className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                  İş saatları
                </label>
                <input
                  id="prof-market-hours"
                  type="text"
                  value={marketHoursDraft}
                  onChange={(e) => setMarketHoursDraft(e.target.value)}
                  placeholder="08:30 – 21:00"
                  className="w-full min-h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-teal-500"
                />
              </div>
            </>
          )}

          {activePortal === 'delivery' && (
            <>
              <div className="space-y-1">
                <label htmlFor="prof-veh-brand" className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                  Avtomobil markası
                </label>
                <input
                  id="prof-veh-brand"
                  type="text"
                  value={vehicleBrandDraft}
                  onChange={(e) => setVehicleBrandDraft(e.target.value)}
                  placeholder="Marka"
                  className="w-full min-h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-teal-500"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="prof-veh-color" className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                  Avtomobil rəngi
                </label>
                <input
                  id="prof-veh-color"
                  type="text"
                  value={vehicleColorDraft}
                  onChange={(e) => setVehicleColorDraft(e.target.value)}
                  placeholder="Rəng"
                  className="w-full min-h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-teal-500"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="prof-veh-plate" className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                  Dövlət nömrə nişanı
                </label>
                <input
                  id="prof-veh-plate"
                  type="text"
                  value={vehiclePlateDraft}
                  onChange={(e) => setVehiclePlateDraft(e.target.value.toUpperCase())}
                  placeholder="99-WL-206"
                  className="w-full min-h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-mono text-xs font-bold text-slate-900 dark:text-white uppercase outline-none focus:border-teal-500"
                />
              </div>
            </>
          )}

          <button
            type="button"
            data-testid="personal-details-save-btn"
            onClick={handleSave}
            className="w-full min-h-10 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Yadda saxla və sinxronlaşdır</span>
          </button>
        </div>
      )}

      {saveFeedback && (
        <p className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
          {saveFeedback}
        </p>
      )}

      {/* Change Password inside Personal Details */}
      {onChangePassword && (
        <div
          data-testid="profile-change-password-card"
          className="pt-2.5 mt-1 border-t border-slate-100 dark:border-slate-800 space-y-2.5"
        >
          <button
            type="button"
            data-testid="profile-toggle-password-btn"
            onClick={() => {
              setShowPasswordCard((v) => !v);
              setPwdFeedback(null);
            }}
            className="w-full flex items-center justify-between gap-2 text-xs font-extrabold text-slate-900 dark:text-white cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-indigo-600" />
              <span>Şifrəni dəyiş</span>
            </span>
            <span className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400">
              {showPasswordCard ? 'Bağla' : 'Aç'}
            </span>
          </button>

          {showPasswordCard && (
            <form
              data-testid="profile-change-password-form"
              onSubmit={async (e) => {
                e.preventDefault();
                setPwdFeedback(null);
                if (newPwd.length < 4) {
                  setPwdFeedback({ ok: false, text: 'Yeni şifrə ən azı 4 simvol olmalıdır.' });
                  return;
                }
                if (newPwd !== confirmPwd) {
                  setPwdFeedback({ ok: false, text: 'Yeni şifrələr uyğun gəlmir.' });
                  return;
                }
                const res = await onChangePassword(currentPwd, newPwd);
                if (res.ok) {
                  setPwdFeedback({ ok: true, text: 'Şifrəniz uğurla yeniləndi!' });
                  setCurrentPwd('');
                  setNewPwd('');
                  setConfirmPwd('');
                  onShowToast('Şifrə uğurla dəyişdirildi');
                } else {
                  setPwdFeedback({ ok: false, text: res.error || 'Şifrə dəyişdirilə bilmədi.' });
                }
              }}
              className="space-y-2 pt-1 border-t border-slate-100 dark:border-slate-800"
            >
              {pwdFeedback && (
                <p
                  role="alert"
                  className={`p-2 rounded-lg text-[11px] font-semibold ${
                    pwdFeedback.ok
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                      : 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300'
                  }`}
                >
                  {pwdFeedback.text}
                </p>
              )}
              <input
                type="password"
                data-testid="profile-current-password"
                value={currentPwd}
                onChange={(e) => setCurrentPwd(e.target.value)}
                placeholder="Cari şifrə"
                className="w-full min-h-9 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-indigo-500"
              />
              <input
                type="password"
                data-testid="profile-new-password"
                value={newPwd}
                onChange={(e) => setNewPwd(e.target.value)}
                placeholder="Yeni şifrə (min. 4 simvol)"
                className="w-full min-h-9 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-indigo-500"
              />
              <input
                type="password"
                data-testid="profile-confirm-password"
                value={confirmPwd}
                onChange={(e) => setConfirmPwd(e.target.value)}
                placeholder="Yeni şifrəni təkrarlayın"
                className="w-full min-h-9 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-indigo-500"
              />
              <button
                type="submit"
                data-testid="profile-save-password-btn"
                className="w-full min-h-9 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold cursor-pointer"
              >
                Şifrəni yenilə
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
