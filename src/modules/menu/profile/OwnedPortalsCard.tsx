import { BriefcaseBusiness, Building2, Check, Plus, Store, Truck, Wrench } from 'lucide-react';
import type { PortalId } from '../../../core/countryConfig.ts';
import { useI18n } from '../../../core/locales/i18n.tsx';
import type { PublicUserAccount } from '../../../core/security.ts';

interface OwnedPortalsCardProps {
  account: PublicUserAccount;
  activePortal: PortalId;
  onChangePortal: (portal: PortalId) => void;
  onToggleOwnedPortal: (portal: PortalId) => { ok: boolean; error?: string };
  onShowToast: (msg: string) => void;
}

export function OwnedPortalsCard({
  account,
  activePortal,
  onChangePortal,
  onToggleOwnedPortal,
  onShowToast,
}: OwnedPortalsCardProps) {
  const { t } = useI18n();
  const isMgmt = account.accountType === 'admin' || account.accountType === 'super_admin';
  const rawOwned = (account.ownedPortals ?? [activePortal]) as PortalId[];
  const ownedPortals: PortalId[] = isMgmt
    ? ['employer', 'worker', 'market', 'delivery', 'company']
    : Array.from(new Set<PortalId>(['employer', ...rawOwned])).slice(0, 2);

  const portals: Array<{ id: PortalId; label: string; icon: typeof Wrench }> = [
    { id: 'employer', label: t('portal.employer.title'), icon: BriefcaseBusiness },
    { id: 'worker', label: t('portal.worker.title'), icon: Wrench },
    { id: 'market', label: t('portal.market.title'), icon: Store },
    { id: 'delivery', label: t('portal.delivery.title'), icon: Truck },
    { id: 'company', label: t('portal.company.title'), icon: Building2 },
  ].filter((p) => isMgmt || ownedPortals.includes(p.id as PortalId)) as Array<{
    id: PortalId;
    label: string;
    icon: typeof Wrench;
  }>;

  return (
    <div className="p-3.5 rounded-2xl bg-white dark:bg-[#1E293B] border border-slate-200/90 dark:border-slate-800 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
          Profillərim ({ownedPortals.length} bölmə)
        </p>
        <span className="text-[10px] font-bold text-teal-600 dark:text-teal-400">
          Sinxron ({account.roleProfilesSyncedAtIso ? 'Aktiv' : 'Hazır'})
        </span>
      </div>
      <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
        {isMgmt
          ? 'İdarə heyəti bütün bölmələr arasında sərbəst keçid edə bilər.'
          : 'İşsahibi bölməsi avtomatik açıqdır; yalnız qeydiyyatda seçdiyiniz bölmə aktiv görünür.'}
      </p>

      <div className="grid grid-cols-2 gap-2">
        {portals.map((p) => {
          const Icon = p.icon;
          const active = activePortal === p.id;
          const isOwned = ownedPortals.includes(p.id);
          return (
            <div
              key={p.id}
              data-testid={`owned-portal-chip-${p.id}`}
              className={`p-2 rounded-xl border text-xs font-bold flex items-center justify-between gap-1 transition-colors ${
                active
                  ? 'bg-teal-600 text-white border-teal-600'
                  : isOwned
                    ? 'bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-100 border-teal-300 dark:border-teal-700'
                    : 'bg-slate-50/70 dark:bg-slate-900/40 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-800'
              }`}
            >
              <button
                type="button"
                onClick={() => onChangePortal(p.id)}
                className="flex-1 min-w-0 flex items-center gap-1.5 text-left cursor-pointer"
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{p.label}</span>
              </button>
              <button
                type="button"
                aria-label={`${p.label} aktivlik açarı`}
                onClick={() => {
                  const res = onToggleOwnedPortal(p.id);
                  if (!res.ok) {
                    onShowToast(res.error || 'Limit doludur');
                  } else {
                    onShowToast(
                      isOwned
                        ? `${p.label} deaktiv edildi`
                        : `${p.label} bölməsi profilinizə əlavə edildi!`
                    );
                  }
                }}
                className={`min-w-6 min-h-6 px-1.5 rounded-md text-[10px] font-extrabold shrink-0 flex items-center justify-center cursor-pointer ${
                  active
                    ? 'bg-white/20 text-white'
                    : isOwned
                      ? 'bg-teal-100 text-teal-800 dark:bg-teal-900/60 dark:text-teal-200'
                      : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {isOwned ? <Check className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
