import { useState, type FormEvent } from 'react';
import {
  BriefcaseBusiness,
  Car,
  CheckCircle2,
  MapPin,
  Phone,
  Store,
  User,
  Wrench,
} from 'lucide-react';
import type { Coordinates, PortalId } from '../../../core/countryConfig.ts';
import { useI18n } from '../../../core/locales/i18n.tsx';
import type { PublicUserAccount } from '../../../core/security.ts';
import {
  MARKET_PRODUCT_CATEGORIES,
  WORKER_SKILL_OPTIONS,
} from '../../../core/registrationCatalogs.ts';
import { ModalSheet } from '../../../shared/components/ModalSheet.tsx';
import { ALLOWED_CREATE_PROFESSIONS } from '../../employer/components/CreateJobWizard.tsx';

interface CategoryOnboardingModalProps {
  account: PublicUserAccount;
  activePortal: PortalId;
  contactPhone: string;
  email: string;
  onSave: (payload: {
    displayName: string;
    phone: string;
    email?: string;
    cityAddress?: string;
    workerProfession?: string;
    workerSkills?: string[];
    workerExperienceYears?: string;
    workerBio?: string;
    marketName?: string;
    marketAddress?: string;
    marketHours?: string;
    marketCoords?: Coordinates;
    marketCategories?: string[];
    vehicleBrand?: string;
    vehicleColor?: string;
    vehiclePlate?: string;
    categoryOnboardingCompleted: boolean;
  }) => { ok: boolean; error?: string };
  pickedMarketCoords?: Coordinates | null;
  pickedMarketAddress?: string | null;
  onPickMarketLocationOnMap?: (draft: {
    marketName: string;
    marketAddress: string;
    marketHours: string;
  }) => void;
  onComplete: () => void;
}

