import type { CSSProperties, PointerEvent as ReactPointerEvent, ReactNode } from 'react';
import { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Bell,
  BriefcaseBusiness,
  Building2,
  Download,
  FileText,
  FileWarning,
  FolderOpen,
  GripVertical,
  Headphones,
  Infinity as InfinityIcon,
  Layers,
  LogOut,
  Mail,
  Palette,
  Receipt,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  ToggleLeft,
  ToggleRight,
  UserPlus,
  Users,
  Wrench,
} from 'lucide-react';
import {
  getDefaultAdminLayout,
  getLayoutItemLabel,
  type AdminCustomLayoutConfig,
  type AdminLayoutFolder,
  type LayoutSurfaceId,
} from './adminLayoutStore.ts';
import type { DragHoverTarget } from './useLongPressDrag.ts';
import {
  adminApplyUserSanction,
  loadStaffAccounts,
  loadSupportOperators,
  resolveSystemError,
  STAFF_ROLE_TEMPLATES,
  toggleMaintenanceBanner,
  updateAdminSystemSettings,
  type AdminPermissionsConfig,
  type AdminSystemConfig,
  type CompanyEntityRecord,
  type JobListing,
  type MarketStoreItem,
  type MaterialOrder,
  type MissingReceiptDiagnostic,
  type StaffRoleId,
  type SystemErrorLogEntry,
  type UserSanctionRecord,
  type WalletState,
  type WorkLifeDocumentRecord,
  type WorkerReviewItem,
} from '../../services/worklifeStore.ts';
import { OfficialReceiptCard } from '../../shared/components/OfficialReceiptCard.tsx';
import { SectionCloseButton } from '../../shared/components/SectionCloseButton.tsx';
import {
  downloadDailyAdminReportPdf,
  type DailyAdminReportPayload,
} from '../../shared/utils/pdfExport.ts';
import type { PublicUserDirectoryEntry } from '../auth/AuthContext.tsx';
import { AdminDutiesAndProfessionsPanel } from './AdminDutiesAndProfessionsPanel.tsx';
import { AdminCornerHelp } from './adminCornerHelp.tsx';

export type MenuCategoryId = 'security' | 'duties' | 'disputes' | 'reports' | 'shortcuts';

export interface CrossPinnedMenuCardItem {
  id: string;
  label: string;
  count: string | number;
  borderHex?: string;
  onClick: () => void;
}

interface AdminMenuToolsViewProps {
  accountUid: string;
  actorName: string;
  isSuperAdmin?: boolean;
  canViewOperators?: boolean;
  externalCategory?: MenuCategoryId;
  openCategorySignal?: number;
  resetMenuSignal?: number;
  onExternalCategoryChange?: (category: MenuCategoryId) => void;
  alertCount?: number;
  onlineOperatorsCount?: number;
  layout?: AdminCustomLayoutConfig;
  isEditMode?: boolean;
  selectedEditItemId?: string | null;
  draggingItemId?: string | null;
  hoverTarget?: DragHoverTarget | null;
  crossPinnedOverviewItems?: CrossPinnedMenuCardItem[];
  onSelectEditItem?: (itemId: string, surface: LayoutSurfaceId, label: string) => void;
  onTilePointerDown?: (
    e: ReactPointerEvent<HTMLElement>,
    itemId: string,
    surface: LayoutSurfaceId,
    label: string
  ) => void;
  onOpenFolder?: (folder: AdminLayoutFolder) => void;
  shouldSuppressClick?: () => boolean;
  searchNode?: ReactNode;
  alertsDrawerNode?: ReactNode;
  recent24hNode?: ReactNode;
  config: AdminSystemConfig;
  can: (perm: keyof AdminPermissionsConfig) => boolean;
  users: PublicUserDirectoryEntry[];
  onlineUsersCount: number;
  registeredEmployers: PublicUserDirectoryEntry[];
  registeredWorkers: PublicUserDirectoryEntry[];
  onlineWorkers: PublicUserDirectoryEntry[];
  registeredCouriers: PublicUserDirectoryEntry[];
  onlineCouriers: PublicUserDirectoryEntry[];
  marketStores: MarketStoreItem[];
  companies: CompanyEntityRecord[];
  jobs: JobListing[];
  orders: MaterialOrder[];
  reviews: WorkerReviewItem[];
  receipts: WorkLifeDocumentRecord[];
  wallet: WalletState;
  sanctions: UserSanctionRecord[];
  missingReceipts: MissingReceiptDiagnostic[];
  systemErrors: SystemErrorLogEntry[];
  auditsCount: number;
  onOpenSystemSubTab: (sub: 'sanctions' | 'cms' | 'letters' | 'office' | 'audit') => void;
  onOpenUsersRole: (role: 'all' | 'employer' | 'worker' | 'delivery' | 'market' | 'company') => void;
  onOpenOperators?: () => void;
  onToggleAlerts?: () => void;
  onSwitchToUserView?: () => void;
  onSignOut?: () => void;
  onOpenCreateAdmin?: () => void;
  onOpenManageAdmins?: () => void;
  onOpenRoleAuthz?: () => void;
  onOpenThemes?: () => void;
  onOpenFinanceReceipts: () => void;
  onOpenCancelledJobs?: () => void;
  onOpenOrders?: () => void;
  onOpenSystemErrors?: () => void;
  onOpenSuperAdmins?: () => void;
  onExportReport: () => void;
  onBeforeConfigChange?: (label: string, prevConfig: AdminSystemConfig) => void;
  onConfigUpdated: (next: AdminSystemConfig) => void;
  onRefresh: () => void;
  onShowToast: (msg: string) => void;
}

