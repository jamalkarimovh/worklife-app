import { BriefcaseBusiness, Building2, Check, Lock, Plus, Store, Truck, Wrench } from 'lucide-react';
import { SUBSCRIPTION_TIERS, type PortalId } from '../../../core/countryConfig.ts';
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
  const currentTier = account.subscriptionTier ?? 'standart';
  const tierConfig = SUBSCRIPTION_TIERS[currentTier] ?? SUBSCRIPTION_TIERS.standart;
  const ownedPortals = (account.ownedPortals ?? [activePortal]) as PortalId[];

  const portals: Array<{ id: PortalId; label: string; icon: typeof Wrench }> = [
    { id: 'employer', label: t('portal.employer.title'), icon: BriefcaseBusiness },
    { id: 'worker', label: t('portal.worker.title'), icon: Wrench },
    { id: 'market', label: t('portal.market.title'), icon: Store },
    { id: 'delivery', label: t('portal.delivery.title'), icon: Truck },
    { id: 'company', label: t('portal.company.title'), icon: Building2 },
  ];

  return (
    <div className="p-3.5 rounded-2xl bg-white dark:bg-[#1E293B] border border-slate-200/90 dark:border-slate-800 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
          Profillərim ({ownedPortals.length} / {tierConfig.maxOwnedPortals} bölmə)
        </p>
        <span className="text-[10px] font-bold text-teal-600 dark:text-teal-400">
          Sinxron ({account.roleProfilesSyncedAtIso ? 'Aktiv' : 'Hazır'})
        </span>
      </div>
      <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
        {tierConfig.title} paketi ilə maksimum {tierConfig.maxOwnedPortals} bölməyə sahib ola və
        keçid edə bilərsiniz. Şəxsi məlumatlarınız bütün bölmələrdə sinxronlaşdırılır.
      </p>

      <div className="grid grid-cols-2 gap-2">
        {portals.map((p) => {
          const Icon = p.icon;
          const isCompanyLocked = p.id === 'company';
          const active = !isCompanyLocked && activePortal === p.id;
          const isOwned = !isCompanyLocked && ownedPortals.includes(p.id);
          return (
            <div
              key={p.id}
              className={`p-2 rounded-xl border text-xs font-bold flex items-center justify-between gap-1 transition-colors ${
                isCompanyLocked
                  ? 'bg-slate-100/80 dark:bg-slate-900/40 text-slate-400 dark:text-slate-500 border-slate-200 dark:border-slate-800'
                  : active
                    ? 'bg-teal-600 text-white border-teal-600'
                    : isOwned
                      ? 'bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-100 border-teal-300 dark:border-teal-700'
                      : 'bg-slate-50/70 dark:bg-slate-900/40 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-800'
              }`}
            >
              <button
                type="button"
                disabled={isCompanyLocked}
                onClick={() => !isCompanyLocked && onChangePortal(p.id)}
                className={`flex-1 min-w-0 flex items-center gap-1.5 text-left ${
                  isCompanyLocked ? 'cursor-not-allowed' : 'cursor-pointer'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{p.label}</span>
              </button>
              <button
                type="button"
                disabled={isCompanyLocked}
                aria-label={`${p.label} aktivlik açarı`}
                onClick={() => {
                  if (isCompanyLocked) return;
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
                className={`min-w-6 min-h-6 px-1.5 rounded-md text-[10px] font-extrabold shrink-0 flex items-center justify-center ${
                  isCompanyLocked
                    ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 cursor-not-allowed'
                    : active
                      ? 'bg-white/20 text-white cursor-pointer'
                      : isOwned
                        ? 'bg-teal-100 text-teal-800 dark:bg-teal-900/60 dark:text-teal-200 cursor-pointer'
                        : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-300 cursor-pointer'
                }`}
              >
                {isCompanyLocked ? (
                  <Lock className="w-3 h-3" />
                ) : isOwned ? (
                  <Check className="w-3 h-3" />
                ) : (
                  <Plus className="w-3 h-3" />
                )}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
