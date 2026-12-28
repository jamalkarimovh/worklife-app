import {
  BriefcaseBusiness,
  CheckCircle2,
  Headphones,
  MessageSquareHeart,
  PackageCheck,
  ShieldCheck,
  Store,
  Truck,
  Users,
  Wrench,
} from 'lucide-react';
import {
  loadSupportMessages,
  loadUserSuggestions,
  STAFF_ROLE_TEMPLATES,
  type JobListing,
  type MarketPromotion,
  type MarketStoreItem,
  type MaterialOrder,
  type StaffMemberAccount,
  type StaffRoleId,
} from '../../services/worklifeStore.ts';
import type { PublicUserDirectoryEntry } from '../auth/AuthContext.tsx';
import { formatJobStatusAz, formatOrderStatusAz } from './adminLabels.ts';
import { StaffRoleIcon } from './StaffRoleIcons.tsx';

export const ORDERED_STAFF_PANEL_ITEMS: Array<{
  roleId: StaffRoleId;
  shortLabel: string;
  fullLabel: string;
}> = [
  { roleId: 'operator_dispatch_tech', shortLabel: 'Operator', fullLabel: 'Operator Panel' },
  { roleId: 'director', shortLabel: 'Direktor', fullLabel: 'Direktor Panel' },
  { roleId: 'marketing_analytics', shortLabel: 'Marketinq', fullLabel: 'Marketinq Panel' },
  { roleId: 'partner_kyc', shortLabel: 'KYC', fullLabel: 'Tərəfdaş & KYC' },
  { roleId: 'finance_accounting', shortLabel: 'Maliyyə', fullLabel: 'Maliyyə Panel' },
  { roleId: 'hr_manager', shortLabel: 'HR', fullLabel: 'HR Panel' },
  { roleId: 'moderation_safety', shortLabel: 'Moderasiya', fullLabel: 'Moderasiya Panel' },
  { roleId: 'dispute_legal', shortLabel: 'Arbitraj', fullLabel: 'Arbitraj Panel' },
];

interface AdminOverviewLiveCommandDeckProps {
  users: PublicUserDirectoryEntry[];
  onlineUsersCount: number;
  onlineWorkersCount: number;
  onlineCouriersCount: number;
  jobs: JobListing[];
  orders: MaterialOrder[];
  marketStores: MarketStoreItem[];
  marketPromos: MarketPromotion[];
  staffAccounts: StaffMemberAccount[];
  onOpenUsersSection: () => void;
  onOpenJobsSection: (subTab?: 'listings' | 'orders') => void;
  onOpenStaffPanel: (roleId: StaffRoleId) => void;
}

