import { useState, type FormEvent } from 'react';
import { Users } from 'lucide-react';
import { getActiveCountry } from '../../../core/countryConfig.ts';
import { useI18n } from '../../../core/locales/i18n.tsx';
import type { ProfessionId } from '../../../services/worklifeStore.ts';
import { ModalSheet } from '../../../shared/components/ModalSheet.tsx';
import { PROFESSIONS_LIST } from '../../professions/ProfessionsModule.tsx';

interface CreateCrewJobModalProps {
  onCreateCrewJob: (payload: {
    professionId: ProfessionId;
    title: string;
    exactAddressNote: string;
    price: number;
    requiredWorkers: number;
  }) => void;
  onClose: () => void;
}

export function CreateCrewJobModal({ onCreateCrewJob, onClose }: CreateCrewJobModalProps) {
  const { t } = useI18n();
  const country = getActiveCountry('AZ');

  const [crewTitle, setCrewTitle] = useState('');
  const [crewProfession, setCrewProfession] = useState<ProfessionId>('electrician');
  const [crewCount, setCrewCount] = useState(5);
  const [crewAddress, setCrewAddress] = useState('Nərimanov r., Atatürk pr. 15');
  const [crewPrice, setCrewPrice] = useState('50');

  const safeUnitPrice = Math.max(10, Math.round(Number(crewPrice) || 50));

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onCreateCrewJob({
      professionId: crewProfession,
      title: crewTitle.trim() || `${crewCount} nəfərlik briqada işi (${t(`prof.${crewProfession}`)})`,
      exactAddressNote: crewAddress.trim() || 'Bakı, Nərimanov r.',
      price: safeUnitPrice,
      requiredWorkers: crewCount,
    });
    setCrewTitle('');
    onClose();
  };

  return (
    <ModalSheet
      title="Komanda / Briqada Yığ"
      icon={<Users className="w-4 h-4 text-amber-600" />}
      headerClassName="bg-amber-50/70 dark:bg-amber-950/30"
      panelClassName="border-amber-300 dark:border-amber-700"
      closeLabel={t('common.close')}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-3">
        <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
          Böyük obyekt, təmir və ya tikinti işləri üçün eyni anda bir neçə ustanı komandaya yığın.
        </p>

        <div className="space-y-1">
          <label
            htmlFor="crew-job-title"
            className="text-[11px] font-bold text-slate-600 dark:text-slate-400"
          >
            İşin adı
          </label>
          <input
            id="crew-job-title"
            type="text"
            maxLength={180}
            value={crewTitle}
            onChange={(e) => setCrewTitle(e.target.value)}
            placeholder="Məs: Yeni ofisin tam elektrik və şəbəkə montajı"
            className="w-full min-h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-amber-500"
          />
        </div>

        <div className="space-y-1">
          <p className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
            Lazım olan usta sayı
          </p>
          <div className="grid grid-cols-5 gap-1.5">
            {[2, 3, 5, 8, 10].map((cnt) => (
              <button
                key={cnt}
                type="button"
                onClick={() => setCrewCount(cnt)}
                className={`min-h-9 rounded-xl text-xs font-extrabold border cursor-pointer ${
                  crewCount === cnt
                    ? 'bg-amber-500 text-slate-950 border-amber-500'
                    : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                }`}
              >
                {cnt}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1">
          <p className="text-[11px] font-bold text-slate-600 dark:text-slate-400">Peşə sahəsi</p>
          <div className="grid grid-cols-3 gap-1.5">
            {PROFESSIONS_LIST.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setCrewProfession(p.id)}
                className={`min-h-9 px-2 rounded-xl border text-[11px] font-bold truncate cursor-pointer ${
                  crewProfession === p.id
                    ? 'bg-teal-600 text-white border-teal-600'
                    : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                }`}
              >
                {t(p.titleKey)}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1">
            <label
              htmlFor="crew-job-address"
              className="text-[11px] font-bold text-slate-600 dark:text-slate-400"
            >
              Ünvan
            </label>
            <input
              id="crew-job-address"
              type="text"
              maxLength={140}
              value={crewAddress}
              onChange={(e) => setCrewAddress(e.target.value)}
              className="w-full min-h-10 px-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-amber-500"
            />
          </div>
          <div className="space-y-1">
            <label
              htmlFor="crew-job-price"
              className="text-[11px] font-bold text-slate-600 dark:text-slate-400"
            >
              Hər ustaya ({country.currencySymbol})
            </label>
            <input
              id="crew-job-price"
              type="number"
              min={10}
              max={50000}
              value={crewPrice}
              onChange={(e) => setCrewPrice(e.target.value)}
              className="w-full min-h-10 px-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-amber-500"
            />
          </div>
        </div>

        <button
          type="submit"
          className="w-full min-h-11 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-extrabold cursor-pointer"
        >
          {crewCount} Nəfərlik Komanda Elanını Paylaş ({safeUnitPrice * crewCount}{' '}
          {country.currencySymbol} cəmi)
        </button>
      </form>
    </ModalSheet>
  );
}