export function AdminMenuToolsView({
  accountUid,
  actorName,
  isSuperAdmin = false,
  canViewOperators = true,
  externalCategory,
  openCategorySignal = 0,
  resetMenuSignal = 0,
  onExternalCategoryChange,
  alertCount = 0,
  onlineOperatorsCount = 0,
  layout: providedLayout,
  isEditMode = false,
  selectedEditItemId = null,
  draggingItemId = null,
  hoverTarget = null,
  crossPinnedOverviewItems = [],
  onSelectEditItem,
  onTilePointerDown,
  onOpenFolder,
  shouldSuppressClick,
  searchNode,
  alertsDrawerNode,
  recent24hNode,
  config,
  can,
  users,
  onlineUsersCount,
  registeredEmployers,
  registeredWorkers,
  onlineWorkers,
  registeredCouriers,
  onlineCouriers,
  marketStores,
  companies,
  jobs,
  orders,
  reviews,
  receipts,
  wallet,
  sanctions,
  missingReceipts,
  systemErrors,
  auditsCount,
  onOpenSystemSubTab,
  onOpenUsersRole,
  onOpenOperators,
  onToggleAlerts,
  onSwitchToUserView,
  onSignOut,
  onOpenCreateAdmin,
  onOpenManageAdmins,
  onOpenRoleAuthz,
  onOpenThemes,
  onOpenFinanceReceipts,
  onOpenCancelledJobs,
  onOpenOrders,
  onOpenSystemErrors,
  onOpenSuperAdmins,
  onExportReport,
  onBeforeConfigChange,
  onConfigUpdated,
  onRefresh,
  onShowToast,
}: AdminMenuToolsViewProps) {
  const [internalCategory, setInternalCategory] = useState<MenuCategoryId>('security');
  const [innerViewState, setInnerViewState] = useState<{
    openSignal: number;
    resetSignal: number;
    view: MenuCategoryId | 'alerts' | null;
  }>({ openSignal: 0, resetSignal: 0, view: null });

  const effectiveInnerView: MenuCategoryId | 'alerts' | null = isEditMode
    ? null
    : resetMenuSignal > innerViewState.resetSignal
      ? null
      : openCategorySignal > innerViewState.openSignal
        ? (externalCategory ?? 'security')
        : innerViewState.view;

  const activeCategory: MenuCategoryId =
    effectiveInnerView && effectiveInnerView !== 'alerts'
      ? effectiveInnerView
      : externalCategory ?? internalCategory;

  const openCategoryInner = (category: MenuCategoryId) => {
    setInternalCategory(category);
    onExternalCategoryChange?.(category);
    setInnerViewState({
      openSignal: openCategorySignal,
      resetSignal: resetMenuSignal,
      view: category,
    });
  };
  const [maintDraft, setMaintDraft] = useState(
    config.systemSettings.maintenanceBanner || 'Sistemdə qısa texniki baxım aparılır.'
  );
  const [resolvedIds, setResolvedIds] = useState<string[]>([]);
  const [previewSampleExpanded, setPreviewSampleExpanded] = useState(false);

  const isMaintenanceOn = Boolean(config.systemSettings.maintenanceBanner?.trim());
  const autoPdfEnabled = config.systemSettings.autoDailyPdfEnabled ?? true;
  const complaints = sanctions.filter((s) => s.kind === 'complaint' || s.kind === 'warning');
  const lowStarReviews = reviews.filter((r) => r.stars <= 2);
  const cancelledJobs = jobs.filter((j) => j.status === 'cancelled');
  const rejectedOrders = orders.filter((o) => o.status === 'rejected');
  const unresolvedErrors = systemErrors.filter((e) => !e.resolved);
  const operatorsCount = loadSupportOperators().length;

  const openJobsCount = jobs.filter((j) => j.status === 'open').length;
  const assignedJobsCount = jobs.filter((j) => j.status === 'assigned').length;
  const completedJobsCount = jobs.filter((j) => j.status === 'completed').length;
  const walletTurnoverAzn = wallet.transactions.reduce(
    (sum, tx) => sum + Math.abs(Number(tx.amount) || 0),
    0
  );

  const dailyReportPayload: DailyAdminReportPayload = {
    dateLabel: new Date().toLocaleDateString('az-AZ'),
    generatedBy: actorName,
    totalUsers: users.length,
    onlineUsers: onlineUsersCount,
    employersCount: registeredEmployers.length,
    workersCount: registeredWorkers.length,
    onlineWorkersCount: onlineWorkers.length,
    couriersCount: registeredCouriers.length,
    onlineCouriersCount: onlineCouriers.length,
    openJobsCount,
    assignedJobsCount,
    completedJobsCount,
    ordersCount: orders.length,
    receiptsCount: receipts.length,
    missingReceiptsCount: missingReceipts.length,
    walletTurnoverAzn: Number(walletTurnoverAzn.toFixed(2)),
    activeSanctionsCount: sanctions.filter((s) => s.active).length,
    systemErrorsCount: unresolvedErrors.length + missingReceipts.length,
    auditsCount,
  };

  const sampleOrLatestDoc: WorkLifeDocumentRecord = receipts[0] ?? {
    id: 'sample_preview',
    docNumber: 'CK-WL-2026',
    kind: 'employer_payment_receipt',
    title: 'WorkLife Rəsmi Elektron Ödəniş Çeki',
    responsibilityHolder: 'employer',
    responsibilityTrail: [
      'İşsahibi elan yaratdı və təhvil PIN-ini təsdiqlədi',
      'Usta xidmət və material siyahısını təhvil aldı',
      'WorkLife elektron ödəniş çeki rəsmiləşdirildi',
    ],
    targetRole: 'employer',
    employerName: 'İşsahibi Nümunəsi',
    workerName: 'Usta Nümunəsi',
    itemsSummary: 'Xidmət haqqı və təsdiqlənmiş material yekunu',
    materialCostAzn: 45,
    serviceCostAzn: 60,
    totalExpenseAzn: 105,
    createdAtIso: new Date().toISOString(),
  };

  const sideNavItems: Array<{
    id: MenuCategoryId;
    testId: string;
    label: string;
    badge?: string;
    borderHex: string;
    badgeBg: string;
    textClass: string;
    icon: typeof ShieldCheck;
  }> = [
    {
      id: 'security',
      testId: 'admin-menu-nav-security',
      label: 'Təhlükəsizlik & Baxım',
      badge:
        unresolvedErrors.length + missingReceipts.length > 0
          ? `${unresolvedErrors.length + missingReceipts.length} siqnal`
          : 'Sabit ✓',
      borderHex: '#10B981',
      badgeBg: '#0E2A2F',
      textClass: 'text-emerald-300',
      icon: ShieldCheck,
    },
    {
      id: 'duties',
      testId: 'admin-menu-nav-duties',
      label: 'Vəzifə & Peşələr',
      badge: `${registeredWorkers.length + registeredEmployers.length} üzv`,
      borderHex: '#38BDF8',
      badgeBg: '#10233D',
      textClass: 'text-sky-300',
      icon: BriefcaseBusiness,
    },
    {
      id: 'disputes',
      testId: 'admin-menu-nav-disputes',
      label: 'Şikayət & Mübahisə',
      badge:
        complaints.length + lowStarReviews.length > 0
          ? `${complaints.length + lowStarReviews.length} iş`
          : undefined,
      borderHex: '#F97316',
      badgeBg: '#2C160A',
      textClass: 'text-orange-300',
      icon: ShieldAlert,
    },
    {
      id: 'reports',
      testId: 'admin-menu-nav-reports',
      label: 'PDF & Özəl Çek',
      badge: `${receipts.length} çek`,
      borderHex: '#A855F7',
      badgeBg: '#24143A',
      textClass: 'text-purple-300',
      icon: FileText,
    },
    {
      id: 'shortcuts',
      testId: 'admin-menu-nav-shortcuts',
      label: 'Mərkəzi İdarəetmə',
      badge: 'Keçid',
      borderHex: '#FACC15',
      badgeBg: '#2A220B',
      textClass: 'text-yellow-300',
      icon: InfinityIcon,
    },
  ];

  const layout = providedLayout ?? getDefaultAdminLayout();
  const hiddenSet = new Set(layout.hiddenItemIds);
  const folderById = new Map(
    layout.folders.filter((f) => f.surface === 'menu_grid').map((f) => [f.id, f])
  );

  interface MenuTileDescriptor {
    id: string;
    testId?: string;
    label: string;
    borderHex: string;
    bgHex?: string;
    iconBoxClass: string;
    iconBoxStyle?: CSSProperties;
    icon: ReactNode;
    badge?: string | number;
    badgeClass?: string;
    textClass?: string;
    onTrigger: () => void;
  }

  const tileRegistry = new Map<string, MenuTileDescriptor>();

  if ((isSuperAdmin || canViewOperators) && onOpenOperators) {
    tileRegistry.set('operators', {
      id: 'operators',
      testId: 'superadmin-top-operators-btn',
      label: 'Operatorlar',
      borderHex: '#38BDF8',
      iconBoxClass: 'bg-[#10233D] border-[#38BDF8] text-sky-300',
      icon: <Headphones className="w-4 h-4" />,
      badge: onlineOperatorsCount > 0 ? onlineOperatorsCount : undefined,
      badgeClass: 'bg-emerald-500 text-slate-950',
      textClass: 'text-sky-100',
      onTrigger: onOpenOperators,
    });
  }

  if (onToggleAlerts) {
    tileRegistry.set('alerts', {
      id: 'alerts',
      testId: 'admin-alerts-bell-btn',
      label: 'Bildirişlər',
      borderHex: '#FACC15',
      iconBoxClass: 'bg-[#2A220B] border-[#FACC15] text-yellow-300',
      icon: <Bell className="w-4 h-4" />,
      badge: alertCount > 0 ? alertCount : undefined,
      badgeClass: 'bg-rose-600 text-white',
      textClass: 'text-yellow-100',
      onTrigger: () => {
        onToggleAlerts();
        setInnerViewState({
          openSignal: openCategorySignal,
          resetSignal: resetMenuSignal,
          view: 'alerts',
        });
      },
    });
  }

  if (onOpenRoleAuthz) {
    tileRegistry.set('roles_auth', {
      id: 'roles_auth',
      testId: 'admin-menu-roles-auth-btn',
      label: 'Yetkiləndir',
      borderHex: '#FACC15',
      iconBoxClass: 'bg-[#2A220B] border-[#FACC15] text-amber-300',
      icon: <ShieldCheck className="w-4 h-4" />,
      textClass: 'text-amber-100',
      onTrigger: onOpenRoleAuthz,
    });
  }

  if (onOpenThemes) {
    tileRegistry.set('themes_tile', {
      id: 'themes_tile',
      testId: 'admin-menu-themes-btn',
      label: 'Temalar (4 Stil)',
      borderHex: '#A855F7',
      iconBoxClass: 'bg-[#24143A] border-[#A855F7] text-purple-300',
      icon: <Palette className="w-4 h-4" />,
      textClass: 'text-purple-100',
      onTrigger: onOpenThemes,
    });
  }

  for (const item of sideNavItems) {
    const Icon = item.icon;
    tileRegistry.set(item.id, {
      id: item.id,
      testId: item.testId,
      label: item.label,
      borderHex: item.borderHex,
      bgHex: '#0E1729',
      iconBoxClass: item.textClass,
      iconBoxStyle: { backgroundColor: item.badgeBg, borderColor: item.borderHex },
      icon: <Icon className="w-4 h-4" />,
      badge: item.badge,
      badgeClass: 'bg-[#0B1220] border border-[#334155] text-amber-300 font-mono',
      textClass: 'text-slate-100',
      onTrigger: () => openCategoryInner(item.id),
    });
  }

  if (onSwitchToUserView) {
    tileRegistry.set('user_view', {
      id: 'user_view',
      testId: 'admin-switch-user-view-btn',
      label: 'Tətbiqə Bax',
      borderHex: '#6366F1',
      iconBoxClass: 'bg-[#181B3A] border-[#6366F1] text-indigo-300',
      icon: <Smartphone className="w-4 h-4" />,
      textClass: 'text-indigo-100',
      onTrigger: onSwitchToUserView,
    });
  }

  if (onSignOut) {
    tileRegistry.set('signout', {
      id: 'signout',
      testId: 'admin-signout-btn',
      label: 'Çıxış',
      borderHex: '#EF4444',
      bgHex: '#2A121B',
      iconBoxClass: 'bg-[#3B1522] border-[#EF4444] text-rose-300',
      icon: <LogOut className="w-4 h-4" />,
      textClass: 'text-rose-100',
      onTrigger: onSignOut,
    });
  }

  for (const ov of crossPinnedOverviewItems) {
    const pinId = `pin_ov:${ov.id}`;
    tileRegistry.set(pinId, {
      id: pinId,
      testId: `admin-menu-pinned-${ov.id}`,
      label: ov.label,
      borderHex: ov.borderHex || '#38BDF8',
      iconBoxClass: 'bg-[#10233D] border-[#38BDF8] text-sky-300',
      icon: <Layers className="w-4 h-4" />,
      badge: ov.count,
      badgeClass: 'bg-[#0B1220] border border-[#334155] text-sky-200 font-mono',
      textClass: 'text-slate-100',
      onTrigger: ov.onClick,
    });
  }

  const activeInnerMeta =
    effectiveInnerView === 'alerts'
      ? { label: 'Bildirişlər & Siqnallar', borderHex: '#FACC15' }
      : sideNavItems.find((i) => i.id === activeCategory) ?? sideNavItems[0];

  if (effectiveInnerView !== null) {
    return (
      <div
        data-testid="admin-menu-tools-section"
        className="space-y-2.5"
      >
        <div
          data-testid="admin-menu-inner-view"
          className="relative rounded-2xl bg-[#111B2E] border-2 p-2.5 pl-5 space-y-2.5 min-w-0"
          style={{ borderColor: activeInnerMeta.borderHex }}
        >
          <AdminCornerHelp k="menu_tools_header" className="top-1.5 left-1.5" />
          {/* Inner Header: Back to Menyu + Current Tool Title */}
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#293A57]">
            <button
              type="button"
              data-testid="admin-menu-inner-back-btn"
              onClick={() =>
                setInnerViewState({
                  openSignal: openCategorySignal,
                  resetSignal: resetMenuSignal,
                  view: null,
                })
              }
              className="!min-w-0 !min-h-8 px-2.5 py-1 rounded-xl bg-[#162033] border border-[#38BDF8] text-sky-200 text-[10.5px] font-black inline-flex items-center gap-1 cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>← Menyu</span>
            </button>
            <p className="text-xs font-black text-white truncate">{activeInnerMeta.label}</p>
            <SectionCloseButton
              testId="admin-menu-inner-close-btn"
              variant="dark"
              label="Alt bölməni bağla"
              onClick={() =>
                setInnerViewState({
                  openSignal: openCategorySignal,
                  resetSignal: resetMenuSignal,
                  view: null,
                })
              }
            />
          </div>

          {/* Horizontal Inner Switcher for Menyu Tools */}
          <div className="flex items-center gap-1.5 overflow-x-auto wl-hide-scrollbar pb-0.5 touch-pan-x">
            {sideNavItems.map((item) => {
              const Icon = item.icon;
              const isCur = effectiveInnerView !== 'alerts' && activeCategory === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-testid={item.testId}
                  onClick={() => openCategoryInner(item.id)}
                  style={{
                    borderColor: isCur ? '#FACC15' : item.borderHex,
                    backgroundColor: isCur ? '#1D283F' : '#0E1729',
                  }}
                  className="!min-w-0 !min-h-8 shrink-0 px-2.5 py-1 rounded-xl border text-[10px] font-extrabold text-slate-100 inline-flex items-center gap-1 cursor-pointer"
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" style={{ color: item.borderHex }} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          {effectiveInnerView === 'alerts' && (
            <div className="space-y-2">
              {alertsDrawerNode || (
                <p className="text-xs text-slate-400 p-2">Yeni sistem bildirişi yoxdur.</p>
              )}
            </div>
          )}
          {activeCategory === 'security' && (
            <div className="space-y-3">
              {/* Maintenance Banner Mode with Clear Open/Close + Save Action */}
              <div className="p-3 rounded-2xl wl-cockpit-card border-amber-500/45 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-extrabold text-amber-300">
                    <Wrench className="w-4 h-4" />
                    <span>Texniki Baxım Rejimi</span>
                  </div>
                  <button
                    type="button"
                    data-testid="admin-menu-maintenance-toggle"
                    onClick={() => {
                      onBeforeConfigChange?.('Texniki baxım dəyişdirildi', config);
                      const next = toggleMaintenanceBanner({
                        enabled: !isMaintenanceOn,
                        message: maintDraft,
                        actorUid: accountUid,
                      });
                      onConfigUpdated(next);
                      onRefresh();
                      onShowToast(
                        isMaintenanceOn ? 'Texniki baxım söndürüldü' : 'Texniki baxım aktivləşdirildi'
                      );
                    }}
                    className={`!min-w-0 !min-h-7 px-2.5 py-1 rounded-lg text-[10px] font-extrabold inline-flex items-center gap-1 cursor-pointer ${
                      isMaintenanceOn ? 'wl-btn-glass-emerald text-emerald-300' : 'wl-btn-glass-slate text-slate-300'
                    }`}
                  >
                    {isMaintenanceOn ? (
                      <>
                        <ToggleRight className="w-4 h-4 text-emerald-400" />
                        <span>Açıqdır</span>
                      </>
                    ) : (
                      <>
                        <ToggleLeft className="w-4 h-4 text-slate-400" />
                        <span>Bağlıdır</span>
                      </>
                    )}
                  </button>
                </div>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={maintDraft}
                    onChange={(e) => setMaintDraft(e.target.value)}
                    placeholder="Bütün istifadəçilərə göstəriləcək baxım mesajı..."
                    className="flex-1 min-w-0 h-9 px-2.5 rounded-lg border border-sky-500/25 bg-[#081121] text-slate-100 text-xs"
                  />
                  <button
                    type="button"
                    data-testid="admin-menu-maintenance-save-btn"
                    onClick={() => {
                      const next = updateAdminSystemSettings({
                        settings: { maintenanceBanner: maintDraft.trim() },
                        actorUid: accountUid,
                      });
                      onConfigUpdated(next);
                      onRefresh();
                      onShowToast(
                        maintDraft.trim()
                          ? 'Texniki baxım mesajı yadda saxlanıldı'
                          : 'Texniki baxım mesajı təmizləndi'
                      );
                    }}
                    className="wl-btn-gold-360 !min-w-0 min-h-9 px-2.5 rounded-lg text-[10.5px] font-black shrink-0 cursor-pointer"
                  >
                    Yadda saxla
                  </button>
                </div>
              </div>

              {/* Critical Signals & Errors — Interactive Clickable Filter / Navigation Cards */}
              <div
                data-testid="admin-menu-suspicious-signals"
                className="p-3 rounded-2xl wl-cockpit-card border-rose-500/45 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-extrabold text-rose-300 flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4" />
                    <span>Sistem Siqnalları və Real Xətalar</span>
                  </p>
                  <span className="text-[9px] text-slate-400">Baxmaq üçün toxunun</span>
                </div>
                <div className="grid grid-cols-3 gap-1.5 text-center text-[10.5px]">
                  <button
                    type="button"
                    data-testid="admin-signal-card-errors"
                    onClick={() => {
                      if (onOpenSystemErrors && unresolvedErrors.length > 0) {
                        onOpenSystemErrors();
                      } else {
                        onOpenFinanceReceipts();
                      }
                    }}
                    className="!min-w-0 p-2 rounded-xl wl-cockpit-subcard border-rose-500/40 hover:border-rose-400 flex flex-col items-center cursor-pointer"
                  >
                    <span className="font-mono text-sm font-black text-rose-400">
                      {missingReceipts.length + unresolvedErrors.length}
                    </span>
                    <span className="text-[9.5px] text-slate-200 font-bold">Xəta / Qaimə →</span>
                  </button>
                  <button
                    type="button"
                    data-testid="admin-signal-card-cancelled"
                    onClick={() => {
                      if (onOpenCancelledJobs) {
                        onOpenCancelledJobs();
                      } else {
                        onShowToast(`Sistemdə ${cancelledJobs.length} ləğv edilmiş elan var`);
                      }
                    }}
                    className="!min-w-0 p-2 rounded-xl wl-cockpit-subcard border-amber-500/40 hover:border-amber-400 flex flex-col items-center cursor-pointer"
                  >
                    <span className="font-mono text-sm font-black text-amber-400">{cancelledJobs.length}</span>
                    <span className="text-[9.5px] text-slate-200 font-bold">Ləğv Elan →</span>
                  </button>
                  <button
                    type="button"
                    data-testid="admin-signal-card-rejected"
                    onClick={() => {
                      if (onOpenOrders) {
                        onOpenOrders();
                      } else {
                        onShowToast(`Sistemdə ${rejectedOrders.length} rədd edilmiş sifariş var`);
                      }
                    }}
                    className="!min-w-0 p-2 rounded-xl wl-cockpit-subcard border-sky-500/40 hover:border-sky-400 flex flex-col items-center cursor-pointer"
                  >
                    <span className="font-mono text-sm font-black text-sky-400">{rejectedOrders.length}</span>
                    <span className="text-[9.5px] text-slate-200 font-bold">Rədd Sifariş →</span>
                  </button>
                </div>
                {unresolvedErrors.map((err) => (
                  <div
                    key={err.id}
                    className="p-2 rounded-lg bg-rose-950/35 border border-rose-500/45 flex items-center justify-between gap-2 text-[10.5px]"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-white truncate">{err.title}</p>
                      <p className="text-slate-300 truncate">{err.details}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        resolveSystemError({ errorId: err.id, actorUid: accountUid });
                        onRefresh();
                        onShowToast('Xəta həll edildi');
                      }}
                      className="wl-btn-glass-emerald !min-w-0 !min-h-7 px-2 py-1 rounded text-emerald-200 text-[10px] font-bold shrink-0 cursor-pointer"
                    >
                      Həll et
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeCategory === 'duties' && (
            <AdminDutiesAndProfessionsPanel
              accountUid={accountUid}
              isSuperAdmin={isSuperAdmin}
              config={config}
              can={can}
              users={users}
              registeredEmployers={registeredEmployers}
              registeredWorkers={registeredWorkers}
              onlineWorkers={onlineWorkers}
              registeredCouriers={registeredCouriers}
              onlineCouriers={onlineCouriers}
              marketStores={marketStores}
              companies={companies}
              jobs={jobs}
              onNavigateRole={onOpenUsersRole}
              onOpenOperators={onOpenOperators}
              onOpenFinance={onOpenFinanceReceipts}
              onOpenJobs={onOpenCancelledJobs ? () => onOpenSystemSubTab('sanctions') : undefined}
              onOpenAudit={() => onOpenSystemSubTab('audit')}
              onOpenSuperAdmins={onOpenSuperAdmins}
              onConfigUpdated={onConfigUpdated}
              onShowToast={onShowToast}
            />
          )}

          {activeCategory === 'disputes' && (
            <div
              data-testid="admin-menu-disputes-center"
              className="p-3 rounded-2xl wl-cockpit-card border-indigo-500/45 space-y-2"
            >
              <p className="text-xs font-extrabold text-indigo-300 flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4" />
                Mübahisə və Şikayət Mərkəzi ({complaints.length + lowStarReviews.length})
              </p>
              {complaints.length === 0 && lowStarReviews.length === 0 ? (
                <p className="text-[11px] text-slate-400">
                  Açıq şikayət və ya aşağı reytinq mübahisəsi yoxdur.
                </p>
              ) : (
                <div className="space-y-1.5">
                  {lowStarReviews
                    .filter((r) => !resolvedIds.includes(r.id))
                    .slice(0, 6)
                    .map((rev) => (
                      <div
                        key={rev.id}
                        className="p-2 rounded-xl wl-cockpit-subcard flex flex-wrap items-center justify-between gap-2 text-[11px]"
                      >
                        <div className="min-w-0">
                          <p className="font-bold text-white truncate">
                            {rev.workerName || rev.workerId} · {rev.stars} ★
                          </p>
                          <p className="text-slate-400 truncate">
                            {rev.comment || 'Aşağı ulduz şikayəti'}
                          </p>
                        </div>
                        <div className="flex gap-1">
                          {can('canManageUsers') && rev.workerId && (
                            <button
                              type="button"
                              onClick={() => {
                                adminApplyUserSanction({
                                  targetUid: rev.workerId,
                                  targetName: rev.workerName || rev.workerId,
                                  kind: 'warning',
                                  durationLabel: 'Xəbərdarlıq',
                                  reason: `Rəy üzrə xəbərdarlıq (${rev.stars}★)`,
                                  actorUid: accountUid,
                                });
                                setResolvedIds((prev) => [...prev, rev.id]);
                                onRefresh();
                                onShowToast('Xəbərdarlıq göndərildi');
                              }}
                              className="!min-w-0 px-2 py-1 rounded bg-amber-600 text-slate-950 text-[10px] font-bold cursor-pointer"
                            >
                              Xəbərdarlıq
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setResolvedIds((prev) => [...prev, rev.id]);
                              onShowToast('Həll edildi kimi işarələndi');
                            }}
                            className="!min-w-0 px-2 py-1 rounded bg-emerald-700 text-white text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <ShieldCheck className="w-3 h-3" /> Həll et
                          </button>
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </div>
          )}

          {activeCategory === 'reports' && (
            <div data-testid="admin-menu-reports-panel" className="space-y-3">
              {/* Gündəlik PDF Hesabat & Avtomatik PDF Modulu */}
              <div className="p-3 rounded-2xl wl-cockpit-card border-emerald-500/45 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-extrabold text-emerald-300 flex items-center gap-1.5">
                      <FileText className="w-4 h-4" />
                      <span>Gündəlik PDF Hesabat & Avtomatik Modul</span>
                    </p>
                    <p className="text-[10px] text-slate-400">
                      Tarix: {dailyReportPayload.dateLabel} · Dövriyyə:{' '}
                      {dailyReportPayload.walletTurnoverAzn} ₼ · Çeklər: {receipts.length}
                    </p>
                  </div>
                  <button
                    type="button"
                    data-testid="admin-menu-auto-pdf-toggle"
                    onClick={() => {
                      const next = updateAdminSystemSettings({
                        settings: { autoDailyPdfEnabled: !autoPdfEnabled },
                        actorUid: accountUid,
                      });
                      onConfigUpdated(next);
                      onShowToast(
                        !autoPdfEnabled
                          ? 'Avtomatik PDF modulu aktivləşdirildi'
                          : 'Avtomatik PDF modulu söndürüldü'
                      );
                    }}
                    className="wl-btn-glass-slate !min-w-0 px-2.5 py-1 rounded-lg text-[10px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
                  >
                    {autoPdfEnabled ? (
                      <span className="text-emerald-400 inline-flex items-center gap-1">
                        <ToggleRight className="w-4 h-4" /> Avto PDF Açıq
                      </span>
                    ) : (
                      <span className="text-slate-400 inline-flex items-center gap-1">
                        <ToggleLeft className="w-4 h-4" /> Avto PDF Bağlı
                      </span>
                    )}
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    data-testid="admin-menu-download-daily-pdf-btn"
                    onClick={() => {
                      downloadDailyAdminReportPdf(dailyReportPayload);
                      const next = updateAdminSystemSettings({
                        settings: { lastAutoPdfDateIso: new Date().toISOString() },
                        actorUid: accountUid,
                      });
                      onConfigUpdated(next);
                      onShowToast('Gündəlik PDF hesabatı hazırlandı və endirildi');
                    }}
                    className="w-full min-h-10 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-4 h-4 shrink-0" />
                    <span>Gündəlik PDF Hesabatı Yüklə</span>
                  </button>

                  <button
                    type="button"
                    data-testid="admin-menu-export-report-btn"
                    onClick={onExportReport}
                    className="w-full min-h-10 px-3 rounded-xl bg-teal-700 hover:bg-teal-600 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-4 h-4 shrink-0" />
                    <span>Tam Sistem Hesabatı (JSON)</span>
                  </button>
                </div>

                {config.systemSettings.lastAutoPdfDateIso && (
                  <p className="text-[10px] font-mono text-slate-400">
                    Son PDF ixracı: {new Date(config.systemSettings.lastAutoPdfDateIso).toLocaleString()}
                  </p>
                )}
              </div>

              {/* Official Branded WorkLife Receipt Preview */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-extrabold text-amber-300 inline-flex items-center gap-1.5">
                    <Receipt className="w-4 h-4" />
                    <span>WorkLife Rəsmi Özəl Çek & Qaimə Standartı</span>
                  </p>
                  <button
                    type="button"
                    onClick={onOpenFinanceReceipts}
                    className="!min-w-0 text-[10.5px] font-bold text-teal-400 hover:underline cursor-pointer"
                  >
                    Hamısına bax ({receipts.length})
                  </button>
                </div>
                <OfficialReceiptCard
                  doc={sampleOrLatestDoc}
                  variant="dark"
                  expanded={previewSampleExpanded}
                  onToggle={() => setPreviewSampleExpanded((v) => !v)}
                  onCopied={() => onShowToast('Çek nümunəsi kopyalandı')}
                />
              </div>
            </div>
          )}

          {activeCategory === 'shortcuts' && (
            <div className="space-y-2.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  data-testid="admin-menu-shortcut-unlimited"
                  onClick={() => onOpenSystemSubTab('cms')}
                  className="wl-cockpit-card p-3 rounded-xl hover:border-amber-400/60 text-left space-y-0.5 cursor-pointer"
                >
                  <p className="text-xs font-extrabold text-amber-300 flex items-center gap-1.5">
                    <InfinityIcon className="w-4 h-4" /> Limitsiz Dinamik İdarəetmə
                  </p>
                  <p className="text-[10.5px] text-slate-400">
                    İstənilən mətn, dinamik bölmələr və qlobal qaydalar
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => onOpenSystemSubTab('letters')}
                  className="wl-cockpit-card p-3 rounded-xl hover:border-indigo-400/60 text-left space-y-0.5 cursor-pointer"
                >
                  <p className="text-xs font-extrabold text-indigo-300 flex items-center gap-1.5">
                    <Mail className="w-4 h-4" /> İdarə Heyəti Məktubları
                  </p>
                  <p className="text-[10.5px] text-slate-400">
                    İstifadəçilərə rəsmi məktub & xüsusi təkliflər
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => onOpenSystemSubTab('office')}
                  className="wl-cockpit-card p-3 rounded-xl hover:border-emerald-400/60 text-left space-y-0.5 cursor-pointer"
                >
                  <p className="text-xs font-extrabold text-emerald-300 flex items-center gap-1.5">
                    <Building2 className="w-4 h-4" /> Şirkət Ofis & Ayarlar
                  </p>
                  <p className="text-[10.5px] text-slate-400">
                    Ünvan, telefon və sistem limitləri
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => onOpenSystemSubTab('audit')}
                  className="wl-cockpit-card p-3 rounded-xl hover:border-sky-400/60 text-left space-y-0.5 cursor-pointer"
                >
                  <p className="text-xs font-extrabold text-sky-300 flex items-center gap-1.5">
                    <Layers className="w-4 h-4" /> Audit Jurnalı ({auditsCount})
                  </p>
                  <p className="text-[10.5px] text-slate-400">
                    Bütün sistem hərəkətləri · {operatorsCount} operator
                  </p>
                </button>
              </div>
            </div>
          )}

          {missingReceipts.length > 0 && (
            <button
              type="button"
              onClick={onOpenFinanceReceipts}
              className="w-full p-2.5 rounded-xl bg-rose-950/30 border border-rose-800/60 text-rose-200 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <FileWarning className="w-4 h-4 text-rose-400" />
              <span>{missingReceipts.length} ədəd qaimə/çek xətasına bax</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div data-testid="admin-menu-tools-section" className="space-y-2.5">
      {/* BLOCK 1: RELOCATED 360° LOOKUP & SEARCH */}
      {searchNode && (
        <div className="rounded-2xl bg-[#111B2E] border-2 border-[#F59E0B] p-2.5 space-y-2">
          <p className="text-[10px] font-black uppercase tracking-wider text-amber-300">
            Sürətli Axtarış &amp; 360° Baxış
          </p>
          {searchNode}
        </div>
      )}

      {/* BLOCK 2: SMARTPHONE SCREEN STYLE APP-GRID (3-4 COLUMNS LEFT-TO-RIGHT) */}
      <div
        data-testid="admin-menu-side-nav"
        className="relative rounded-2xl bg-[#111B2E] border-2 border-[#38BDF8] p-2.5 pl-5 space-y-2"
      >
        <AdminCornerHelp k="menu_tools_header" className="top-1.5 left-1.5" />
        <div className="flex items-center justify-between gap-2">
          <p className="text-[10px] font-black uppercase tracking-wider text-sky-300">
            İdarəetmə Menyusu · Bölmələr &amp; Alətlər
          </p>
          <span className="text-[8.5px] font-bold text-slate-400">
            {isEditMode ? 'Redaktə rejimi' : 'İkona toxunub daxilinə keçin'}
          </span>
        </div>

        <div
          data-testid="admin-menu-app-grid"
          className="grid grid-cols-3 sm:grid-cols-4 gap-1.5"
        >
          {layout.menuGridOrder.map((itemId) => {
            if (hiddenSet.has(itemId)) return null;
            const size = layout.itemSizes[itemId] || 'md';
            const sizeClass =
              size === 'lg' ? 'col-span-2 p-2.5' : size === 'sm' ? 'p-1.5' : 'p-2';
            const isSelected = isEditMode && selectedEditItemId === itemId;
            const isMergeTarget =
              hoverTarget?.surface === 'menu_grid' &&
              hoverTarget?.targetId === itemId &&
              hoverTarget.mode === 'folder';
            const isShiftTarget =
              hoverTarget?.surface === 'menu_grid' &&
              hoverTarget?.targetId === itemId &&
              hoverTarget.mode === 'shift';

            const folder = folderById.get(itemId);
            if (folder) {
              return (
                <button
                  key={folder.id}
                  type="button"
                  data-testid={`admin-folder-tile-${folder.id}`}
                  data-layout-drop-id={folder.id}
                  data-layout-drop-surface="menu_grid"
                  onPointerDown={(e) => onTilePointerDown?.(e, folder.id, 'menu_grid', folder.name)}
                  onClick={() => {
                    if (shouldSuppressClick?.()) return;
                    if (isEditMode) {
                      onSelectEditItem?.(folder.id, 'menu_grid', folder.name);
                    }
                    onOpenFolder?.(folder);
                  }}
                  className={`wl-drop-slot-shift !min-w-0 ${sizeClass} rounded-2xl border-2 flex flex-col items-center justify-center gap-1 text-center cursor-pointer relative ${
                    isEditMode && !layout.locked && draggingItemId !== folder.id ? 'wl-layout-jiggle' : ''
                  } ${isMergeTarget ? 'wl-folder-merge-target' : ''}`}
                  style={{
                    backgroundColor: isSelected ? '#1D283F' : '#0E1729',
                    borderColor: isSelected ? '#FACC15' : folder.colorHex,
                  }}
                >
                  {isMergeTarget && (
                    <span className="absolute -top-2 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded bg-yellow-400 text-slate-950 text-[7.5px] font-black whitespace-nowrap z-10">
                      📁 İçinə at
                    </span>
                  )}
                  <span
                    className="w-8 h-8 rounded-xl border grid grid-cols-2 gap-0.5 p-1 relative"
                    style={{ backgroundColor: '#162033', borderColor: folder.colorHex }}
                  >
                    {folder.itemIds.slice(0, 4).map((cid) => (
                      <span
                        key={cid}
                        title={getLayoutItemLabel(cid)}
                        className="rounded-sm bg-slate-300/80 w-full h-full"
                      />
                    ))}
                    <span className="absolute -top-1 -right-1.5 px-1 rounded-full bg-amber-400 text-slate-950 text-[7px] font-black">
                      {folder.itemIds.length}
                    </span>
                  </span>
                  <span className="text-[9.5px] font-extrabold text-white leading-tight truncate w-full inline-flex items-center justify-center gap-0.5">
                    <FolderOpen className="w-2.5 h-2.5 shrink-0" style={{ color: folder.colorHex }} />
                    <span className="truncate">{folder.name}</span>
                  </span>
                </button>
              );
            }

            const desc = tileRegistry.get(itemId);
            if (!desc) return null;

            return (
              <button
                key={desc.id}
                type="button"
                data-testid={desc.testId}
                data-layout-drop-id={desc.id}
                data-layout-drop-surface="menu_grid"
                onPointerDown={(e) => onTilePointerDown?.(e, desc.id, 'menu_grid', desc.label)}
                onClick={() => {
                  if (shouldSuppressClick?.()) return;
                  if (isEditMode) {
                    onSelectEditItem?.(desc.id, 'menu_grid', desc.label);
                    return;
                  }
                  desc.onTrigger();
                }}
                className={`wl-drop-slot-shift !min-w-0 ${sizeClass} rounded-2xl border-2 flex flex-col items-center justify-center gap-1 text-center cursor-pointer relative select-none ${
                  isEditMode && !layout.locked && draggingItemId !== desc.id ? 'wl-layout-jiggle' : ''
                } ${isMergeTarget ? 'wl-folder-merge-target' : ''} ${
                  isShiftTarget ? 'border-dashed opacity-75' : ''
                } ${draggingItemId === desc.id ? 'opacity-45 scale-95' : ''}`}
                style={{
                  backgroundColor: isSelected ? '#1D283F' : desc.bgHex || '#0E1729',
                  borderColor: isSelected ? '#FACC15' : desc.borderHex,
                }}
              >
                {isEditMode && !layout.locked && (
                  <GripVertical className="w-3 h-3 text-slate-400 absolute top-1 right-1" />
                )}
                {isMergeTarget && (
                  <span className="absolute -top-2 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded bg-yellow-400 text-slate-950 text-[7.5px] font-black whitespace-nowrap z-10">
                    📁 Qovluq aç
                  </span>
                )}
                <span
                  className={`w-8 h-8 rounded-xl border flex items-center justify-center relative ${desc.iconBoxClass}`}
                  style={desc.iconBoxStyle}
                >
                  {desc.icon}
                  {desc.badge !== undefined && (
                    <span
                      className={`absolute -top-1 -right-1.5 px-1 rounded-full text-[7px] font-black whitespace-nowrap ${
                        desc.badgeClass || 'bg-amber-400 text-slate-950'
                      }`}
                    >
                      {desc.badge}
                    </span>
                  )}
                </span>
                <span
                  className={`text-[9.5px] font-extrabold leading-tight line-clamp-2 w-full ${
                    desc.textClass || 'text-slate-100'
                  }`}
                >
                  {desc.label}
                </span>
              </button>
            );
          })}
        </div>

        {/* All 8 Staff Roles inside Menyu (Matching Menyu App-Grid Design) */}
        <div
          data-testid="admin-menu-staff-roles-section"
          className="pt-2 border-t border-[#293A57] space-y-1.5"
        >
          <p className="text-[9.5px] font-black uppercase tracking-wider text-amber-300">
            Vəzifələr (8 Şöbə)
          </p>
          <div
            data-testid="admin-menu-staff-roles-grid"
            className="grid grid-cols-2 sm:grid-cols-4 gap-1.5"
          >
            {(Object.keys(STAFF_ROLE_TEMPLATES) as StaffRoleId[]).map((roleId) => {
              const role = STAFF_ROLE_TEMPLATES[roleId];
              const count = loadStaffAccounts().filter((s) => s.roleId === roleId).length;
              return (
                <button
                  key={role.roleId}
                  type="button"
                  data-testid={`admin-menu-role-tile-${role.roleId}`}
                  onClick={() => {
                    if (shouldSuppressClick?.()) return;
                    onOpenRoleAuthz?.();
                  }}
                  style={{ borderColor: role.accentHex, backgroundColor: '#0E1729' }}
                  className="wl-drop-slot-shift !min-w-0 p-2 rounded-2xl border-2 flex flex-col items-center justify-center gap-1 text-center cursor-pointer relative select-none"
                >
                  <span
                    className="w-8 h-8 rounded-xl border flex items-center justify-center relative"
                    style={{
                      backgroundColor: '#162033',
                      borderColor: role.accentHex,
                      color: role.accentHex,
                    }}
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span className="absolute -top-1 -right-1.5 px-1 rounded-full bg-[#0B1220] border border-[#334155] text-amber-300 font-mono text-[7px] font-black">
                      {count}
                    </span>
                  </span>
                  <span className="text-[9.5px] font-extrabold text-slate-100 leading-tight line-clamp-2 w-full">
                    {role.shortTitle}
                  </span>
                  <span className="text-[8px] font-semibold text-slate-400 truncate w-full">
                    {role.deptName}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Super Admin Dedicated Row in Menyu */}
        {isSuperAdmin && (onOpenCreateAdmin || onOpenManageAdmins) && (
          <div
            data-testid="superadmin-top-corner-stack"
            className="pt-2 border-t border-[#293A57] space-y-1.5"
          >
            <p className="text-[9.5px] font-black uppercase tracking-wider text-yellow-300">
              Super Admin İdarəetməsi
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              {onOpenCreateAdmin && (
                <button
                  type="button"
                  data-testid="superadmin-top-create-admin-btn"
                  onClick={onOpenCreateAdmin}
                  className="!min-w-0 p-2 rounded-xl bg-[#2A220B] border-2 border-[#FACC15] flex items-center justify-center gap-1.5 text-[10px] font-extrabold text-yellow-200 cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5 shrink-0" />
                  <span>Yeni Admin Yarat (+)</span>
                </button>
              )}
              {onOpenManageAdmins && (
                <button
                  type="button"
                  data-testid="superadmin-top-manage-admins-btn"
                  onClick={onOpenManageAdmins}
                  className="!min-w-0 p-2 rounded-xl bg-[#10233D] border-2 border-[#38BDF8] flex items-center justify-center gap-1.5 text-[10px] font-extrabold text-sky-200 cursor-pointer"
                >
                  <Users className="w-3.5 h-3.5 shrink-0" />
                  <span>Bütün Adminlərim</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* BLOCK 4: RELOCATED RECENT 24H REGISTRATIONS */}
      {recent24hNode && (
        <div className="rounded-2xl bg-[#111B2E] border-2 border-[#A855F7] p-1">
          {recent24hNode}
        </div>
      )}
    </div>
  );
}
