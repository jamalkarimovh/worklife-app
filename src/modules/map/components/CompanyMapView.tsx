import { useState } from 'react';
import { Building2, Map as MapIcon } from 'lucide-react';
import { useI18n } from '../../../core/locales/i18n.tsx';
import { CompanyB2BModule } from '../../company/CompanyB2BModule.tsx';

export function CompanyMapView({
  renderMapCanvas,
  onShowToast = () => {},
}: {
  renderMapCanvas: () => React.ReactNode;
  onShowToast?: (msg: string) => void;
}) {
  const { t } = useI18n();
  const [showMap, setShowMap] = useState(false);

  return (
    <div className="space-y-3 pb-4">
      <div className="mx-3 mt-2 flex justify-end">
        <button
          type="button"
          onClick={() => setShowMap((v) => !v)}
          className="px-3 py-1.5 rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-800 text-[11px] font-extrabold text-teal-700 dark:text-teal-300 inline-flex items-center gap-1.5 cursor-pointer"
        >
          {showMap ? <Building2 className="w-3.5 h-3.5" /> : <MapIcon className="w-3.5 h-3.5" />}
          <span>{showMap ? t('portal.company.title') : t('nav.map')}</span>
        </button>
      </div>

      {showMap ? renderMapCanvas() : <CompanyB2BModule onShowToast={onShowToast} />}
    </div>
  );
}
