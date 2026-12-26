import { useState } from 'react';
import {
  Building2,
  Clock,
  ExternalLink,
  MapPin,
  Phone,
  Plus,
  Store,
  Trash2,
  Wrench,
} from 'lucide-react';
import { useI18n } from '../../../core/locales/i18n.tsx';
import {
  deleteCompanyEntity,
  loadCompanyEntities,
  upsertCompanyEntity,
  type CompanyEntityCategory,
  type CompanyEntityRecord,
} from '../../../services/worklifeStore.ts';

const CATEGORY_TABS: Array<{
  id: CompanyEntityCategory;
  label: string;
  desc: string;
  icon: typeof Building2;
}> = [
  {
    id: 'objects',
    label: 'Obyektlər',
    desc: 'Anbarlar, ofislər və filiallar',
    icon: Building2,
  },
  {
    id: 'markets',
    label: 'Marketlər',
    desc: 'Material və məhsul satış nöqtələri',
    icon: Store,
  },
  {
    id: 'services',
    label: 'Servislər',
    desc: 'Xidmət və təmir məntəqələri',
    icon: Wrench,
  },
];

export function CompanyMapView({
  showMap = true,
  showOperations = true,
  isDesktopSplit = false,
  onOpenMapTab,
  onOpenOperationsTab,
  renderMapCanvas,
  onShowToast,
}: {
  showMap?: boolean;
  showOperations?: boolean;
  isDesktopSplit?: boolean;
  onOpenMapTab?: () => void;
  onOpenOperationsTab?: () => void;
  renderMapCanvas?: () => React.ReactNode;
  onShowToast?: (msg: string) => void;
}) {
  const { locale, t } = useI18n();
  const isAz = locale === 'az';
  const catLabel = (id: CompanyEntityCategory) => {
    if (id === 'objects') {
      return isAz
        ? { label: 'Obyektlər', desc: 'Anbarlar, ofislər və filiallar' }
        : locale === 'tr'
          ? { label: 'Tesisler', desc: 'Depolar, ofisler ve şubeler' }
          : locale === 'ru'
            ? { label: 'Объекты', desc: 'Склады, офисы и филиалы' }
            : { label: 'Facilities', desc: 'Warehouses, offices & branches' };
    }
    if (id === 'markets') {
      return isAz
        ? { label: 'Marketlər', desc: 'Material və məhsul satış nöqtələri' }
        : locale === 'tr'
          ? { label: 'Marketler', desc: 'Malzeme ve ürün satış noktaları' }
          : locale === 'ru'
            ? { label: 'Маркеты', desc: 'Точки продажи материалов' }
            : { label: 'Markets', desc: 'Material & supply sales points' };
    }
    return isAz
      ? { label: 'Servislər', desc: 'Xidmət və təmir məntəqələri' }
      : locale === 'tr'
        ? { label: 'Servisler', desc: 'Hizmet ve tamir noktaları' }
        : locale === 'ru'
          ? { label: 'Сервисы', desc: 'Точки ремонта и обслуживания' }
          : { label: 'Services', desc: 'Service & repair centers' };
  };
  const [category, setCategory] = useState<CompanyEntityCategory>('objects');
  const [entities, setEntities] = useState<CompanyEntityRecord[]>(() => loadCompanyEntities());
  const [showForm, setShowForm] = useState(false);

  const [name, setName] = useState('');
  const [voen, setVoen] = useState('');
  const [address, setAddress] = useState('');
  const [mapLink, setMapLink] = useState('');
  const [leaderOrManager, setLeaderOrManager] = useState('');
  const [leaderFin, setLeaderFin] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [workHours, setWorkHours] = useState('09:00 - 20:00');
  const [specialtyOrTariff, setSpecialtyOrTariff] = useState('');

  const filtered = entities.filter((e) => e.category === category);

  const resetForm = () => {
    setName('');
    setVoen('');
    setAddress('');
    setMapLink('');
    setLeaderOrManager('');
    setLeaderFin('');
    setPhone('');
    setEmail('');
    setWorkHours('09:00 - 20:00');
    setSpecialtyOrTariff('');
  };

  const handleSave = () => {
    if (!name.trim() || !address.trim()) {
      onShowToast?.('Ad və ünvan sahələrini doldurun');
      return;
    }
    upsertCompanyEntity({
      category,
      name: name.trim(),
      voen: voen.trim(),
      address: address.trim(),
      mapLink: mapLink.trim() || undefined,
      leaderOrManager: leaderOrManager.trim(),
      leaderFin: leaderFin.trim() || undefined,
      phone: phone.trim(),
      email: email.trim() || undefined,
      workHours: category === 'markets' ? workHours.trim() : undefined,
      specialtyOrTariff: category === 'services' ? specialtyOrTariff.trim() : undefined,
    });
    setEntities(loadCompanyEntities());
    resetForm();
    setShowForm(false);
    onShowToast?.('Şirkət / Obyekt məlumatı əlavə edildi');
  };

  const handleDelete = (id: string) => {
    deleteCompanyEntity(id);
    setEntities(loadCompanyEntities());
    onShowToast?.('Qeyd silindi');
  };

  return (
    <div
      data-testid={isDesktopSplit ? 'desktop-map-split-view' : 'company-portal-active'}
      className={
        isDesktopSplit
          ? 'grid grid-cols-1 lg:grid-cols-[minmax(0,1.35fr)_minmax(390px,1fr)] xl:grid-cols-[minmax(0,1.45fr)_minmax(430px,1fr)] gap-4 p-4 lg:h-[calc(100dvh-4.25rem)] lg:overflow-hidden'
          : 'p-3.5 space-y-3 pb-20'
      }
    >
      <div className={isDesktopSplit ? 'flex flex-col gap-2.5 lg:h-full lg:min-h-0' : ''}>
      {renderMapCanvas && (
        <div
          className={
            showMap
              ? isDesktopSplit
                ? 'flex-1 min-h-[480px] lg:min-h-0 rounded-2xl overflow-hidden'
                : 'rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 h-44'
              : 'hidden'
          }
        >
          {renderMapCanvas()}
        </div>
      )}
      </div>

      <div
        data-testid={isDesktopSplit ? 'company-portal-active' : undefined}
        className={isDesktopSplit ? 'lg:h-full lg:min-h-0 lg:overflow-y-auto wl-desktop-scroll pr-1 space-y-3' : 'space-y-3'}
      >

      {!showOperations && onOpenOperationsTab && (
        <button
          type="button"
          data-testid="company-open-operations-btn"
          onClick={onOpenOperationsTab}
          className="w-full min-h-10 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-extrabold cursor-pointer"
        >
          Əməliyyatlara keç ({entities.length})
        </button>
      )}

      {showOperations && (
        <>
          {!showMap && onOpenMapTab && (
            <div className="flex items-center justify-between gap-2 pb-1">
              <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                Əməliyyatlar
              </span>
              <button
                type="button"
                data-testid="operations-open-map-btn"
                onClick={onOpenMapTab}
                className="min-h-8 px-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <MapPin className="w-3.5 h-3.5 text-teal-600" />
                <span>Xəritəyə bax</span>
              </button>
            </div>
          )}

      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-sm font-black text-slate-900 dark:text-white">
            {t('portal.company.title')}
          </h2>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            {t('portal.company.desc')}
          </p>
        </div>
        <button
          type="button"
          data-testid="company-add-entity-btn"
          onClick={() => setShowForm((v) => !v)}
          className="min-h-9 px-3 rounded-xl bg-teal-600 text-white text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{showForm ? t('common.close') : isAz ? 'Yeni əlavə et' : '+ Add'}</span>
        </button>
      </div>

      <div className="grid grid-cols-3 gap-1.5">
        {CATEGORY_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = category === tab.id;
          const localized = catLabel(tab.id);
          return (
            <button
              key={tab.id}
              type="button"
              data-testid={`company-cat-${tab.id}`}
              onClick={() => setCategory(tab.id)}
              className={`min-h-10 p-2 rounded-xl border text-left transition-all cursor-pointer ${
                active
                  ? 'bg-teal-50 dark:bg-teal-950/40 border-teal-500 text-teal-900 dark:text-teal-100'
                  : 'bg-white dark:bg-[#1E293B] border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
              }`}
            >
              <div className="flex items-center gap-1 text-[11px] font-extrabold">
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{localized.label}</span>
              </div>
              <p className="text-[9.5px] opacity-75 truncate mt-0.5">{localized.desc}</p>
            </button>
          );
        })}
      </div>

      {showForm && (
        <div
          data-testid="company-entity-form"
          className="p-3 rounded-2xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 space-y-2"
        >
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={
              category === 'objects'
                ? 'Şirkətin rəsmi / ticarət adı'
                : category === 'markets'
                  ? 'Satış nöqtəsinin adı və ya obyekt kodu'
                  : 'Servisin adı və ya ixtisası (məs: Santexnika)'
            }
            className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              value={voen}
              onChange={(e) => setVoen(e.target.value)}
              placeholder={category === 'markets' ? 'Ana şirkət VÖEN' : 'VÖEN'}
              className="h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs"
            />
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Əlaqə telefonu (+994 XX XXX XX XX)"
              className="h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs"
            />
          </div>
          <input
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Hüquqi / faktiki ünvan"
            className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              value={leaderOrManager}
              onChange={(e) => setLeaderOrManager(e.target.value)}
              placeholder={
                category === 'services' ? 'Usta / Menecer ad soyadı' : 'Rəhbər / Təsisçi'
              }
              className="h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs"
            />
            <input
              type="text"
              value={leaderFin}
              onChange={(e) => setLeaderFin(e.target.value)}
              placeholder="FİN / PİN kod (istəyə bağlı)"
              className="h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs"
            />
          </div>
          {category === 'markets' && (
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={workHours}
                onChange={(e) => setWorkHours(e.target.value)}
                placeholder="İş saatları (09:00 - 21:00)"
                className="h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs"
              />
              <input
                type="text"
                value={mapLink}
                onChange={(e) => setMapLink(e.target.value)}
                placeholder="Google Xəritə linki"
                className="h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs"
              />
            </div>
          )}
          {category === 'services' && (
            <input
              type="text"
              value={specialtyOrTariff}
              onChange={(e) => setSpecialtyOrTariff(e.target.value)}
              placeholder="Tarif və qiymət aralığı (məs: 20-80 AZN)"
              className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs"
            />
          )}
          {category === 'objects' && (
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Korporativ e-poçt"
              className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs"
            />
          )}
          <button
            type="button"
            data-testid="company-save-entity-btn"
            onClick={handleSave}
            className="w-full min-h-9 rounded-xl bg-emerald-600 text-white text-xs font-extrabold cursor-pointer"
          >
            Yadda saxla
          </button>
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="p-5 rounded-2xl bg-slate-50 dark:bg-[#1E293B] border border-slate-200 dark:border-slate-800 text-center space-y-1.5">
          <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
            {isAz
              ? 'Bu alt-kateqoriyada hələ qeyd yoxdur'
              : locale === 'tr'
                ? 'Bu alt kategoride henüz kayıt yok'
                : locale === 'ru'
                  ? 'В этой подкатегории пока нет записей'
                  : 'No records in this subcategory yet'}
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((item) => (
            <div
              key={item.id}
              data-testid={`company-entity-${item.id}`}
              className="p-3 rounded-2xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-800 space-y-1.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-extrabold text-slate-900 dark:text-white">{item.name}</p>
                  {item.voen && (
                    <p className="text-[10.5px] font-mono text-slate-500">VÖEN: {item.voen}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(item.id)}
                  className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                  title="Sil"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-300 flex items-center gap-1">
                <MapPin className="w-3 h-3 text-teal-500 shrink-0" />
                <span>{item.address}</span>
              </p>
              <div className="flex flex-wrap gap-2 text-[10.5px] text-slate-500 dark:text-slate-400">
                {item.phone && (
                  <span className="inline-flex items-center gap-1">
                    <Phone className="w-3 h-3" /> {item.phone}
                  </span>
                )}
                {item.workHours && (
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3 h-3" /> {item.workHours}
                  </span>
                )}
                {item.specialtyOrTariff && <span>Tarif: {item.specialtyOrTariff}</span>}
                {item.leaderOrManager && <span>Məsul: {item.leaderOrManager}</span>}
                {item.mapLink && (
                  <a
                    href={item.mapLink}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-0.5 text-teal-600 font-bold"
                  >
                    Xəritə <ExternalLink className="w-2.5 h-2.5" />
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
        </>
      )}
      </div>
    </div>
  );
}