export function CategoryOnboardingModal({
  account,
  activePortal,
  contactPhone,
  email,
  onSave,
  pickedMarketCoords = null,
  pickedMarketAddress = null,
  onPickMarketLocationOnMap,
  onComplete,
}: CategoryOnboardingModalProps) {
  const { t } = useI18n();

  const [displayName, setDisplayName] = useState(account.displayName || '');
  const [phone, setPhone] = useState(contactPhone || '');
  const [cityAddress, setCityAddress] = useState(account.cityAddress || '');
  const [workerProfession, setWorkerProfession] = useState(
    account.workerProfession || ALLOWED_CREATE_PROFESSIONS[0] || 'electrician'
  );
  const [workerExperienceYears, setWorkerExperienceYears] = useState(
    account.workerExperienceYears || ''
  );
  const [workerBio, setWorkerBio] = useState(account.workerBio || '');
  const [workerSkills, setWorkerSkills] = useState<string[]>(account.workerSkills ?? []);
  const [marketName, setMarketName] = useState(account.marketName || '');
  const [marketAddress, setMarketAddress] = useState(
    pickedMarketAddress || account.marketAddress || ''
  );
  const [marketHours, setMarketHours] = useState(account.marketHours || '08:30 – 21:00');
  const [marketCategories, setMarketCategories] = useState<string[]>(
    account.marketCategories ?? []
  );
  const [vehicleBrand, setVehicleBrand] = useState(account.vehicleBrand || '');
  const [vehicleColor, setVehicleColor] = useState(account.vehicleColor || '');
  const [vehiclePlate, setVehiclePlate] = useState(account.vehiclePlate || '');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const portalMeta = (() => {
    if (activePortal === 'worker') {
      return {
        title: 'Usta Məlumatları',
        subtitle: 'Qeydiyyatı tamamlamaq üçün peşə və şəxsi məlumatlarınızı doldurun.',
        icon: <Wrench className="w-4 h-4 text-teal-600" />,
      };
    }
    if (activePortal === 'market') {
      return {
        title: 'Market Məlumatları',
        subtitle: 'Mağazanızın adı, ünvanı və əlaqə məlumatlarını qeyd edin.',
        icon: <Store className="w-4 h-4 text-amber-600" />,
      };
    }
    if (activePortal === 'delivery') {
      return {
        title: 'Kuryer Məlumatları',
        subtitle: 'Şəxsi məlumatlarınızı və nəqliyyat vasitənizi qeyd edin.',
        icon: <Car className="w-4 h-4 text-sky-600" />,
      };
    }
    return {
      title: 'İşsahibi Məlumatları',
      subtitle: 'Şəxsi məlumatlarınızı və əsas ünvanınızı qeyd edin.',
      icon: <BriefcaseBusiness className="w-4 h-4 text-indigo-600" />,
    };
  })();

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!displayName.trim()) {
      setErrorMsg('Ad və Soyad daxil edin.');
      return;
    }
    if (activePortal === 'market' && !marketName.trim()) {
      setErrorMsg('Marketin adını qeyd edin.');
      return;
    }
    if (activePortal === 'delivery' && !vehicleBrand.trim()) {
      setErrorMsg('Avtomobil və ya nəqliyyat markasını qeyd edin.');
      return;
    }

    const res = onSave({
      displayName: displayName.trim(),
      phone: phone.trim(),
      email,
      cityAddress: cityAddress.trim() || undefined,
      workerProfession: activePortal === 'worker' ? workerProfession : undefined,
      workerSkills: activePortal === 'worker' ? workerSkills : undefined,
      workerExperienceYears: activePortal === 'worker' ? workerExperienceYears.trim() : undefined,
      workerBio: workerBio.trim() || undefined,
      marketName: activePortal === 'market' ? marketName.trim() : undefined,
      marketAddress:
        activePortal === 'market'
          ? (marketAddress.trim() || pickedMarketAddress || undefined)
          : undefined,
      marketHours: activePortal === 'market' ? marketHours.trim() : undefined,
      marketCoords:
        activePortal === 'market'
          ? (pickedMarketCoords ?? account.marketCoords ?? undefined)
          : undefined,
      marketCategories: activePortal === 'market' ? marketCategories : undefined,
      vehicleBrand: activePortal === 'delivery' ? vehicleBrand.trim() : undefined,
      vehicleColor: activePortal === 'delivery' ? vehicleColor.trim() : undefined,
      vehiclePlate: activePortal === 'delivery' ? vehiclePlate.trim().toUpperCase() : undefined,
      categoryOnboardingCompleted: true,
    });
    if (!res.ok) {
      setErrorMsg(res.error || 'Məlumat yadda saxlanılmadı.');
      return;
    }
    onComplete();
  };

  const handleSkipLater = () => {
    onSave({
      displayName: displayName.trim() || account.displayName,
      phone: phone.trim() || contactPhone,
      email,
      categoryOnboardingCompleted: true,
    });
    onComplete();
  };

  return (
    <ModalSheet
      title={portalMeta.title}
      icon={portalMeta.icon}
      onClose={handleSkipLater}
      closeLabel={t('common.close')}
      headerClassName="bg-teal-50/70 dark:bg-teal-950/30"
    >
      <form
        data-testid="category-onboarding-modal"
        onSubmit={handleSubmit}
        className="space-y-3"
      >
        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          {portalMeta.subtitle}
        </p>

        {errorMsg && (
          <p
            role="alert"
            className="p-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-[11px] font-semibold text-rose-700 dark:text-rose-300"
          >
            {errorMsg}
          </p>
        )}

        <div className="space-y-2">
          <div className="space-y-1">
            <label
              htmlFor="onb-name"
              className="text-[11px] font-bold text-slate-600 dark:text-slate-300 flex items-center gap-1"
            >
              <User className="w-3 h-3" />
              <span>Ad və Soyad</span>
            </label>
            <input
              id="onb-name"
              data-testid="onboarding-name-input"
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Ad və Soyadınız"
              className="w-full min-h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-teal-500"
            />
          </div>

          <div className="space-y-1">
            <label
              htmlFor="onb-phone"
              className="text-[11px] font-bold text-slate-600 dark:text-slate-300 flex items-center gap-1"
            >
              <Phone className="w-3 h-3" />
              <span>Əlaqə nömrəsi</span>
            </label>
            <input
              id="onb-phone"
              data-testid="onboarding-phone-input"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+994 XX XXX XX XX"
              className="w-full min-h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-teal-500"
            />
          </div>

          {activePortal === 'employer' && (
            <>
              <div className="space-y-1">
                <label
                  htmlFor="onb-emp-address"
                  className="text-[11px] font-bold text-slate-600 dark:text-slate-300 flex items-center gap-1"
                >
                  <MapPin className="w-3 h-3" />
                  <span>Şəhər / Ünvan</span>
                </label>
                <input
                  id="onb-emp-address"
                  data-testid="onboarding-employer-address"
                  type="text"
                  value={cityAddress}
                  onChange={(e) => setCityAddress(e.target.value)}
                  placeholder="Məs: Bakı, Nərimanov rayonu"
                  className="w-full min-h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-teal-500"
                />
              </div>
              <div className="space-y-1">
                <label
                  htmlFor="onb-emp-bio"
                  className="text-[11px] font-bold text-slate-600 dark:text-slate-300"
                >
                  Haqqınızda qısa qeyd
                </label>
                <textarea
                  id="onb-emp-bio"
                  data-testid="onboarding-bio-input"
                  rows={2}
                  value={workerBio}
                  onChange={(e) => setWorkerBio(e.target.value)}
                  placeholder="Əlavə şəxsi məlumat və ya qeyd..."
                  className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-teal-500 resize-none"
                />
              </div>
            </>
          )}

          {activePortal === 'worker' && (
            <>
              <div className="space-y-1">
                <label
                  htmlFor="onb-worker-prof"
                  className="text-[11px] font-bold text-slate-600 dark:text-slate-300"
                >
                  Əsas Peşə / İxtisas
                </label>
                <select
                  id="onb-worker-prof"
                  data-testid="onboarding-worker-profession"
                  value={workerProfession}
                  onChange={(e) => setWorkerProfession(e.target.value)}
                  className="w-full min-h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-teal-500"
                >
                  {ALLOWED_CREATE_PROFESSIONS.map((profId) => (
                    <option key={profId} value={profId}>
                      {t(`prof.${profId}`)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label
                    htmlFor="onb-worker-exp"
                    className="text-[11px] font-bold text-slate-600 dark:text-slate-300"
                  >
                    İş təcrübəsi (il)
                  </label>
                  <input
                    id="onb-worker-exp"
                    data-testid="onboarding-worker-experience"
                    type="text"
                    value={workerExperienceYears}
                    onChange={(e) => setWorkerExperienceYears(e.target.value)}
                    placeholder="Məs: 5 il"
                    className="w-full min-h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-teal-500"
                  />
                </div>
                <div className="space-y-1">
                  <label
                    htmlFor="onb-worker-city"
                    className="text-[11px] font-bold text-slate-600 dark:text-slate-300"
                  >
                    Xidmət ərazisi
                  </label>
                  <input
                    id="onb-worker-city"
                    type="text"
                    value={cityAddress}
                    onChange={(e) => setCityAddress(e.target.value)}
                    placeholder="Bakı / Rayon"
                    className="w-full min-h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-teal-500"
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                    Bacarıqlar / Gördüyünüz işlər
                  </span>
                  <span className="text-[10px] font-extrabold text-teal-600 dark:text-teal-300">
                    {workerSkills.length} seçilib
                  </span>
                </div>
                <div
                  data-testid="onboarding-worker-skills"
                  className="flex flex-wrap gap-1.5"
                >
                  {WORKER_SKILL_OPTIONS.map((skill) => {
                    const active = workerSkills.includes(skill.id);
                    return (
                      <button
                        key={skill.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() =>
                          setWorkerSkills((prev) =>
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
                <label
                  htmlFor="onb-worker-bio"
                  className="text-[11px] font-bold text-slate-600 dark:text-slate-300"
                >
                  Haqqınızda məlumat
                </label>
                <textarea
                  id="onb-worker-bio"
                  data-testid="onboarding-bio-input"
                  rows={2}
                  value={workerBio}
                  onChange={(e) => setWorkerBio(e.target.value)}
                  placeholder="Gördüyünüz işlər və bacarıqlarınız haqqında..."
                  className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-teal-500 resize-none"
                />
              </div>
            </>
          )}

          {activePortal === 'market' && (
            <>
              <div className="space-y-1">
                <label
                  htmlFor="onb-mkt-name"
                  className="text-[11px] font-bold text-slate-600 dark:text-slate-300"
                >
                  Marketin / Mağazanın adı
                </label>
                <input
                  id="onb-mkt-name"
                  data-testid="onboarding-market-name"
                  type="text"
                  value={marketName}
                  onChange={(e) => setMarketName(e.target.value)}
                  placeholder="Məs: İnşaat Material Market"
                  className="w-full min-h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-teal-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label
                    htmlFor="onb-mkt-addr"
                    className="text-[11px] font-bold text-slate-600 dark:text-slate-300"
                  >
                    Mağaza ünvanı
                  </label>
                  <input
                    id="onb-mkt-addr"
                    data-testid="onboarding-market-address"
                    type="text"
                    value={marketAddress}
                    onChange={(e) => setMarketAddress(e.target.value)}
                    placeholder="Ünvan"
                    className="w-full min-h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-teal-500"
                  />
                </div>
                <div className="space-y-1">
                  <label
                    htmlFor="onb-mkt-hours"
                    className="text-[11px] font-bold text-slate-600 dark:text-slate-300"
                  >
                    İş saatları
                  </label>
                  <input
                    id="onb-mkt-hours"
                    type="text"
                    value={marketHours}
                    onChange={(e) => setMarketHours(e.target.value)}
                    placeholder="08:30 – 21:00"
                    className="w-full min-h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-teal-500"
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                    Satılan mal növləri
                  </span>
                  <span className="text-[10px] font-extrabold text-emerald-600 dark:text-emerald-300">
                    {marketCategories.length} seçilib
                  </span>
                </div>
                <div
                  data-testid="onboarding-market-categories"
                  className="flex flex-wrap gap-1.5"
                >
                  {MARKET_PRODUCT_CATEGORIES.map((cat) => {
                    const active = marketCategories.includes(cat.id);
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() =>
                          setMarketCategories((prev) =>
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
              {onPickMarketLocationOnMap && (
                <button
                  type="button"
                  data-testid="onboarding-market-pick-map-btn"
                  onClick={() =>
                    onPickMarketLocationOnMap({
                      marketName: marketName.trim(),
                      marketAddress: marketAddress.trim(),
                      marketHours: marketHours.trim(),
                    })
                  }
                  className="w-full min-h-10 px-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-400 dark:border-amber-700 text-amber-900 dark:text-amber-200 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <MapPin className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span>
                    {pickedMarketCoords
                      ? `Lokasiya seçildi (${pickedMarketCoords.lat.toFixed(4)}, ${pickedMarketCoords.lng.toFixed(4)})`
                      : 'Xəritədən dəqiq lokasiya seç'}
                  </span>
                </button>
              )}
            </>
          )}

          {activePortal === 'delivery' && (
            <>
              <div className="grid grid-cols-3 gap-1.5">
                <div className="space-y-1">
                  <label
                    htmlFor="onb-veh-brand"
                    className="text-[10.5px] font-bold text-slate-600 dark:text-slate-300"
                  >
                    Marka
                  </label>
                  <input
                    id="onb-veh-brand"
                    data-testid="onboarding-vehicle-brand"
                    type="text"
                    value={vehicleBrand}
                    onChange={(e) => setVehicleBrand(e.target.value)}
                    placeholder="Toyota / Moto"
                    className="w-full min-h-10 px-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-teal-500"
                  />
                </div>
                <div className="space-y-1">
                  <label
                    htmlFor="onb-veh-color"
                    className="text-[10.5px] font-bold text-slate-600 dark:text-slate-300"
                  >
                    Rəng
                  </label>
                  <input
                    id="onb-veh-color"
                    type="text"
                    value={vehicleColor}
                    onChange={(e) => setVehicleColor(e.target.value)}
                    placeholder="Ağ"
                    className="w-full min-h-10 px-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-teal-500"
                  />
                </div>
                <div className="space-y-1">
                  <label
                    htmlFor="onb-veh-plate"
                    className="text-[10.5px] font-bold text-slate-600 dark:text-slate-300"
                  >
                    Nömrə
                  </label>
                  <input
                    id="onb-veh-plate"
                    data-testid="onboarding-vehicle-plate"
                    type="text"
                    value={vehiclePlate}
                    onChange={(e) => setVehiclePlate(e.target.value.toUpperCase())}
                    placeholder="99-AA-123"
                    className="w-full min-h-10 px-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-mono text-xs font-bold uppercase text-slate-900 dark:text-white outline-none focus:border-teal-500"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <label
                  htmlFor="onb-cour-city"
                  className="text-[11px] font-bold text-slate-600 dark:text-slate-300"
                >
                  Çatdırılma ərazisi
                </label>
                <input
                  id="onb-cour-city"
                  type="text"
                  value={cityAddress}
                  onChange={(e) => setCityAddress(e.target.value)}
                  placeholder="Bakı şəhəri"
                  className="w-full min-h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-teal-500"
                />
              </div>
            </>
          )}
        </div>

        <button
          type="submit"
          data-testid="onboarding-save-btn"
          className="w-full min-h-11 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <CheckCircle2 className="w-4 h-4" />
          <span>Məlumatları yadda saxla və davam et</span>
        </button>
      </form>
    </ModalSheet>
  );
}