export function AdminOverviewLiveCommandDeck({
  users,
  onlineUsersCount,
  onlineWorkersCount,
  onlineCouriersCount,
  jobs,
  orders,
  marketStores,
  marketPromos,
  staffAccounts,
  onOpenUsersSection,
  onOpenJobsSection,
  onOpenStaffPanel,
}: AdminOverviewLiveCommandDeckProps) {
  const employersCount = users.filter((u) =>
    (u.ownedPortals ?? [u.activePortal]).includes('employer')
  ).length;
  const workersCount = users.filter((u) =>
    (u.ownedPortals ?? [u.activePortal]).includes('worker')
  ).length;
  const couriersCount = users.filter((u) =>
    (u.ownedPortals ?? [u.activePortal]).includes('delivery')
  ).length;
  const activePromosCount = marketPromos.filter((p) => p.active).length;
  const openOrAssignedJobsCount = jobs.filter(
    (j) => j.status === 'open' || j.status === 'assigned'
  ).length;
  const completedJobsCount = jobs.filter((j) => j.status === 'completed').length;
  const activeStaffCount = staffAccounts.filter((s) => s.status === 'active').length;

  const recentJobs = jobs.slice(0, 5);
  const recentOrders = orders.slice(0, 4);
  const recentSupport = loadSupportMessages().slice(-3).reverse();
  const recentSuggestions = loadUserSuggestions().slice(0, 3);

  const summaryTiles = [
    {
      label: 'İşsahibi',
      value: String(employersCount),
      sub: `Cəmi üzv: ${users.length}`,
      colorClass: 'text-sky-300',
      borderClass: 'border-sky-500/45 hover:border-sky-400',
      icon: Users,
      onClick: onOpenUsersSection,
    },
    {
      label: 'Usta',
      value: String(workersCount),
      sub: `Onlayn: ${onlineWorkersCount}`,
      colorClass: 'text-teal-300',
      borderClass: 'border-teal-500/45 hover:border-teal-400',
      icon: Wrench,
      onClick: onOpenUsersSection,
    },
    {
      label: 'Market',
      value: String(marketStores.length),
      sub: `Aktiv reklam: ${activePromosCount}`,
      colorClass: 'text-amber-300',
      borderClass: 'border-amber-500/45 hover:border-amber-400',
      icon: Store,
      onClick: onOpenUsersSection,
    },
    {
      label: 'Kuryer',
      value: String(couriersCount),
      sub: `Onlayn: ${onlineCouriersCount}`,
      colorClass: 'text-pink-300',
      borderClass: 'border-pink-500/45 hover:border-pink-400',
      icon: Truck,
      onClick: onOpenUsersSection,
    },
    {
      label: 'Açıq / İcrada Elan',
      value: String(openOrAssignedJobsCount),
      sub: `Cəmi elan: ${jobs.length}`,
      colorClass: 'text-cyan-300',
      borderClass: 'border-cyan-500/45 hover:border-cyan-400',
      icon: BriefcaseBusiness,
      onClick: () => onOpenJobsSection('listings'),
    },
    {
      label: 'Tamamlanan İş',
      value: String(completedJobsCount),
      sub: `Onlayn indi: ${onlineUsersCount}`,
      colorClass: 'text-emerald-300',
      borderClass: 'border-emerald-500/45 hover:border-emerald-400',
      icon: CheckCircle2,
      onClick: () => onOpenJobsSection('listings'),
    },
    {
      label: 'Material Sifarişləri',
      value: String(orders.length),
      sub: `Çatdırılıb: ${orders.filter((o) => o.status === 'delivered').length}`,
      colorClass: 'text-orange-300',
      borderClass: 'border-orange-500/45 hover:border-orange-400',
      icon: PackageCheck,
      onClick: () => onOpenJobsSection('orders'),
    },
    {
      label: 'Aktiv Heyət (8 Rol)',
      value: `${activeStaffCount}/${staffAccounts.length}`,
      sub: 'Vəzifə panelləri',
      colorClass: 'text-yellow-300',
      borderClass: 'border-yellow-500/45 hover:border-yellow-400',
      icon: ShieldCheck,
      onClick: () => onOpenStaffPanel('director'),
    },
  ];

  return (
    <div
      data-testid="admin-overview-live-command-deck"
      className="space-y-2.5"
    >
      {/* 1. 4-Portal & Live Operational Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-8 gap-1.5">
        {summaryTiles.map((tile) => {
          const Icon = tile.icon;
          return (
            <button
              key={tile.label}
              type="button"
              onClick={tile.onClick}
              className={`!min-w-0 rounded-xl bg-[#0E1729] border ${tile.borderClass} px-2.5 py-2 text-left transition-colors cursor-pointer space-y-0.5`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-[9.5px] font-bold text-slate-300 truncate">
                  {tile.label}
                </span>
                <Icon className={`w-3.5 h-3.5 shrink-0 ${tile.colorClass}`} />
              </div>
              <p className={`text-lg font-black font-mono leading-tight tabular-nums ${tile.colorClass}`}>
                {tile.value}
              </p>
              <p className="text-[9px] text-slate-400 truncate">{tile.sub}</p>
            </button>
          );
        })}
      </div>

      {/* 2. 2-Column Live Activity Feed (Real-Time Synced) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5">
        {/* Recent Active Jobs */}
        <div className="rounded-2xl bg-[#111B2E] border border-[#293A57] p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-black text-white inline-flex items-center gap-1.5">
              <BriefcaseBusiness className="w-3.5 h-3.5 text-cyan-400" />
              Son Aktiv Elanlar ({jobs.length})
            </h3>
            <button
              type="button"
              onClick={() => onOpenJobsSection('listings')}
              className="!min-w-0 px-2 py-0.5 rounded-lg bg-[#0E1729] border border-cyan-500/50 text-cyan-300 text-[10px] font-bold cursor-pointer"
            >
              Hamısı →
            </button>
          </div>
          <div className="space-y-1.5 max-h-[210px] overflow-auto wl-desktop-scroll">
            {recentJobs.length === 0 ? (
              <p className="text-[11px] text-slate-400 py-2">Hələ elan əlavə edilməyib.</p>
            ) : (
              recentJobs.map((j) => (
                <button
                  key={j.id}
                  type="button"
                  onClick={() => onOpenJobsSection('listings')}
                  className="w-full !min-w-0 p-2 rounded-xl bg-[#0E1729] hover:bg-[#15223B] border border-[#1E293B] flex items-center justify-between gap-2 text-left cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold text-white truncate">
                      #{j.jobNumber} · {j.title}
                    </p>
                    <p className="text-[9.5px] text-slate-400 truncate">
                      {j.employerName} · {j.exactAddressNote || 'Bakı'}
                    </p>
                  </div>
                  <div className="text-right shrink-0 space-y-0.5">
                    <span className="inline-block px-1.5 py-0.5 rounded bg-slate-800 text-sky-300 text-[9px] font-bold">
                      {formatJobStatusAz(j.status)}
                    </span>
                    <p className="text-[10px] font-mono font-black text-emerald-300">
                      {j.priceNegotiable ? 'Razılaşma' : `${j.price} ${j.currencySymbol || '₼'}`}
                    </p>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>

        {/* Recent Material Orders & Support Activity */}
        <div className="rounded-2xl bg-[#111B2E] border border-[#293A57] p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-black text-white inline-flex items-center gap-1.5">
              <Headphones className="w-3.5 h-3.5 text-amber-400" />
              Son Sifarişlər &amp; Canlı Dəstək
            </h3>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onOpenJobsSection('orders')}
                className="!min-w-0 px-2 py-0.5 rounded-lg bg-[#0E1729] border border-orange-500/50 text-orange-300 text-[10px] font-bold cursor-pointer"
              >
                Sifarişlər
              </button>
              <button
                type="button"
                onClick={() => onOpenStaffPanel('operator_dispatch_tech')}
                className="!min-w-0 px-2 py-0.5 rounded-lg bg-[#0E1729] border border-sky-500/50 text-sky-300 text-[10px] font-bold cursor-pointer"
              >
                Operator Panel →
              </button>
            </div>
          </div>

          <div className="space-y-1.5 max-h-[210px] overflow-auto wl-desktop-scroll">
            {recentOrders.map((o) => (
              <div
                key={o.id}
                className="p-2 rounded-xl bg-[#0E1729] border border-[#1E293B] flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="text-[11px] font-bold text-white truncate">
                    {o.storeName} · #{o.jobNumber}
                  </p>
                  <p className="text-[9.5px] text-slate-400 truncate">
                    Usta: {o.workerName} · {o.itemsSummary}
                  </p>
                </div>
                <span className="px-1.5 py-0.5 rounded bg-slate-800 text-amber-300 text-[9px] font-bold shrink-0">
                  {formatOrderStatusAz(o.status)}
                </span>
              </div>
            ))}

            {recentSupport.map((m) => (
              <div
                key={m.id}
                className="p-2 rounded-xl bg-[#0B1526] border border-sky-900/60 flex items-start justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="text-[10px] font-bold text-sky-300">
                    Canlı dəstək ({m.from === 'user' ? 'İstifadəçi' : 'Operator'})
                  </p>
                  <p className="text-[10.5px] text-slate-200 truncate">{m.text}</p>
                </div>
                <span className="text-[9px] text-slate-500 shrink-0">{m.time}</span>
              </div>
            ))}

            {recentSuggestions.map((s) => (
              <div
                key={s.id}
                className="p-2 rounded-xl bg-[#0B1526] border border-pink-900/50 flex items-start justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="text-[10px] font-bold text-pink-300 inline-flex items-center gap-1">
                    <MessageSquareHeart className="w-3 h-3" /> İstifadəçi təklifi
                  </p>
                  <p className="text-[10.5px] text-slate-200 truncate">{s.text}</p>
                </div>
                <span className="text-[9px] text-slate-500 shrink-0">{s.time}</span>
              </div>
            ))}

            {recentOrders.length === 0 &&
              recentSupport.length === 0 &&
              recentSuggestions.length === 0 && (
                <p className="text-[11px] text-slate-400 py-2">
                  Hazırda yeni sifariş və ya dəstək müraciəti yoxdur.
                </p>
              )}
          </div>
        </div>
      </div>

      {/* 3. Quick Launch Strip for All 8 Staff Role Panels */}
      <div className="rounded-2xl bg-[#111B2E] border border-[#293A57] p-3 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-black text-white uppercase tracking-wide">
            Vəzifə Panellərinə Sürətli Keçid (8 Şöbə)
          </h3>
          <span className="text-[10px] font-semibold text-slate-400">
            İstənilən paneli tam rejimdə açın
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-8 gap-1.5">
          {ORDERED_STAFF_PANEL_ITEMS.map((item) => {
            const tpl = STAFF_ROLE_TEMPLATES[item.roleId];
            const activeCount = staffAccounts.filter(
              (s) => s.roleId === item.roleId && s.status === 'active'
            ).length;
            return (
              <button
                key={item.roleId}
                type="button"
                data-testid={`admin-deck-staff-panel-${item.roleId}`}
                onClick={() => onOpenStaffPanel(item.roleId)}
                className="!min-w-0 rounded-xl bg-[#0E1729] hover:bg-[#17233B] border px-2 py-2 flex flex-col items-start gap-1 text-left transition-colors cursor-pointer"
                style={{ borderColor: `${tpl.accentHex}88` }}
              >
                <div className="w-full flex items-center justify-between gap-1">
                  <span style={{ color: tpl.accentHex }}>
                    <StaffRoleIcon roleId={item.roleId} className="w-3.5 h-3.5 shrink-0" />
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-slate-800 text-[8.5px] font-mono font-bold text-slate-200">
                    {activeCount}
                  </span>
                </div>
                <span className="text-[10px] font-extrabold text-white leading-tight truncate w-full">
                  {item.fullLabel}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
