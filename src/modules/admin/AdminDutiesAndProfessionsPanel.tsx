import { useState } from 'react';
import {
  Activity,
  BriefcaseBusiness,
  Building2,
  Database,
  Headphones,
  Landmark,
  Lock,
  type LucideIcon,
  Search,
  Shield,
  Store,
  Truck,
  Wrench,
} from 'lucide-react';
import { AZ_PROFESSIONS_CATALOG } from '../../core/azMarketCatalog.ts';
import { azTranslations } from '../../core/locales/az.ts';
import {
  loadSupportOperators,
  toggleProfessionEnabledByAdmin,
  type AdminPermissionsConfig,
  type AdminSystemConfig,
  type CompanyEntityRecord,
  type JobListing,
  type MarketStoreItem,
} from '../../services/worklifeStore.ts';
import type { PublicUserDirectoryEntry } from '../auth/AuthContext.tsx';
import { AdminCornerHelp } from './adminCornerHelp.tsx';

interface AdminDutiesAndProfessionsPanelProps {
  accountUid: string;
  isSuperAdmin?: boolean;
  config: AdminSystemConfig;
  can?: (perm: keyof AdminPermissionsConfig) => boolean;
  users: PublicUserDirectoryEntry[];
  registeredEmployers: PublicUserDirectoryEntry[];
  registeredWorkers: PublicUserDirectoryEntry[];
  onlineWorkers: PublicUserDirectoryEntry[];
  registeredCouriers: PublicUserDirectoryEntry[];
  onlineCouriers: PublicUserDirectoryEntry[];
  marketStores: MarketStoreItem[];
  companies: CompanyEntityRecord[];
  jobs: JobListing[];
  onNavigateRole: (role: 'all' | 'employer' | 'worker' | 'delivery' | 'market' | 'company') => void;
  onOpenOperators?: () => void;
  onOpenFinance?: () => void;
  onOpenJobs?: () => void;
  onOpenAudit?: () => void;
  onOpenSuperAdmins?: () => void;
  onConfigUpdated: (next: AdminSystemConfig) => void;
  onShowToast: (msg: string) => void;
}

