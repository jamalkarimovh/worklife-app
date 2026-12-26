import { useState, type FormEvent } from 'react';
import { Crosshair, Store } from 'lucide-react';
import { AZERBAIJAN_REGIONS, type Coordinates } from '../../../core/countryConfig.ts';

interface StoreCreatorFormProps {
  defaultPhone?: string;
  defaultWhatsapp?: string;
  onCreate: (payload: {
    name: string;
    specialtyAz: string;
    address: string;
    coords: Coordinates;
    phone?: string;
    whatsapp?: string;
    workHours?: string;
    deliveryMinutes?: number;
  }) => void;
  onCancel: () => void;
}

export function StoreCreatorForm({
  defaultPhone,
  defaultWhatsapp,
  onCreate,
  onCancel,
}: StoreCreatorFormProps) {
  const [name, setName] = useState('');
  const [specialtyAz, setSpecialtyAz] = useState('');
  const [regionId, setRegionId] = useState(AZERBAIJAN_REGIONS[0].id);
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState(defaultPhone || '');
  const [workHours, setWorkHours] = useState('09:00 – 20:00');
  const [deliveryMinutes, setDeliveryMinutes] = useState('25');
  const [customCoords, setCustomCoords] = useState<Coordinates | null>(null);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedRegion =
    AZERBAIJAN_REGIONS.find((r) => r.id === regionId) ?? AZERBAIJAN_REGIONS[0];

  const handleUseGps = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setError('Bu cihazda GPS əlçatan deyil, şəhər/rayon seçin.');
      return;
    }
    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCustomCoords({
          lat: Number(pos.coords.latitude.toFixed(5)),
          lng: Number(pos.coords.longitude.toFixed(5)),
        });
        setGpsLoading(false);
        setError(null);
      },
      () => {
        setGpsLoading(false);
        setError('GPS icazəsi alınmadı — seçilmiş şəhər koordinatı istifadə olunacaq.');
      },
      { enableHighAccuracy: true, timeout: 7000 }
    );
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !address.trim()) {
      setError('Mağaza adını və ünvanını daxil edin.');
      return;
    }
    setError(null);
    onCreate({
      name: name.trim(),
      specialtyAz: specialtyAz.trim() || 'Elektrik, santexnika və tikinti materialları',
      address: `${selectedRegion.nameAz}, ${address.trim()}`,
      coords: customCoords ?? selectedRegion.coords,
      phone: phone.trim() || undefined,
      whatsapp: defaultWhatsapp || phone.trim() || undefined,
      workHours: workHours.trim() || '09:00 – 20:00',
      deliveryMinutes: Math.max(10, Math.min(90, Number(deliveryMinutes) || 25)),
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      data-testid="store-creator-form"
      className="p-3.5 rounded-2xl bg-white dark:bg-[#1E293B] border border-amber-300 dark:border-amber-700 space-y-2.5 shadow-xs"
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
          <Store className="w-3.5 h-3.5 text-amber-600" />
          <span>Yeni Mağaza / Filial Yarat</span>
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
        data-testid="store-name-input"
        maxLength={80}
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Mağaza adı (məs: BakuElektrik Təchizat)"
        className="w-full min-h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-amber-500"
      />

      <input
        type="text"
        data-testid="store-specialty-input"
        maxLength={140}
        value={specialtyAz}
        onChange={(e) => setSpecialtyAz(e.target.value)}
        placeholder="İxtisaslaşma (məs: Kabel, kombi, santexnika, boya)"
        className="w-full min-h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-amber-500"
      />

      <div className="grid grid-cols-2 gap-2">
        <select
          aria-label="Şəhər / Rayon"
          data-testid="store-region-select"
          value={regionId}
          onChange={(e) => {
            setRegionId(e.target.value);
            setCustomCoords(null);
          }}
          className="min-h-10 px-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-amber-500"
        >
          {AZERBAIJAN_REGIONS.map((r) => (
            <option key={r.id} value={r.id}>
              {r.nameAz}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={handleUseGps}
          disabled={gpsLoading}
          className="min-h-10 px-2.5 rounded-xl bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 text-sky-700 dark:text-sky-300 text-[11px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
        >
          <Crosshair className="w-3.5 h-3.5" />
          <span>{gpsLoading ? 'GPS...' : customCoords ? 'GPS təyin edildi' : 'GPS Koordinat'}</span>
        </button>
      </div>

      <input
        type="text"
        data-testid="store-address-input"
        maxLength={120}
        value={address}
        onChange={(e) => setAddress(e.target.value)}
        placeholder="Küçə, bina və ya bazar (məs: Dərnəgül tikinti bazarı, korpus 4)"
        className="w-full min-h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-amber-500"
      />

      <div className="grid grid-cols-3 gap-2">
        <input
          type="text"
          maxLength={30}
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="Telefon (+994 XX XXX XX XX)"
          className="min-h-9 px-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px] text-slate-900 dark:text-white outline-none"
        />
        <input
          type="text"
          maxLength={30}
          value={workHours}
          onChange={(e) => setWorkHours(e.target.value)}
          placeholder="09:00 – 20:00"
          className="min-h-9 px-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px] text-slate-900 dark:text-white outline-none"
        />
        <input
          type="number"
          min={10}
          max={90}
          value={deliveryMinutes}
          onChange={(e) => setDeliveryMinutes(e.target.value)}
          placeholder="Çatdırılma (dəq)"
          className="min-h-9 px-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px] text-slate-900 dark:text-white outline-none"
        />
      </div>

      {error && (
        <p role="alert" className="text-[11px] font-semibold text-rose-600 dark:text-rose-400">
          {error}
        </p>
      )}

      <button
        type="submit"
        data-testid="submit-create-store-btn"
        className="w-full min-h-10 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-extrabold cursor-pointer"
      >
        Mağazanı Yarat və Xəritəyə Əlavə Et
      </button>
    </form>
  );
}
