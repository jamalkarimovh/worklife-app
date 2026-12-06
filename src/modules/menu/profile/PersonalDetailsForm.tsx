import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { Camera, Car, CheckCircle2, Copy, Pencil, Store, Upload, User } from 'lucide-react';
import type { PortalId } from '../../../core/countryConfig.ts';
import { useI18n } from '../../../core/locales/i18n.tsx';
import { isSafeImageUrl, type PublicUserAccount } from '../../../core/security.ts';
import { processUploadedImage } from '../../../shared/utils/imageUpload.ts';

interface PersonalDetailsFormProps {
  account: PublicUserAccount;
  activePortal: PortalId;
  contactPhone: string;
  whatsappPhone: string;
  email: string;
  copiedId: boolean;
  onCopyIdCode: () => void;
  onShowToast: (msg: string) => void;
  onSave: (payload: {
    displayName: string;
    phone: string;
    whatsapp: string;
    email: string;
    avatarUrl?: string;
    vehicleBrand: string;
    vehicleColor: string;
    vehiclePlate: string;
    vehiclePhotoUrl: string;
    marketName: string;
    marketAddress: string;
    marketHours: string;
  }) => { ok: boolean; error?: string };
  onRegisterPickers?: (pickers: { openGallery: () => void; openCamera: () => void }) => void;
}

