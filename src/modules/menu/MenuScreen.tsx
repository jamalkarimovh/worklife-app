import { Archive, ArrowRight, Building2, Lock, MapPin, MessageCircle, Store, Wrench } from 'lucide-react';
import { getActiveCountry, type Coordinates, type PortalId } from '../../core/countryConfig.ts';
import { useI18n } from '../../core/locales/i18n.tsx';
import { calculateDistanceKm } from '../../services/mobilityService.ts';
import {
  MARKET_STORES,
  createMaterialOrder,
  type JobListing,
  type MaterialOrder,
  type ProfessionId,
} from '../../services/worklifeStore.ts';
import { useAuth } from '../auth/AuthModule.tsx';
import { MarketArchiveView } from '../market/components/MarketArchiveView.tsx';
import { MarketModule } from '../market/MarketModule.tsx';
import { ProfessionsModule } from '../professions/ProfessionsModule.tsx';

export type MenuSubView = 'hub' | 'markets' | 'professions' | 'company' | 'market_archive';

interface MenuScreenProps {
  subView: MenuSubView;
  onChangeSubView: (v: MenuSubView) => void;
  activePortal: PortalId;
  jobs: JobListing[];
  orders: MaterialOrder[];
  userCoords?: Coordinates;
  selectedProfession: ProfessionId | 'all';
  openCountsByProfession: Record<string, number>;
  onSelectProfession: (prof: ProfessionId | 'all') => void;
  onOrdersChanged: (next: MaterialOrder[]) => void;
  onProceedToMap: () => void;
  onShowToast: (msg: string) => void;
}