export function AdminDutiesAndProfessionsPanel({
  accountUid,
  isSuperAdmin = false,
  config,
  can,
  users,
  registeredEmployers,
  registeredWorkers,
  onlineWorkers,
  registeredCouriers,
  onlineCouriers,
  marketStores,
  companies,
  jobs,
  onNavigateRole,
  onOpenOperators,
  onOpenFinance,
  onOpenJobs,
  onOpenAudit,
  onOpenSuperAdmins,
  onConfigUpdated,
  onShowToast,
}: AdminDutiesAndProfessionsPanelProps) {
  const [subTab, setSubTab] = useState<'duties' | 'admin_roles' | 'professions'>('duties');
  const [profQuery, setProfQuery] = useState('');
  const checkPerm = (perm: keyof AdminPermissionsConfig) =>
    isSuperAdmin || (can ? can(perm) : Boolean(config.adminPermissions[perm]));

  const operators = loadSupportOperators();
  const disabledProfIds = config.systemSettings.disabledProfessionIds ?? [];

  const duties: Array<{
    id: string;
    title: string;
    roleFilter?: 'employer' | 'worker' | 'delivery' | 'market' | 'company';
    totalCount: number;
    onlineCount: number;
    summary: string;
    accent: string;
    icon: LucideIcon;
  }> = [
    {
      id: 'employer',
      title: 'İşsahibi Bölməsi',
      roleFilter: 'employer',
      totalCount: registeredEmployers.length,
      onlineCount: users.filter((u) => u.activePortal === 'employer').length,
      summary: 'Elan paylaşımı, usta təsdiqi, təhvil PIN-i və yekun ödəniş çeki.',
      accent: 'border-indigo-500/60 text-indigo-300',
      icon: BriefcaseBusiness,
    },
    {
      id: 'worker',
      title: 'Usta / İşçi Bölməsi',
      roleFilter: 'worker',
      totalCount: registeredWorkers.length,
      onlineCount: onlineWorkers.length,
      summary: 'İş rezervasiyası, ünvana marşrut, material sifarişi və usta qaiməsi.',
      accent: 'border-teal-500/60 text-teal-300',
      icon: Wrench,
    },
    {
      id: 'market',
      title: 'Marketlər & Satış Nöqtələri',
      roleFilter: 'market',
      totalCount: marketStores.length,
      onlineCount: marketStores.length,
      summary: 'Material kataloqu, kuryer çağırışı, 3 addımlı QR təhvil zənciri.',
      accent: 'border-amber-500/60 text-amber-300',
      icon: Store,
    },
    {
      id: 'delivery',
      title: 'Kuryer & Çatdırılma',
      roleFilter: 'delivery',
      totalCount: registeredCouriers.length,
      onlineCount: onlineCouriers.length,
      summary: 'Çatdım statusu, sabit QR skan təhvili və təhvil qaiməsi.',
      accent: 'border-sky-500/60 text-sky-300',
      icon: Truck,
    },
    {
      id: 'company',
      title: 'Şirkətlər, Obyektlər & Servislər',
      roleFilter: 'company',
      totalCount: companies.length,
      onlineCount: companies.length,
      summary: 'VÖEN, rəsmi obyekt qeydiyyatı, smeta/müqavilə və korporativ xidmətlər.',
      accent: 'border-violet-500/60 text-violet-300',
      icon: Building2,
    },
    {
      id: 'admins',
      title: 'İdarə Heyəti (Admin 1–10+)',
      totalCount: config.subAdmins.length + 1,
      onlineCount: config.subAdmins.filter((s) => s.status === 'active').length + 1,
      summary: 'Moderasiya, 360° Müfəttiş, sanksiyalar, limitsiz mətn və maliyyə nəzarəti.',
      accent: 'border-amber-400/70 text-amber-200',
      icon: Shield,
    },
    {
      id: 'operators',
      title: 'Dəstək Operatorları',
      totalCount: operators.length,
      onlineCount: operators.filter((o) => o.status === 'online').length,
      summary: 'Canlı istifadəçi müraciətləri, ticket yönləndirmə və daxili yazışmalar.',
      accent: 'border-cyan-500/60 text-cyan-300',
      icon: Headphones,
    },
  ];

  const q = profQuery.trim().toLowerCase();
  const filteredProfessions = AZ_PROFESSIONS_CATALOG.filter((prof) => {
    const label = (azTranslations[prof.titleKey as keyof typeof azTranslations] || prof.id).toLowerCase();
    return !q || label.includes(q) || prof.id.toLowerCase().includes(q);
  });

  const adminRoleScopes: Array<{
    id: string;
    title: string;
    databaseScope: string;
    panelName: string;
    allowed: boolean;
    auditNote: string;
    icon: LucideIcon;
    accentClass: string;
    onOpen?: () => void;
  }> = [
    {
      id: 'super_admin',
      title: 'Baş Admin / Super Admin',
      databaseScope: 'Bütün Cədvəllər: Üzvlər, Maliyyə, Elanlar, Adminlər & Audit',
      panelName: 'Tam Sistem İdarəetməsi + Admin 1–10+',
      allowed: isSuperAdmin,
      auditNote: 'Bütün kritik əməliyyatlar kriptoqrafik audit zəncirində yazılır',
      icon: Shield,
      accentClass: 'border-amber-400/60 text-amber-300',
      onOpen: onOpenSuperAdmins,
    },
    {
      id: 'finance_admin',
      title: 'Maliyyə & Qaimə Admini',
      databaseScope: 'Cüzdan, Escrow, Bank Köçürmələri & Çek Bazası',
      panelName: 'Maliyyə, Ödəniş Təsdiqi & Qaimə Paneli',
      allowed: checkPerm('canViewFinance'),
      auditNote: 'Maliyyə təsdiqləri və bərpa edilən çeklər audit jurnalında izlənilir',
      icon: Landmark,
      accentClass: 'border-emerald-400/55 text-emerald-300',
      onOpen: onOpenFinance,
    },
    {
      id: 'jobs_moderator',
      title: 'Elan & Moderasiya Admini',
      databaseScope: 'Elanlar, Material Sifarişləri, Rəylər & Sanksiya Bazası',
      panelName: 'Elan Moderasiyası, Sanksiya & Bloklama Paneli',
      allowed: checkPerm('canManageJobs') || checkPerm('canManageUsers'),
      auditNote: 'Ban, silmə və mətn redaktələri 2-addımlı təsdiq və auditlə qorunur',
      icon: BriefcaseBusiness,
      accentClass: 'border-indigo-400/55 text-indigo-300',
      onOpen: onOpenJobs,
    },
    {
      id: 'support_admin',
      title: 'Dəstək & Operator Nəzarətçisi',
      databaseScope: 'Canlı Dəstək Ticketləri, Operatorlar & Mesaj Axını',
      panelName: 'Operatorlar Mərkəzi & Canlı Dəstək Paneli',
      allowed: checkPerm('canViewOperators'),
      auditNote: 'Operator cavab statusları və bilet yönləndirmələri izlənir',
      icon: Headphones,
      accentClass: 'border-sky-400/55 text-sky-300',
      onOpen: onOpenOperators,
    },
    {
      id: 'audit_analyst',
      title: 'Analitik & Audit Müfəttişi',
      databaseScope: 'Kriptoqrafik Audit Jurnalı & Real-Zamanlı Telemetriya',
      panelName: 'Audit İzləmə & Telemetriya Paneli',
      allowed: checkPerm('canViewAudit'),
      auditNote: 'Yalnız oxuma və təsdiqli eksport səlahiyyəti',
      icon: Activity,
      accentClass: 'border-cyan-400/55 text-cyan-300',
      onOpen: onOpenAudit,
    },
  ];

  return (
    <div data-testid="admin-duties-professions-panel" className="relative space-y-2.5 pt-1">
      <div className="grid grid-cols-3 gap-1.5">
        <div className="relative">
          <button
            type="button"
            data-testid="duties-subtab-roles"
            onClick={() => setSubTab('duties')}
            className={`w-full !min-w-0 min-h-9 pl-4 pr-1.5 rounded-xl text-[9.5px] font-extrabold border cursor-pointer ${
              subTab === 'duties'
                ? 'wl-btn-gold-360'
                : 'wl-btn-glass-slate text-slate-300'
            }`}
          >
            Vəzifələr ({duties.length})
          </button>
          <AdminCornerHelp k="duties_tab_roles" className="top-0.5 left-0.5" />
        </div>
        <div className="relative">
          <button
            type="button"
            data-testid="duties-subtab-admin-roles"
            onClick={() => setSubTab('admin_roles')}
            className={`w-full !min-w-0 min-h-9 pl-4 pr-1.5 rounded-xl text-[9.5px] font-extrabold border cursor-pointer ${
              subTab === 'admin_roles'
                ? 'wl-btn-cyan-open text-white'
              : 'wl-btn-glass-slate text-slate-300'
          }`}
        >
          Admin Rolları ({adminRoleScopes.length})
          </button>
          <AdminCornerHelp k="duties_tab_admin" className="top-0.5 left-0.5" />
        </div>
        <div className="relative">
          <button
            type="button"
            data-testid="duties-subtab-professions"
            onClick={() => setSubTab('professions')}
            className={`w-full !min-w-0 min-h-9 pl-4 pr-1.5 rounded-xl text-[9.5px] font-extrabold border cursor-pointer ${
              subTab === 'professions'
                ? 'wl-btn-glass-emerald text-emerald-200 border-emerald-400'
                : 'wl-btn-glass-slate text-slate-300'
            }`}
          >
            Peşələr ({AZ_PROFESSIONS_CATALOG.length})
          </button>
          <AdminCornerHelp k="duties_tab_professions" className="top-0.5 left-0.5" />
        </div>
      </div>

      {subTab === 'duties' ? (
        <div className="space-y-2">
          {duties.map((d) => {
            const Icon = d.icon;
            return (
              <div
                key={d.id}
                data-testid={`admin-duty-card-${d.id}`}
                className={`p-3 rounded-xl wl-cockpit-card border ${d.accent} flex items-start justify-between gap-2`}
              >
                <div className="min-w-0 space-y-0.5">
                  <p className="text-xs font-extrabold text-white inline-flex items-center gap-1.5">
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{d.title}</span>
                  </p>
                  <p className="text-[10.5px] text-slate-400 leading-snug">{d.summary}</p>
                  <p className="text-[10px] font-mono text-slate-300">
                    Qeydiyyatlı: <strong>{d.totalCount}</strong> · Onlayn/Aktiv:{' '}
                    <strong className="text-emerald-400">{d.onlineCount}</strong>
                  </p>
                </div>
                {d.roleFilter && (
                  <button
                    type="button"
                    onClick={() => onNavigateRole(d.roleFilter!)}
                    className="wl-btn-glass-slate !min-w-0 px-2.5 py-1.5 rounded-lg text-amber-300 text-[10px] font-extrabold shrink-0 cursor-pointer"
                  >
                    Bax
                  </button>
                )}
                {d.id === 'operators' && onOpenOperators && (
                  <button
                    type="button"
                    onClick={onOpenOperators}
                    className="wl-btn-glass-sky !min-w-0 px-2.5 py-1.5 rounded-lg text-cyan-200 text-[10px] font-extrabold shrink-0 cursor-pointer"
                  >
                    Aç
                  </button>
                )}
              </div>
            );
          })}
        </div>
      ) : subTab === 'admin_roles' ? (
        <div data-testid="admin-role-databases-list" className="space-y-2">
          {adminRoleScopes.map((role) => {
            const Icon = role.icon;
            return (
              <div
                key={role.id}
                data-testid={`admin-role-scope-${role.id}`}
                className={`p-3 rounded-xl wl-cockpit-card border ${role.accentClass} space-y-1.5`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-white inline-flex items-center gap-1.5">
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{role.title}</span>
                    </p>
                    <p className="text-[10px] text-sky-300 flex items-center gap-1 mt-0.5">
                      <Database className="w-3 h-3 shrink-0" />
                      <span>Baza: {role.databaseScope}</span>
                    </p>
                    <p className="text-[10px] text-slate-300 mt-0.5">
                      Panel: <strong>{role.panelName}</strong>
                    </p>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[8.5px] font-extrabold border shrink-0 ${
                      role.allowed
                        ? 'bg-emerald-950/75 border-emerald-500/55 text-emerald-300'
                        : 'bg-rose-950/75 border-rose-500/55 text-rose-300'
                    }`}
                  >
                    {role.allowed ? 'Səlahiyyət Açıq ✓' : 'Məhdud (Super Admin)'}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-700/50">
                  <span className="text-[9.5px] text-slate-400">{role.auditNote}</span>
                  {role.onOpen && (
                    <button
                      type="button"
                      disabled={!role.allowed}
                      onClick={role.onOpen}
                      className={`!min-w-0 !min-h-7 px-2.5 py-0.5 rounded-lg text-[9.5px] font-extrabold shrink-0 ${
                        role.allowed
                          ? 'wl-btn-cyan-open text-white cursor-pointer'
                          : 'wl-btn-glass-slate text-slate-500 opacity-60 cursor-not-allowed'
                      }`}
                    >
                      {role.allowed ? 'Paneli Aç' : <Lock className="w-3 h-3" />}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="space-y-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              data-testid="admin-professions-search-input"
              value={profQuery}
              onChange={(e) => setProfQuery(e.target.value)}
              placeholder="Peşə və ya ixtisas axtar..."
              className="w-full h-9 pl-8 pr-3 rounded-lg border border-sky-500/25 bg-[#0A1323] text-slate-100 text-xs"
            />
          </div>

          <div className="space-y-1.5 max-h-80 overflow-y-auto">
            {filteredProfessions.map((prof) => {
              const title = azTranslations[prof.titleKey as keyof typeof azTranslations] || prof.id;
              const isEnabled = !disabledProfIds.includes(prof.id);
              const profWorkers = registeredWorkers.filter(
                (w) => w.workerProfession === prof.id
              ).length;
              const profOnline = onlineWorkers.filter(
                (w) => w.workerProfession === prof.id
              ).length;
              const profOpenJobs = jobs.filter(
                (j) => j.professionId === prof.id && j.status === 'open'
              ).length;
              const profCompleted = jobs.filter(
                (j) => j.professionId === prof.id && j.status === 'completed'
              ).length;

              return (
                <div
                  key={prof.id}
                  data-testid={`admin-profession-row-${prof.id}`}
                  className="p-2.5 rounded-xl wl-cockpit-card flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-extrabold text-white truncate">{title}</p>
                    <p className="text-[10px] text-slate-400 truncate">
                      Ustalar: {profWorkers} (Onlayn: {profOnline}) · Açıq: {profOpenJobs} · Bitmiş:{' '}
                      {profCompleted} · Min: {prof.minSuggestedPriceAzn} ₼
                    </p>
                  </div>
                  <button
                    type="button"
                    data-testid={`admin-profession-toggle-${prof.id}`}
                    onClick={() => {
                      const next = toggleProfessionEnabledByAdmin({
                        professionId: prof.id,
                        enabled: !isEnabled,
                        actorUid: accountUid,
                      });
                      onConfigUpdated(next);
                      onShowToast(`${title}: ${!isEnabled ? 'Aktiv edildi' : 'Deaktiv edildi'}`);
                    }}
                    className={`!min-w-0 min-h-7 px-2.5 rounded-lg border text-[10px] font-extrabold shrink-0 cursor-pointer ${
                      isEnabled
                        ? 'bg-emerald-950/70 border-emerald-600 text-emerald-300'
                        : 'bg-rose-950/70 border-rose-700 text-rose-300'
                    }`}
                  >
                    {isEnabled ? 'Aktiv' : 'Deaktiv'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