export function PersonalDetailsForm({
  account,
  activePortal,
  contactPhone,
  whatsappPhone,
  email,
  copiedId,
  onCopyIdCode,
  onShowToast,
  onSave,
  onRegisterPickers,
}: PersonalDetailsFormProps) {
  const { t } = useI18n();
  const [isEditingPersonal, setIsEditingPersonal] = useState(false);

  const [nameDraft, setNameDraft] = useState(account.displayName);
  const [phoneDraft, setPhoneDraft] = useState(contactPhone);
  const [hasSeparateWhatsapp, setHasSeparateWhatsapp] = useState(Boolean(whatsappPhone));
  const [whatsappDraft, setWhatsappDraft] = useState(whatsappPhone);
  const [emailDraft, setEmailDraft] = useState(email);
  const [avatarDraft, setAvatarDraft] = useState(account.avatarUrl ?? '');

  const [vehicleBrandDraft, setVehicleBrandDraft] = useState(account.vehicleBrand ?? 'Toyota Prius');
  const [vehicleColorDraft, setVehicleColorDraft] = useState(account.vehicleColor ?? 'Ağ');
  const [vehiclePlateDraft, setVehiclePlateDraft] = useState(account.vehiclePlate ?? '99-WL-206');
  const [vehiclePhotoDraft, setVehiclePhotoDraft] = useState(account.vehiclePhotoUrl ?? '');

  const [marketNameDraft, setMarketNameDraft] = useState(
    account.marketName ?? 'VoltPro Elektrik Mərkəzi'
  );
  const [marketAddressDraft, setMarketAddressDraft] = useState(
    account.marketAddress ?? 'Nərimanov r., Təbriz küç. 68'
  );
  const [marketHoursDraft, setMarketHoursDraft] = useState(account.marketHours ?? '08:30 – 21:00');
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);

  const galleryRef = useRef<HTMLInputElement | null>(null);
  const cameraRef = useRef<HTMLInputElement | null>(null);
  const vehiclePhotoRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    onRegisterPickers?.({
      openGallery: () => galleryRef.current?.click(),
      openCamera: () => cameraRef.current?.click(),
    });
  }, [onRegisterPickers]);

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

  const handleSave = () => {
    if (activePortal === 'delivery' && !vehiclePhotoDraft) {
      setSaveFeedback(t('profile.vehiclePhotoRequired'));
      onShowToast(t('profile.vehiclePhotoRequired'));
      return;
    }

    const res = onSave({
      displayName: nameDraft,
      phone: phoneDraft,
      whatsapp: hasSeparateWhatsapp ? whatsappDraft : '',
      email: emailDraft,
      avatarUrl: avatarDraft || undefined,
      vehicleBrand: vehicleBrandDraft,
      vehicleColor: vehicleColorDraft,
      vehiclePlate: vehiclePlateDraft,
      vehiclePhotoUrl: vehiclePhotoDraft,
      marketName: marketNameDraft,
      marketAddress: marketAddressDraft,
      marketHours: marketHoursDraft,
    });

    if (!res.ok) {
      setSaveFeedback(res.error || 'Yadda saxlamaq mümkün olmadı.');
      onShowToast(res.error || 'Yadda saxlamaq mümkün olmadı.');
      return;
    }

    setSaveFeedback('Məlumatlar yadda saxlanıldı və bütün rollara sinxronlaşdırıldı!');
    onShowToast('Məlumatlar yadda saxlanıldı!');
    setIsEditingPersonal(false);
  };

  const hasRoleSpecificEdit = activePortal === 'delivery' || activePortal === 'market';
  const showSaveButton = isEditingPersonal || hasRoleSpecificEdit;

  return (
    <div className="p-3.5 rounded-2xl bg-white dark:bg-[#1E293B] border border-slate-200/90 dark:border-slate-800 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
          Şəxsi Məlumatlar
        </p>
        <button
          type="button"
          onClick={() => setIsEditingPersonal((v) => !v)}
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
            onSave({
              displayName: nameDraft,
              phone: phoneDraft,
              whatsapp: hasSeparateWhatsapp ? whatsappDraft : '',
              email: emailDraft,
              avatarUrl: dataUrl,
              vehicleBrand: vehicleBrandDraft,
              vehicleColor: vehicleColorDraft,
              vehiclePlate: vehiclePlateDraft,
              vehiclePhotoUrl: vehiclePhotoDraft,
              marketName: marketNameDraft,
              marketAddress: marketAddressDraft,
              marketHours: marketHoursDraft,
            });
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
            onSave({
              displayName: nameDraft,
              phone: phoneDraft,
              whatsapp: hasSeparateWhatsapp ? whatsappDraft : '',
              email: emailDraft,
              avatarUrl: dataUrl,
              vehicleBrand: vehicleBrandDraft,
              vehicleColor: vehicleColorDraft,
              vehiclePlate: vehiclePlateDraft,
              vehiclePhotoUrl: vehiclePhotoDraft,
              marketName: marketNameDraft,
              marketAddress: marketAddressDraft,
              marketHours: marketHoursDraft,
            });
            onShowToast('Profil şəkli kamera ilə yeniləndi!');
          })
        }
      />

      {/* Immutable 8-Digit ID Code */}
      <div className="p-2.5 rounded-xl bg-slate-900 dark:bg-slate-950 text-white border border-slate-700 flex items-center justify-between gap-2">
        <div>
          <p className="text-[10px] font-bold uppercase text-teal-400">{t('profile.idCodeLabel')}</p>
          <p className="font-mono text-sm font-extrabold tracking-widest mt-0.5">
            {account.userIdCode ?? '--------'}
          </p>
        </div>
        <button
          type="button"
          onClick={onCopyIdCode}
          className="min-h-8 px-2.5 rounded-lg bg-teal-600 hover:bg-teal-500 text-white text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
        >
          <Copy className="w-3 h-3" />
          <span>{copiedId ? t('profile.copiedId') : t('profile.copyIdBtn')}</span>
        </button>
      </div>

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

      {/* Courier Vehicle Info */}
      {activePortal === 'delivery' && (
        <div className="p-2.5 rounded-xl bg-sky-50/50 dark:bg-sky-950/20 border border-sky-200 dark:border-sky-800 space-y-2">
          <p className="text-[10.5px] font-extrabold uppercase text-sky-800 dark:text-sky-300 flex items-center gap-1">
            <Car className="w-3.5 h-3.5" />
            <span>Kuryer Avtomobil Məlumatları</span>
          </p>
          <div className="grid grid-cols-3 gap-1.5">
            <input
              type="text"
              aria-label="Avtomobil markası"
              value={vehicleBrandDraft}
              onChange={(e) => setVehicleBrandDraft(e.target.value)}
              placeholder="Marka"
              className="min-h-9 px-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px] text-slate-900 dark:text-white outline-none"
            />
            <input
              type="text"
              aria-label="Avtomobil rəngi"
              value={vehicleColorDraft}
              onChange={(e) => setVehicleColorDraft(e.target.value)}
              placeholder="Rəng"
              className="min-h-9 px-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px] text-slate-900 dark:text-white outline-none"
            />
            <input
              type="text"
              aria-label="Dövlət nömrə nişanı"
              value={vehiclePlateDraft}
              onChange={(e) => setVehiclePlateDraft(e.target.value.toUpperCase())}
              placeholder="99-WL-206"
              className="min-h-9 px-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-mono text-[11px] font-bold text-slate-900 dark:text-white uppercase outline-none"
            />
          </div>
        </div>
      )}

      {/* Market Profile Info */}
      {activePortal === 'market' && (
        <div className="p-2.5 rounded-xl bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 space-y-2">
          <p className="text-[10.5px] font-extrabold uppercase text-amber-800 dark:text-amber-300 flex items-center gap-1">
            <Store className="w-3.5 h-3.5" />
            <span>Market Mağaza Məlumatları</span>
          </p>
          <input
            type="text"
            aria-label="Market adı"
            value={marketNameDraft}
            onChange={(e) => setMarketNameDraft(e.target.value)}
            placeholder="Marketin adı"
            className="w-full min-h-9 px-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none"
          />
          <div className="grid grid-cols-2 gap-1.5">
            <input
              type="text"
              aria-label="Market ünvanı"
              value={marketAddressDraft}
              onChange={(e) => setMarketAddressDraft(e.target.value)}
              placeholder="Ünvan"
              className="min-h-9 px-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none"
            />
            <input
              type="text"
              aria-label="İş saatları"
              value={marketHoursDraft}
              onChange={(e) => setMarketHoursDraft(e.target.value)}
              placeholder="08:30 – 21:00"
              className="min-h-9 px-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none"
            />
          </div>
        </div>
      )}

      {!isEditingPersonal ? (
        <div className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
          <p>
            <span className="font-bold text-slate-500">Ad və Soyad:</span> {account.displayName}
          </p>
          <p>
            <span className="font-bold text-slate-500">Telefon:</span> {contactPhone}
          </p>
          {whatsappPhone && (
            <p>
              <span className="font-bold text-slate-500">WhatsApp:</span> {whatsappPhone}
            </p>
          )}
          <p>
            <span className="font-bold text-slate-500">E-poçt:</span> {email || 'Qeyd edilməyib'}
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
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
            <input
              id="prof-phone"
              type="tel"
              value={phoneDraft}
              onChange={(e) => setPhoneDraft(e.target.value)}
              className="w-full min-h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-teal-500"
            />
          </div>

          <label className="flex items-center gap-2 cursor-pointer pt-0.5">
            <input
              type="checkbox"
              checked={hasSeparateWhatsapp}
              onChange={(e) => {
                const checked = e.target.checked;
                setHasSeparateWhatsapp(checked);
                if (!checked) setWhatsappDraft('');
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
              <input
                id="prof-wa"
                type="tel"
                value={whatsappDraft}
                onChange={(e) => setWhatsappDraft(e.target.value)}
                placeholder="+994 50 000 00 00"
                className="w-full min-h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-teal-500"
              />
            </div>
          )}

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
        </div>
      )}

      {showSaveButton && (
        <button
          type="button"
          onClick={handleSave}
          className="w-full min-h-10 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span>Yadda saxla və sinxronlaşdır</span>
        </button>
      )}

      {saveFeedback && (
        <p className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
          {saveFeedback}
        </p>
      )}
    </div>
  );
}