export function MenuScreen({
  subView,
  onChangeSubView,
  activePortal,
  jobs,
  orders,
  userCoords,
  selectedProfession,
  openCountsByProfession,
  onSelectProfession,
  onOrdersChanged,
  onProceedToMap,
  onShowToast,
}: MenuScreenProps) {
  const { t } = useI18n();
  const { account, contactPhone } = useAuth();

  if (subView === 'markets') {
    return (
      <div className="space-y-1">
        <div className="px-4 pt-3">
          <button
            type="button"
            onClick={() => onChangeSubView('hub')}
            className="text-xs font-bold text-teal-600 dark:text-teal-400 hover:underline cursor-pointer"
          >
            ← {t('nav.menu')}
          </button>
        </div>
        <MarketModule
          activePortal={activePortal}
          jobs={jobs}
          orders={orders}
          onOrdersChanged={onOrdersChanged}
          onProceedToMap={onProceedToMap}
          onShowToast={onShowToast}
        />
      </div>
    );
  }

  if (subView === 'professions') {
    return (
      <div className="space-y-1">
        <div className="px-4 pt-3">
          <button
            type="button"
            onClick={() => onChangeSubView('hub')}
            className="text-xs font-bold text-teal-600 dark:text-teal-400 hover:underline cursor-pointer"
          >
            ← {t('nav.menu')}
          </button>
        </div>
        <ProfessionsModule
          selectedProfession={selectedProfession}
          openCountsByProfession={openCountsByProfession}
          onSelectProfession={onSelectProfession}
          onProceedToMap={onProceedToMap}
        />
      </div>
    );
  }

  if (subView === 'market_archive') {
    return (
      <div className="p-4 space-y-3">
        <button
          type="button"
          onClick={() => onChangeSubView('hub')}
          className="text-xs font-bold text-teal-600 dark:text-teal-400 hover:underline cursor-pointer"
        >
          ← {t('nav.menu')}
        </button>
        <h1 className="font-display text-base font-extrabold text-slate-900 dark:text-white">
          Market Tarixçə / Arxiv
        </h1>
        <MarketArchiveView inline orders={orders} onShowToast={onShowToast} />
      </div>
    );
  }

  if (subView === 'company') {
    return (
      <div className="space-y-3 p-4">
        <button
          type="button"
          onClick={() => onChangeSubView('hub')}
          className="text-xs font-bold text-teal-600 dark:text-teal-400 hover:underline cursor-pointer"
        >
          ← {t('nav.menu')}
        </button>
        <div
          data-testid="company-coming-soon-notice"
          className="p-5 rounded-2xl bg-slate-50 dark:bg-[#1E293B] border-2 border-dashed border-amber-300 dark:border-amber-700 text-center space-y-2"
        >
          <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 text-[10.5px] font-extrabold">
            <Lock className="w-3 h-3" />
            <span>Gələcəkdə mümkün olacaq</span>
          </div>
          <h2 className="font-display text-sm font-extrabold text-slate-900 dark:text-white">
            Şirkətlər Bölməsi Deaktivdir
          </h2>
          <p className="text-[11px] text-slate-600 dark:text-slate-400">
            Şirkətlər (B2B) və BigEye sistemi növbəti mərhələdə aktivləşdiriləcək.
          </p>
        </div>
      </div>
    );
  }

  const cards: Array<{
    id: Exclude<MenuSubView, 'hub'>;
    title: string;
    desc: string;
    icon: typeof Store;
    tone: string;
    badge?: number;
  }> = [
    {
      id: 'markets',
      title: t('menu.marketsCard'),
      desc: t('menu.marketsCardDesc'),
      icon: Store,
      tone: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
      badge: orders.filter((o) => o.status === 'requested' || o.status === 'employer_approved')
        .length,
    },
    {
      id: 'professions',
      title: t('menu.professionsCard'),
      desc: t('menu.professionsCardDesc'),
      icon: Wrench,
      tone: 'bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-950/60 dark:text-teal-300 dark:border-teal-800',
    },
    {
      id: 'company',
      title: t('menu.companyCard'),
      desc: t('menu.companyCardDesc'),
      icon: Building2,
      tone: 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800',
    },
  ];

  const currentUid = account?.uid ?? 'demo_worker_01';
  const currentName = account?.displayName ?? 'Usta';
  const approvedMarketJob = jobs.find(
    (j) =>
      j.status === 'assigned' &&
      j.showMarketsToWorker !== false &&
      (j.selectedWorkerId === currentUid ||
        j.approvedWorkerIds?.includes(currentUid) ||
        j.reservations.some((r) => r.workerId === currentUid && r.status === 'approved'))
  );
  const originCoords =
    approvedMarketJob?.exactCoords ?? userCoords ?? getActiveCountry().defaultCenter;
  const nearbyMarkets = MARKET_STORES.map((store) => ({
    store,
    distKm: calculateDistanceKm(originCoords, store.coords),
  })).sort((a, b) => a.distKm - b.distKm);

  return (
    <div className="p-4 space-y-4">
      <div className="space-y-1">
        <h1 className="font-display text-lg font-extrabold text-slate-900 dark:text-white">
          {t('menu.heading')}
        </h1>
        <p className="text-xs text-slate-600 dark:text-slate-400">{t('menu.subheading')}</p>
      </div>

      {activePortal === 'worker' && approvedMarketJob && (
        <div
          data-testid="menu-nearby-markets"
          className="p-3.5 rounded-2xl bg-amber-50/90 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800 space-y-2.5"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <Store className="w-4 h-4 text-amber-600 shrink-0" />
              <h2 className="font-display text-xs font-extrabold text-amber-950 dark:text-amber-200 truncate">
                Yaxınlıqdakı Marketlər (#{approvedMarketJob.jobNumber})
              </h2>
            </div>
            <span className="px-2 py-0.5 rounded-full bg-amber-500 text-slate-950 text-[10px] font-extrabold shrink-0">
              {nearbyMarkets.length}
            </span>
          </div>

          <div className="space-y-2">
            {nearbyMarkets.map(({ store, distKm }) => {
              const formattedDist =
                distKm < 1 ? `${Math.round(distKm * 1000)} m` : `${distKm.toFixed(1)} km`;
              const existingOrder = orders.find(
                (o) =>
                  o.jobId === approvedMarketJob.id &&
                  o.storeId === store.id &&
                  o.status !== 'rejected'
              );
              return (
                <div
                  key={store.id}
                  data-testid={`menu-market-item-${store.id}`}
                  className="p-2.5 rounded-xl bg-white dark:bg-[#1E293B] border border-amber-200/80 dark:border-slate-700 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                      {store.name}
                    </p>
                    <p className="text-[10.5px] text-slate-500 dark:text-slate-400 flex items-center gap-1 truncate">
                      <MapPin className="w-3 h-3 text-rose-500 shrink-0" />
                      <span className="truncate">{store.address}</span>
                    </p>
                    <p className="text-[10.5px] font-bold text-amber-700 dark:text-amber-300 mt-0.5">
                      Məsafə: {formattedDist} · ~{store.deliveryMinutes} dəq
                    </p>
                  </div>

                  {existingOrder ? (
                    <span className="px-2.5 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 text-[10.5px] font-bold shrink-0">
                      {existingOrder.status === 'requested' ? 'Göndərildi' : 'Təsdiqləndi'}
                    </span>
                  ) : (
                    <button
                      type="button"
                      data-testid={`menu-market-contact-${store.id}`}
                      onClick={() => {
                        const next = createMaterialOrder({
                          jobId: approvedMarketJob.id,
                          jobNumber: approvedMarketJob.jobNumber,
                          storeId: store.id,
                          storeName: store.name,
                          workerName: currentName,
                          workerPhone: contactPhone,
                          workerProfession: approvedMarketJob.professionId,
                          workerRating: account?.rating,
                          workerAvatarUrl: account?.avatarUrl,
                          employerName: approvedMarketJob.employerName,
                          jobAddress: approvedMarketJob.exactAddressNote,
                          jobCoords: approvedMarketJob.exactCoords,
                          itemsSummary: 'Usta ilə ilkin əlaqə — material siyahısı hazırlanır',
                          totalAmount: 25,
                          deliveryMethod: 'delivery',
                          paymentMethod: 'cash',
                          workerConfirmed: true,
                          actorUid: currentUid,
                        });
                        onOrdersChanged(next);
                        onShowToast(`${store.name} marketinə əlaqə bildirişi göndərildi!`);
                      }}
                      className="min-h-9 px-3 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-extrabold inline-flex items-center gap-1 shrink-0 cursor-pointer"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>Əlaqəyə gir</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="space-y-2.5">
        {activePortal === 'market' && (
          <button
            type="button"
            data-testid="menu-market-archive-card"
            onClick={() => onChangeSubView('market_archive')}
            className="w-full text-left p-4 rounded-2xl bg-amber-50/90 dark:bg-amber-950/30 border-2 border-amber-300 dark:border-amber-700 hover:border-amber-500 transition-all flex items-center justify-between gap-3 cursor-pointer"
          >
            <div className="flex items-start gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl border bg-amber-500 text-slate-950 border-amber-400 flex items-center justify-center shrink-0">
                <Archive className="w-5 h-5" />
              </div>
              <div className="min-w-0 space-y-0.5">
                <h2 className="font-display text-sm font-extrabold text-slate-900 dark:text-white">
                  Tarixçə / Arxiv (Yalnız Market)
                </h2>
                <p className="text-[11px] text-slate-600 dark:text-slate-300">
                  Sifarişlər, göndərilən mallar, kuryerlər, ustalar və tarix/saat filtri.
                </p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-amber-700 dark:text-amber-300 shrink-0" />
          </button>
        )}
        {cards.map((c) => {
          const Icon = c.icon;
          const isCompanyDeactivated = c.id === 'company';
          return (
            <button
              key={c.id}
              type="button"
              data-testid={`menu-card-${c.id}`}
              onClick={() => {
                if (isCompanyDeactivated) {
                  onShowToast('Şirkətlər bölməsi gələcəkdə mümkün olacaq');
                  onChangeSubView(c.id);
                  return;
                }
                onChangeSubView(c.id);
              }}
              className={`w-full text-left p-4 rounded-2xl border transition-all flex items-center justify-between gap-3 cursor-pointer ${
                isCompanyDeactivated
                  ? 'bg-slate-100/80 dark:bg-slate-900/50 border-slate-200 dark:border-slate-800 opacity-80'
                  : 'bg-white dark:bg-[#1E293B] border-slate-200/90 dark:border-slate-800 hover:border-teal-400'
              }`}
            >
              <div className="flex items-start gap-3 min-w-0">
                <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${c.tone}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                      {c.title}
                    </h2>
                    {isCompanyDeactivated && (
                      <span
                        data-testid="menu-company-coming-soon-badge"
                        className="px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 text-[9.5px] font-extrabold inline-flex items-center gap-1"
                      >
                        <Lock className="w-2.5 h-2.5" />
                        <span>Gələcəkdə mümkün olacaq</span>
                      </span>
                    )}
                    {!isCompanyDeactivated && c.badge !== undefined && c.badge > 0 && (
                      <span className="px-1.5 py-0.5 rounded-full bg-amber-500 text-slate-950 text-[10px] font-extrabold">
                        {c.badge}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                    {isCompanyDeactivated
                      ? 'Gələcəkdə mümkün olacaq — hazırda əsas fokus İşverən, Usta, Market və Kuryerdir.'
                      : c.desc}
                  </p>
                </div>
              </div>
              {isCompanyDeactivated ? (
                <Lock className="w-4 h-4 text-amber-600 shrink-0" />
              ) : (
                <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
