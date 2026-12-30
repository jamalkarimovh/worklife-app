import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Activity,
  AlertTriangle,
  Archive,
  ArrowLeft,
  ArrowLeftRight,
  Ban,
  BriefcaseBusiness,
  Building2,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  Edit3,
  Eye,
  FileText,
  FolderOpen,
  GripVertical,
  HelpCircle,
  KeyRound,
  Landmark,
  LayoutGrid,
  Lock,
  LogOut,
  Mail,
  MapPin,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  Phone,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  UserRound,
  Users,
  XCircle,
  Zap,
} from 'lucide-react';
import {
  readAuditEvents,
  recordAuditEvent,
  repairAuditChain,
  verifyAuditChain,
  type AccountType,
} from '../../core/security.ts';
import {
  formatCalloutStatusAz,
  formatJobStatusAz,
  formatOrderStatusAz,
  formatPaymentMethodAz,
  formatPortalLabelAz,
  formatSanctionKindAz,
} from './adminLabels.ts';
import { AvatarBadge } from '../../shared/components/AvatarBadge.tsx';
import { OfficialReceiptCard } from '../../shared/components/OfficialReceiptCard.tsx';
import { SectionCloseButton } from '../../shared/components/SectionCloseButton.tsx';
import { AdminInfoHelpButton } from './AdminInfoHelpButton.tsx';
import { AdminCornerHelp, type AdminCornerHelpKey } from './adminCornerHelp.tsx';
import { ADMIN_ACTION_HELP_META } from './staffHelpCatalog.ts';
import { copyTextToClipboard } from '../../shared/utils/clipboard.ts';
import { DEFAULT_CLOUD_API_BASE, triggerManualCloudRefresh } from '../../services/cloudSync.ts';
import {
  getLiveTelemetrySnapshot,
  pollLiveTelemetryFromServer,
  requestLocalClientGeoOnce,
  subscribeLiveTelemetry,
} from '../../services/liveTelemetry.ts';
import {
  adminApplyUserSanction,
  adminDeleteJobListing,
  adminDeleteUserAccountPermanently,
  adminLiftUserSanction,
  adminReissueMissingReceipt,
  adminUpdateCourierCalloutStatus,
  adminUpdateJobListing,
  adminUpdateMaterialOrderStatus,
  clearResolvedSystemErrors,
  deleteCompanyEntity,
  deleteCustomMarketStore,
  deleteExecutiveLetter,
  EXTRA_COURIER_POOL,
  findMissingReceiptsDiagnostics,
  getDefaultModuleOrderForRole,
  getDefaultPermissionsForRole,
  isUserSuspendedByAdmin,
  loadAdminConfig,
  loadAllMarketStores,
  loadAllWorkerReviews,
  loadCompanyEntities,
  loadCourierCallouts,
  loadExecutiveLetters,
  loadJobs,
  loadMarketOrders,
  loadMarketPromotions,
  loadStaffAccounts,
  loadSupportOperators,
  loadSystemErrors,
  loadUserSanctions,
  loadWallet,
  loadWorkLifeDocuments,
  resolveSystemError,
  saveAdminConfig,
  sendExecutiveLetter,
  STAFF_ROLE_TEMPLATES,
  subscribeWorkLifeState,
  toggleAdminPermissionBySuperAdmin,
  trackSubAdminSectionVisit,
  updateAdminSystemSettings,
  updateCompanyOfficeInfo,
  updateSubAdminPermission,
  type AdminPermissionsConfig,
  type AdminSystemConfig,
  type ExecutiveLetter,
  type MissingReceiptDiagnostic,
  type StaffMemberAccount,
  type StaffRoleId,
  type SystemErrorLogEntry,
} from '../../services/worklifeStore.ts';
import {
  isManagementDirectoryEntry,
  isUserCurrentlyOnline,
  loadOnlinePresenceMap,
  loadRegisteredUserDirectory,
  useOptionalAuth,
  type PublicUserDirectoryEntry,
} from '../auth/AuthContext.tsx';
import { AdminFolderModal, type ResolvedFolderChild } from './AdminFolderModal.tsx';
import { AdminInspectorModal, type InspectorTarget } from './AdminInspectorModal.tsx';
import { AdminLayoutEditBanner, type SelectedEditItem } from './AdminLayoutEditBanner.tsx';
import {
  cycleItemSize,
  deleteCustomLayoutPreset,
  dissolveFolder,
  extractFromFolder,
  getDefaultAdminLayout,
  getLayoutItemLabel,
  loadAdminLayout,
  mergeIntoFolder,
  moveItemCrossPanel,
  moveItemInSurface,
  publishGlobalAdminLayout,
  saveAdminLayout,
  saveCustomLayoutPreset,
  stepItemInSurface,
  toggleHiddenItem,
  updateFolderMeta,
  type AdminCustomLayoutConfig,
  type AdminLayoutFolder,
  type AdminLayoutPreset,
} from './adminLayoutStore.ts';
import { AdminLiveEventLogsCard } from './AdminLiveEventLogsCard.tsx';
import {
  AdminErrorDiagnosticsModal,
  buildAuditChainDiagnostic,
  buildMissingReceiptDiagnostic,
  buildSystemErrorDiagnostic,
  type ErrorDiagnosticItem,
  type ErrorDiagnosticReport,
} from './AdminErrorDiagnosticsModal.tsx';
import { AdminLiveMapSection } from './AdminLiveMapSection.tsx';
import { AdminLiveMetricsGrid } from './AdminLiveMetricsGrid.tsx';
import { AdminLiveTopologyCard } from './AdminLiveTopologyCard.tsx';
import { AdminNationwideAndRoadmapPanel } from './AdminNationwideAndRoadmapPanel.tsx';
import {
  AdminOverviewLiveCommandDeck,
  ORDERED_STAFF_PANEL_ITEMS,
} from './AdminOverviewLiveCommandDeck.tsx';
import { AdminMenuToolsView, type MenuCategoryId } from './AdminMenuToolsView.tsx';
import { AdminMetricDetailView } from './AdminMetricDetailView.tsx';
import { AdminRoleAuthorizationPanel } from './AdminRoleAuthorizationPanel.tsx';
import { AdminThemesPanel } from './AdminThemesPanel.tsx';
import { AdminSpeedometerGauge } from './AdminSpeedometerGauge.tsx';
import {
  loadQuantumOverviewTheme,
  saveQuantumOverviewTheme,
} from './QuantumSpeedometerPrimitives.tsx';
import { ADMIN_PERMISSION_GUIDES } from './adminPermissionGuides.ts';
import type {
  ConnectedDeviceInfo,
} from '../../services/liveTelemetry.ts';
import type { MetricDetailId } from './MatteSpeedometerPrimitives.tsx';
import { AdminUnlimitedControlCenter } from './AdminUnlimitedControlCenter.tsx';
import { AdminArchiveSection } from './AdminArchiveSection.tsx';
import { StaffExchangeHubPanel } from './StaffExchangeHubPanel.tsx';
import { StaffRoleIcon } from './StaffRoleIcons.tsx';
import { StaffRolePortalView } from './StaffRolePortalView.tsx';
import { useLongPressDrag } from './useLongPressDrag.ts';
import {
  ALL_ADMIN_PERMISSION_LABELS,
  SuperAdminCreateAdminView,
  SuperAdminManageAdminsView,
  SuperAdminOperatorsView,
} from './SuperAdminSuiteViews.tsx';

interface AdminDashboardModalProps {
  accountUid: string;
  accountType: AccountType;
  subAdminId?: string;
  standalone?: boolean;
  onSwitchToUserView?: () => void;
  onSignOut?: () => void;
  onClose: () => void;
  onShowToast: (msg: string) => void;
}

const CITY_FILTERS = ['Hamısı', 'Bakı', 'Gəncə', 'Sumqayıt', 'Lənkəran', 'Şəki'] as const;

type BottomSectionId =
  | 'overview'
  | 'users'
  | 'finance'
  | 'menu'
  | 'jobs'
  | 'map'
  | 'exchange'
  | 'archive'
  | 'roles'
  | 'system'
  | 'profile'
  | 'themes';
type SuperAdminOverlayView = null | 'create_admin' | 'manage_admins' | 'operators';
type StatDetailView = null | 'active_users' | 'new_24h' | 'system_errors';
type UserRoleFilter = 'all' | 'employer' | 'worker' | 'delivery' | 'market' | 'company';
type UserStateFilter = 'all' | 'online' | 'executing';
type CourierSubTab = 'registered' | 'online' | 'executing' | 'en_route';
type FinanceSubTab = 'bank' | 'receipts';
type JobsSubTab = 'listings' | 'orders' | 'reviews';
type JobStatusFilter = 'all' | 'open' | 'assigned' | 'completed' | 'cancelled';
type SystemSubTab = 'sanctions' | 'cms' | 'letters' | 'office' | 'audit' | 'super';

function triggerAuditJsonDownload(payload: Record<string, unknown>): void {
  if (typeof window === 'undefined' || typeof URL === 'undefined') return;
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `worklife-admin-audit-${Date.now()}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function AdminDashboardModal({
  accountUid,
  accountType,
  subAdminId,
  standalone = false,
  onSwitchToUserView,
  onSignOut,
  onClose,
  onShowToast,
}: AdminDashboardModalProps) {
  const isSuperAdmin = accountType === 'super_admin';

  // Primary Bottom Navigation History Stack, Stat Drill-Down & Super Admin Top-Right Corner Views
  const auth = useOptionalAuth();
  const [bottomSection, setBottomSection] = useState<BottomSectionId>('overview');
  const [sectionHistory, setSectionHistory] = useState<BottomSectionId[]>([]);
  const [sidebarExpanded, setSidebarExpanded] = useState(false);
  const [superAdminView, setSuperAdminView] = useState<SuperAdminOverlayView>(null);
  const [activeStaffPanelRole, setActiveStaffPanelRole] = useState<StaffRoleId | null>(null);
  const [statDetailView, setStatDetailView] = useState<StatDetailView>(null);
  const [selectedMetric, setSelectedMetric] = useState<MetricDetailId | null>(null);
  const [quantumOverviewActive, setQuantumOverviewActive] = useState<boolean>(() =>
    loadQuantumOverviewTheme()
  );

  const toggleQuantumOverviewTheme = () => {
    setQuantumOverviewActive((prev) => {
      const next = saveQuantumOverviewTheme(!prev);
      onShowToast(
        next
          ? 'Quantum 3D Holo-Kokpit şah əsər görünüşü aktivləşdirildi'
          : 'Standart göstərici görünüşünə qayıdıldı'
      );
      return next;
    });
  };
  const [recent24hVisible, setRecent24hVisible] = useState(true);
  const [recent24hFilter, setRecent24hFilter] = useState<'all' | 'worker' | 'employer'>('all');
  const [recent24hPage, setRecent24hPage] = useState(1);
  const [pendingCriticalAction, setPendingCriticalAction] = useState<{
    kind: 'block_user' | 'delete_user' | 'ban_author' | 'delete_job';
    id: string;
    label: string;
  } | null>(null);
  const [txDecisions, setTxDecisions] = useState<Record<string, 'approved' | 'rejected'>>({});

  // Admin Profil tab state
  const [isEditingAdminProfile, setIsEditingAdminProfile] = useState(false);
  const [adminNameDraft, setAdminNameDraft] = useState('');
  const [adminPhoneDraft, setAdminPhoneDraft] = useState('');
  const [adminEmailDraft, setAdminEmailDraft] = useState('');
  const [copiedOwnId, setCopiedOwnId] = useState(false);
  const [showAdminPwdBox, setShowAdminPwdBox] = useState(false);
  const [adminCurPwd, setAdminCurPwd] = useState('');
  const [adminNewPwd, setAdminNewPwd] = useState('');
  const [adminPwdFeedback, setAdminPwdFeedback] = useState<string | null>(null);

  // Granular sub-tabs & filters inside each bottom section
  const [userRoleFilter, setUserRoleFilter] = useState<UserRoleFilter>('all');
  const [userStateFilter, setUserStateFilter] = useState<UserStateFilter>('all');
  const [courierSubTab, setCourierSubTab] = useState<CourierSubTab>('registered');
  const [cityFilter, setCityFilter] = useState<string>('Hamısı');
  const [financeSubTab, setFinanceSubTab] = useState<FinanceSubTab>('bank');
  const [jobsSubTab, setJobsSubTab] = useState<JobsSubTab>('listings');
  const [adminReviewsFilter, setAdminReviewsFilter] = useState<'all' | 'received' | 'given'>('all');
  const [jobStatusFilter, setJobStatusFilter] = useState<JobStatusFilter>('all');
  const [systemSubTab, setSystemSubTab] = useState<SystemSubTab>('sanctions');

  // Top Header Alerts Drawer & Quick Search
  const [showAlertsDrawer, setShowAlertsDrawer] = useState(false);
  const [globalLookupQuery, setGlobalLookupQuery] = useState('');
  const [inspectorTarget, setInspectorTarget] = useState<InspectorTarget | null>(null);

  // Real-time 1s pulse + store subscription
  const [tick, setTick] = useState(0);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [config, setConfig] = useState(() => loadAdminConfig());
  const [officeAddress, setOfficeAddress] = useState(config.companyOfficeAddress);
  const [officePhone, setOfficePhone] = useState(config.companyOfficePhone);
  const [freeNotice, setFreeNotice] = useState(config.systemSettings.freeModeNotice);
  const [maintenanceBanner, setMaintenanceBanner] = useState(
    config.systemSettings.maintenanceBanner
  );
  const [maxRadius, setMaxRadius] = useState(String(config.systemSettings.maxSearchRadiusKm));

  const [jobs, setJobs] = useState(() => loadJobs());
  const [orders, setOrders] = useState(() => loadMarketOrders());
  const [letters, setLetters] = useState<ExecutiveLetter[]>(() => loadExecutiveLetters());
  const [systemErrors, setSystemErrors] = useState<SystemErrorLogEntry[]>(() => loadSystemErrors());
  const [activeDiagnostic, setActiveDiagnostic] = useState<ErrorDiagnosticReport | null>(null);
  const [auditSearchQuery, setAuditSearchQuery] = useState('');
  const [focusedMapDeviceId, setFocusedMapDeviceId] = useState<string | null>(null);
  const [topologyFastMode, setTopologyFastMode] = useState<boolean>(true);
  const [editingJobId, setEditingJobId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editAddress, setEditAddress] = useState('');
  const [editPrice, setEditPrice] = useState('');

  // Executive letters
  const [letterTitle, setLetterTitle] = useState('');
  const [letterBody, setLetterBody] = useState('');
  const [letterKind, setLetterKind] = useState<ExecutiveLetter['kind']>('letter');
  const [letterScope, setLetterScope] = useState<ExecutiveLetter['targetScope']>('all');
  const [letterTargetRole, setLetterTargetRole] = useState('worker');
  const [letterTargetUid, setLetterTargetUid] = useState('');

  // Searches, Quick Previews, System Undo & Interactive Permission Guides
  const [financeSearch, setFinanceSearch] = useState('');
  const [jobSearchQuery, setJobSearchQuery] = useState('');
  const [previewJobId, setPreviewJobId] = useState<string | null>(null);
  const [systemSearchQuery, setSystemSearchQuery] = useState('');
  const [systemUndoStack, setSystemUndoStack] = useState<
    Array<{ id: string; label: string; snapshot: AdminSystemConfig; tsIso: string }>
  >([]);
  const [expandedPermKey, setExpandedPermKey] = useState<keyof AdminPermissionsConfig | null>(null);
  const [menuInitialCategory, setMenuInitialCategory] = useState<MenuCategoryId>('security');
  const [menuOpenSignal, setMenuOpenSignal] = useState(0);
  const [menuResetSignal, setMenuResetSignal] = useState(0);
  const bottomNavScrollRef = useRef<HTMLElement | null>(null);

  // Smartphone-style Layout Studio (Dizayn Edit Mode) state
  const [layoutState, setLayoutState] = useState<{
    uid: string;
    config: AdminCustomLayoutConfig;
  }>(() => ({ uid: accountUid, config: loadAdminLayout(accountUid) }));
  const savedLayout =
    layoutState.uid === accountUid ? layoutState.config : loadAdminLayout(accountUid);
  const setSavedLayout = useCallback(
    (nextConfig: AdminCustomLayoutConfig) => {
      setLayoutState({ uid: accountUid, config: nextConfig });
    },
    [accountUid]
  );
  const [isLayoutEditMode, setIsLayoutEditMode] = useState(false);
  const [draftLayout, setDraftLayout] = useState<AdminCustomLayoutConfig>(() =>
    loadAdminLayout(accountUid)
  );
  const [layoutUndoStack, setLayoutUndoStack] = useState<AdminCustomLayoutConfig[]>([]);
  const [sectionBeforeLayoutEdit, setSectionBeforeLayoutEdit] =
    useState<BottomSectionId>('overview');
  const [selectedEditItem, setSelectedEditItem] = useState<SelectedEditItem | null>(null);
  const [openFolderId, setOpenFolderId] = useState<string | null>(null);
  const activeLayout = isLayoutEditMode ? draftLayout : savedLayout;

  const mutateDraftLayout = useCallback(
    (updater: (prev: AdminCustomLayoutConfig) => AdminCustomLayoutConfig) => {
      setDraftLayout((prev) => {
        if (prev.locked) return prev;
        const next = updater(prev);
        if (next === prev) return prev;
        setLayoutUndoStack((stk) => [...stk.slice(-24), prev]);
        return next;
      });
    },
    []
  );

  const enterLayoutEditMode = (targetScreen?: 'overview' | 'menu') => {
    setSectionBeforeLayoutEdit(bottomSection);
    setDraftLayout(loadAdminLayout(accountUid));
    setLayoutUndoStack([]);
    setSelectedEditItem(null);
    setOpenFolderId(null);
    setSuperAdminView(null);
    setSelectedMetric(null);
    setStatDetailView(null);
    setIsLayoutEditMode(true);
    if (targetScreen) {
      setBottomSection(targetScreen);
    } else if (bottomSection !== 'overview' && bottomSection !== 'menu') {
      setBottomSection('overview');
    }
  };

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onExternalTab = (ev: Event) => {
      const sec = (ev as CustomEvent<string>).detail as BottomSectionId | undefined;
      if (
        sec &&
        ['overview', 'users', 'finance', 'menu', 'jobs', 'roles', 'system', 'profile', 'themes'].includes(sec)
      ) {
        setSuperAdminView(null);
        setStatDetailView(null);
        setSelectedMetric(null);
        setBottomSection(sec);
      }
    };
    window.addEventListener('worklife:admin-select-tab', onExternalTab);
    return () => window.removeEventListener('worklife:admin-select-tab', onExternalTab);
  }, []);

  const confirmLayoutEdit = () => {
    const saved = saveAdminLayout(accountUid, draftLayout);
    setSavedLayout(saved);
    setIsLayoutEditMode(false);
    setSelectedEditItem(null);
    setOpenFolderId(null);
    setBottomSection(sectionBeforeLayoutEdit);
    recordAuditEvent({
      action: 'ADMIN_ACTION',
      actorUid: accountUid,
      targetId: accountUid,
      summary: 'Admin panel düzülüşü yeniləndi və yadda saxlanıldı',
    });
    onShowToast('Yeni düzülüş təsdiqləndi və tətbiq edildi');
  };

  const cancelLayoutEdit = () => {
    setIsLayoutEditMode(false);
    setSelectedEditItem(null);
    setOpenFolderId(null);
    setBottomSection(sectionBeforeLayoutEdit);
    onShowToast('Düzülüş dəyişiklikləri ləğv edildi');
  };

  const longPressDrag = useLongPressDrag({
    isEditMode: isLayoutEditMode,
    locked: activeLayout.locked,
    folderIds: activeLayout.folders.map((f) => f.id),
    onAutoEnterEditMode: (itemId, surface, label) => {
      setSectionBeforeLayoutEdit(bottomSection);
      setDraftLayout(loadAdminLayout(accountUid));
      setLayoutUndoStack([]);
      setSelectedEditItem({ itemId, surface, label });
      setIsLayoutEditMode(true);
      onShowToast('Düzülüş redaktəsi açıldı — istədiyiniz yerə sürüşdürün');
    },
    onLiveShiftPreview: (surface, fromId, toId) => {
      mutateDraftLayout((prev) => moveItemInSurface(prev, surface, fromId, toId));
    },
    onMergeFolder: (surface, fromId, targetId) => {
      mutateDraftLayout((prev) => mergeIntoFolder(prev, surface, fromId, targetId));
      setSelectedEditItem(null);
      onShowToast('Yeni qovluq yaradıldı və ikonlar yerləşdirildi');
    },
    onCrossPanelDrop: (itemId, targetSurface) => {
      mutateDraftLayout((prev) => moveItemCrossPanel(prev, itemId, targetSurface));
      setSelectedEditItem(null);
      onShowToast(
        targetSurface === 'overview_cards'
          ? 'İkon Əsas səhifəyə köçürüldü'
          : 'Kart Menyu bölməsinə köçürüldü'
      );
    },
    onHideDrop: (itemId) => {
      if (itemId === 'overview') return;
      mutateDraftLayout((prev) => toggleHiddenItem(prev, itemId));
      setSelectedEditItem(null);
      onShowToast('Element Gizli bölməyə köçürüldü');
    },
    onSelectItem: (itemId, surface, label) => {
      setSelectedEditItem({ itemId, surface, label });
    },
  });

  const refreshAll = () => {
    setConfig(loadAdminConfig());
    setJobs(loadJobs());
    setOrders(loadMarketOrders());
    setLetters(loadExecutiveLetters());
    setSystemErrors(loadSystemErrors());
    setTick((v) => v + 1);
  };

  const handleLiveSyncRefresh = () => {
    void triggerManualCloudRefresh().then(() => {
      void pollLiveTelemetryFromServer(DEFAULT_CLOUD_API_BASE);
      refreshAll();
      onShowToast('Sistem məlumatları serverlə sinxronlaşdırıldı');
    });
  };

  useEffect(() => {
    const isTestMode =
      typeof import.meta !== 'undefined' && import.meta.env?.MODE === 'test';
    const unsub = subscribeWorkLifeState(() => {
      setConfig(loadAdminConfig());
      setJobs(loadJobs());
      setOrders(loadMarketOrders());
      setLetters(loadExecutiveLetters());
      setSystemErrors(loadSystemErrors());
      setNowMs(Date.now());
      setTick((v) => v + 1);
    });
    const unsubTelemetry = subscribeLiveTelemetry(() => {
      setTick((v) => (v + 1) % 100000);
    });
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
      setTick((v) => (v + 1) % 100000);
    }, 1000);
    let syncTimer: number | null = null;
    let telemetryTimer: number | null = null;
    let fastUiTimer: number | null = null;
    if (!isTestMode) {
      void requestLocalClientGeoOnce();
      void triggerManualCloudRefresh();
      void pollLiveTelemetryFromServer(DEFAULT_CLOUD_API_BASE);
      syncTimer = window.setInterval(() => {
        void triggerManualCloudRefresh();
      }, 6000);
      telemetryTimer = window.setInterval(() => {
        const isOnline = typeof navigator === 'undefined' ? true : navigator.onLine !== false;
        if (!isOnline) {
          setTopologyFastMode(false);
          return;
        }
        void pollLiveTelemetryFromServer(DEFAULT_CLOUD_API_BASE).then(() => {
          setTopologyFastMode(true);
        });
      }, 1000);
      // 0.2s (200ms) smooth real-time topology UI tick (auto-pauses when offline or degraded)
      fastUiTimer = window.setInterval(() => {
        const isOnline = typeof navigator === 'undefined' ? true : navigator.onLine !== false;
        if (isOnline && typeof document !== 'undefined' && document.visibilityState === 'visible') {
          setTick((v) => (v + 1) % 100000);
        }
      }, 200);
    }
    return () => {
      unsub();
      unsubTelemetry();
      window.clearInterval(timer);
      if (syncTimer !== null) window.clearInterval(syncTimer);
      if (telemetryTimer !== null) window.clearInterval(telemetryTimer);
      if (fastUiTimer !== null) window.clearInterval(fastUiTimer);
    };
  }, []);

  void tick;
  const directoryUsers = loadRegisteredUserDirectory();
  const presenceMap = loadOnlinePresenceMap();
  const marketStores = loadAllMarketStores();
  const companies = loadCompanyEntities();
  const callouts = loadCourierCallouts();
  const reviews = loadAllWorkerReviews();
  const receipts = loadWorkLifeDocuments();
  const wallet = loadWallet();
  const missingReceipts = findMissingReceiptsDiagnostics(wallet.transactions);
  const sanctions = loadUserSanctions();
  const audits = readAuditEvents();
  const chain = verifyAuditChain(audits);

  const deletedUidSet = new Set(
    sanctions.filter((s) => s.active && s.kind === 'deleted').map((s) => s.targetUid)
  );
  const subAdminIdSet = new Set(config.subAdmins.map((sa) => sa.id));

  // Build unified live user list by merging directory + live presence heartbeats + active job/order actors,
  // strictly excluding ALL Admin / Super Admin / Sub-Admin management profiles.
  const mergedUsersMap = new Map<string, PublicUserDirectoryEntry>();
  const shouldExcludeAccount = (entry: {
    uid?: string;
    displayName?: string;
    email?: string;
    accountType?: string;
    accountStatus?: string;
  }) => {
    if (!entry.uid) return true;
    if (entry.uid === accountUid || subAdminIdSet.has(entry.uid) || deletedUidSet.has(entry.uid)) {
      return true;
    }
    if (entry.accountStatus === 'deleted') return true;
    return isManagementDirectoryEntry(entry);
  };

  for (const u of directoryUsers) {
    if (shouldExcludeAccount(u)) continue;
    mergedUsersMap.set(u.uid, u);
  }

  for (const p of Object.values(presenceMap)) {
    if (shouldExcludeAccount(p)) continue;
    const prev = mergedUsersMap.get(p.uid);
    const seenIso = new Date(p.lastSeenAtMs).toISOString();
    if (prev) {
      const prevSeenMs = prev.lastSeenAtIso ? Date.parse(prev.lastSeenAtIso) : 0;
      mergedUsersMap.set(p.uid, {
        ...prev,
        displayName: p.displayName || prev.displayName,
        avatarUrl: p.avatarUrl || prev.avatarUrl,
        phone: p.phone || prev.phone,
        email: p.email || prev.email,
        cityAddress: p.cityAddress || prev.cityAddress,
        workerProfession: p.workerProfession || prev.workerProfession,
        activePortal: p.activePortal || prev.activePortal,
        ownedPortals: p.ownedPortals || prev.ownedPortals,
        lastSeenAtIso: p.lastSeenAtMs >= prevSeenMs ? seenIso : prev.lastSeenAtIso,
      });
    } else {
      mergedUsersMap.set(p.uid, {
        uid: p.uid,
        userIdCode: p.userIdCode || '--------',
        displayName: p.displayName,
        avatarUrl: p.avatarUrl,
        phone: p.phone,
        email: p.email,
        cityAddress: p.cityAddress,
        workerProfession: p.workerProfession,
        activePortal: p.activePortal,
        ownedPortals: p.ownedPortals || ['employer', p.activePortal],
        accountType: p.accountType || 'user',
        updatedAtIso: seenIso,
        lastSeenAtIso: seenIso,
      });
    }
  }

  // Synthesize missing users visible through synced jobs/reservations/orders (real workers/employers on other phones)
  for (const j of jobs) {
    if (
      j.employerId &&
      !mergedUsersMap.has(j.employerId) &&
      !shouldExcludeAccount({ uid: j.employerId, displayName: j.employerName })
    ) {
      mergedUsersMap.set(j.employerId, {
        uid: j.employerId,
        userIdCode: j.employerMaskedProxy?.replace(/\D/g, '').padStart(8, '0').slice(-8) || '--------',
        displayName: j.employerName || 'İşsahibi',
        activePortal: 'employer',
        ownedPortals: ['employer'],
        cityAddress: j.exactAddressNote || 'Bakı, Azərbaycan',
        accountType: 'user',
        updatedAtIso: j.createdAtIso || new Date(nowMs).toISOString(),
      });
    }
    for (const r of j.reservations) {
      if (
        r.workerId &&
        !mergedUsersMap.has(r.workerId) &&
        !shouldExcludeAccount({
          uid: r.workerId,
          displayName: r.workerName,
          email: r.email,
        })
      ) {
        mergedUsersMap.set(r.workerId, {
          uid: r.workerId,
          userIdCode: r.workerIdCode || '--------',
          displayName: r.workerName,
          avatarUrl: r.avatarUrl,
          phone: r.contactPhone,
          whatsappNumber: r.whatsappPhone,
          email: r.email,
          workerProfession: r.professionId,
          activePortal: 'worker',
          ownedPortals: ['employer', 'worker'],
          cityAddress: j.exactAddressNote || 'Bakı, Azərbaycan',
          accountType: 'user',
          updatedAtIso: r.reservedAtIso || new Date(nowMs).toISOString(),
        });
      }
    }
  }

  for (const o of orders) {
    if (
      o.workerId &&
      !mergedUsersMap.has(o.workerId) &&
      !shouldExcludeAccount({ uid: o.workerId, displayName: o.workerName })
    ) {
      mergedUsersMap.set(o.workerId, {
        uid: o.workerId,
        userIdCode: '--------',
        displayName: o.workerName || 'Usta',
        activePortal: 'worker',
        ownedPortals: ['employer', 'worker'],
        cityAddress: o.jobAddress || 'Bakı, Azərbaycan',
        accountType: 'user',
        updatedAtIso: o.createdAtIso || new Date(nowMs).toISOString(),
      });
    }
  }

  const users = Array.from(mergedUsersMap.values());
  const isOnlineUser = (u: PublicUserDirectoryEntry) =>
    isUserCurrentlyOnline(u.uid, presenceMap, u, nowMs) && !isUserSuspendedByAdmin(u.uid);

  // Derived role counts for separate colored cards (real non-admin users only)
  const registeredEmployers = users.filter(
    (u) => u.activePortal === 'employer' || u.ownedPortals?.includes('employer')
  );
  const activeEmployers = registeredEmployers.filter(
    (u) =>
      isOnlineUser(u) ||
      jobs.some((j) => j.employerId === u.uid && (j.status === 'open' || j.status === 'assigned'))
  );
  const registeredWorkers = users.filter(
    (u) => u.activePortal === 'worker' || u.ownedPortals?.includes('worker')
  );
  const executingWorkers = registeredWorkers.filter((u) =>
    jobs.some(
      (j) =>
        (j.status === 'assigned' &&
          (j.selectedWorkerId === u.uid || j.approvedWorkerIds?.includes(u.uid))) ||
        ((j.status === 'open' || j.status === 'assigned') &&
          j.reservations.some((r) => r.workerId === u.uid && r.status === 'approved'))
    )
  );
  const onlineWorkers = registeredWorkers.filter((u) => isOnlineUser(u));

  const registeredCouriers = users.filter(
    (u) => u.activePortal === 'delivery' || u.ownedPortals?.includes('delivery')
  );
  const onlineCouriers = registeredCouriers.filter((u) => isOnlineUser(u));
  const totalCourierCount = registeredCouriers.length + EXTRA_COURIER_POOL.length;
  const activeCallouts = callouts.filter((c) => c.status !== 'arrived');
  const enRouteCallouts = callouts.filter((c) => c.status === 'en_route' || c.status === 'accepted_viewing');

  const openJobs = jobs.filter((j) => j.status === 'open');
  const assignedJobs = jobs.filter((j) => j.status === 'assigned');
  const completedJobs = jobs.filter((j) => j.status === 'completed');
  const activeSanctions = sanctions.filter((s) => s.active);

  // Real-time Speedometer Score (1.0 .. 10.0) & 3 Overview Clickable Stats
  const activeOpsCount = openJobs.length + assignedJobs.length + activeCallouts.length + orders.length;
  const activeUsersList = users
    .filter(
      (u) =>
        !isUserSuspendedByAdmin(u.uid) &&
        u.accountStatus !== 'banned' &&
        u.accountStatus !== 'deleted'
    )
    .sort((a, b) => Number(isOnlineUser(b)) - Number(isOnlineUser(a)));
  const cutoff24hMs = nowMs - 24 * 60 * 60 * 1000;
  const newUsers24hList = users.filter((u) => {
    const ts = Date.parse(u.createdAtIso || u.updatedAtIso || '');
    return Number.isFinite(ts) && ts >= cutoff24hMs;
  });
  const unresolvedSystemErrors = systemErrors.filter((e) => !e.resolved);
  const totalSystemErrorsCount =
    missingReceipts.length + unresolvedSystemErrors.length + (chain.valid ? 0 : 1);

  const handleFindInAudit = (code: string) => {
    const trimmed = code.trim();
    setActiveDiagnostic(null);
    setAuditSearchQuery(trimmed);
    setSystemSubTab('audit');
    selectBottomSection('system');
    onShowToast(`Audit jurnalında axtarılır: ${trimmed}`);
  };

  const handleShowDeviceOnMap = (device: ConnectedDeviceInfo) => {
    setActiveDiagnostic(null);
    setFocusedMapDeviceId(device.clientId);
    selectBottomSection('map');
    onShowToast(`Xəritədə göstərilir: ${device.ip}`);
  };

  const handleAutoFixAllErrors = () => {
    let fixedReceipts = 0;
    let fixedErrors = 0;
    let repairedAudit = false;
    for (const m of missingReceipts) {
      adminReissueMissingReceipt({
        entityType: m.entityType,
        entityId: m.entityId,
        actorUid: accountUid,
      });
      fixedReceipts += 1;
    }
    for (const err of unresolvedSystemErrors) {
      resolveSystemError({ errorId: err.id, actorUid: accountUid });
      fixedErrors += 1;
    }
    if (!verifyAuditChain().valid) {
      repairAuditChain(accountUid);
      repairedAudit = true;
    }
    recordAuditEvent({
      actorUid: accountUid,
      action: 'ADMIN_ACTION',
      targetId: 'AUTO_FIX_BATCH',
      summary: `Avtomatik düzəliş icra edildi: ${fixedReceipts} qaimə bərpa edildi, ${fixedErrors} sistem xətası bağlandı${repairedAudit ? ', audit zənciri bərpa edildi' : ''}`,
      severity: 'info',
    });
    setSystemErrors(loadSystemErrors());
    refreshAll();
    onShowToast(
      `Avtomatik düzəliş tamamlandı: ${fixedReceipts} qaimə, ${fixedErrors} xəta${repairedAudit ? ', audit zənciri bərpa edildi ✓' : ''}`
    );
  };

  const allDiagnosticErrorItems: ErrorDiagnosticItem[] = [
    ...(!chain.valid
      ? [
          {
            id: 'audit_chain_warn',
            kind: 'audit' as const,
            kindLabel: 'Audit Zənciri',
            title: 'Audit Zənciri Tamlığı Xəbərdarlığı',
            detail: 'Kriptoqrafik hash zəncirində ardıcıllıq uyğunsuzluğu müşahidə edildi.',
            auditCode: 'AUDIT_CHAIN',
            autoFixable: true,
            onFixSingle: () => {
              repairAuditChain(accountUid);
              refreshAll();
              onShowToast('Audit zənciri bərpa edildi ✓');
            },
          },
        ]
      : []),
    ...missingReceipts.map((m) => ({
      id: m.id,
      kind: 'receipt' as const,
      kindLabel: 'Qaimə / Çek',
      title: m.title,
      detail: `${m.reason} · ${m.actorName || m.actorUid || 'İstifadəçi'} · ${m.amountAzn} AZN`,
      auditCode: m.entityId,
      autoFixable: true,
      onFixSingle: () => handleFixMissing(m),
    })),
    ...unresolvedSystemErrors.map((err) => ({
      id: err.id,
      kind: 'system_error' as const,
      kindLabel: 'Sistem Xətası',
      title: err.title,
      detail: `${err.details} (${err.source})`,
      auditCode: err.id,
      autoFixable: true,
      onFixSingle: () => {
        setSystemErrors(resolveSystemError({ errorId: err.id, actorUid: accountUid }));
        onShowToast('Sistem xətası həll edildi');
      },
    })),
  ];

  const onlineUsersCount = users.filter((u) => isOnlineUser(u)).length;
  const liveTelemetry = getLiveTelemetrySnapshot({
    onlineUsersCount,
    registeredUsersCount: users.length,
    activeOpsCount,
    unresolvedErrorsCount: unresolvedSystemErrors.length + (chain.valid ? 0 : 1),
    missingReceiptsCount: missingReceipts.length,
  });
  const speedScore = liveTelemetry.speedScore;
  const latencyMs = liveTelemetry.pingMs;

  const filteredRecent24hUsers = newUsers24hList.filter((u) => {
    if (recent24hFilter === 'all') return true;
    return u.activePortal === recent24hFilter || u.ownedPortals?.includes(recent24hFilter);
  });

  const activeSubAdmin = subAdminId
    ? config.subAdmins.find((s) => s.id === subAdminId) ?? null
    : null;

  const can = (perm: keyof AdminPermissionsConfig) => {
    if (isSuperAdmin) return true;
    if (activeSubAdmin) return Boolean(activeSubAdmin.permissions[perm]);
    return Boolean(config.adminPermissions[perm]);
  };

  // Search matches across users, couriers, companies, markets, jobs
  const qClean = globalLookupQuery.trim().toLowerCase();
  const matchedUsers = qClean
    ? users.filter(
        (u) =>
          u.displayName.toLowerCase().includes(qClean) ||
          u.userIdCode.toLowerCase().includes(qClean) ||
          u.uid.toLowerCase().includes(qClean) ||
          (u.phone && u.phone.toLowerCase().includes(qClean)) ||
          (u.cityAddress && u.cityAddress.toLowerCase().includes(qClean))
      )
    : [];

  const handleGlobalLookup = () => {
    if (!qClean) {
      onShowToast('Ad, 8-rəqəmli ID, Obyekt ID, VÖEN və ya Elan № daxil edin');
      return;
    }
    if (matchedUsers.length > 0) {
      setInspectorTarget({ kind: 'user', user: matchedUsers[0] });
      return;
    }
    const foundCallout = callouts.find(
      (c) =>
        c.courierName.toLowerCase().includes(qClean) ||
        c.courierPlate.toLowerCase().includes(qClean) ||
        c.id.toLowerCase().includes(qClean)
    );
    if (foundCallout) {
      setInspectorTarget({ kind: 'courier', callout: foundCallout });
      return;
    }
    const foundCompany = companies.find(
      (c) =>
        c.id.toLowerCase().includes(qClean) ||
        c.name.toLowerCase().includes(qClean) ||
        (c.voen && c.voen.toLowerCase().includes(qClean))
    );
    if (foundCompany) {
      setInspectorTarget({ kind: 'company', entity: foundCompany });
      return;
    }
    const foundMarket = marketStores.find(
      (m) => m.id.toLowerCase().includes(qClean) || m.name.toLowerCase().includes(qClean)
    );
    if (foundMarket) {
      setInspectorTarget({ kind: 'market', store: foundMarket });
      return;
    }
    const foundJob = jobs.find(
      (j) =>
        j.id.toLowerCase().includes(qClean) ||
        `#${j.jobNumber}` === qClean ||
        String(j.jobNumber) === qClean ||
        j.title.toLowerCase().includes(qClean)
    );
    if (foundJob) {
      setInspectorTarget({ kind: 'job', job: foundJob });
      return;
    }
    const foundReceipt = receipts.find(
      (r) => r.docNumber.toLowerCase().includes(qClean) || r.id.toLowerCase().includes(qClean)
    );
    if (foundReceipt) {
      setInspectorTarget({ kind: 'receipt', doc: foundReceipt });
      return;
    }
    onShowToast('Axtarışa uyğun qeyd tapılmadı');
  };

  const handleCopy = async (text: string, msg = 'Məlumat kopyalandı') => {
    await copyTextToClipboard(text);
    onShowToast(msg);
  };

  const pushSystemUndo = (label: string, prevConfig: AdminSystemConfig) => {
    const cloned = JSON.parse(JSON.stringify(prevConfig)) as AdminSystemConfig;
    setSystemUndoStack((prev) => [
      { id: `undo_${Date.now()}`, label, snapshot: cloned, tsIso: new Date().toISOString() },
      ...prev.slice(0, 9),
    ]);
  };

  const handleSystemUndo = () => {
    const latest = systemUndoStack[0];
    if (!latest) return;
    saveAdminConfig(latest.snapshot);
    setConfig(latest.snapshot);
    setOfficeAddress(latest.snapshot.companyOfficeAddress);
    setOfficePhone(latest.snapshot.companyOfficePhone);
    setFreeNotice(latest.snapshot.systemSettings.freeModeNotice);
    setMaintenanceBanner(latest.snapshot.systemSettings.maintenanceBanner);
    setMaxRadius(String(latest.snapshot.systemSettings.maxSearchRadiusKm));
    setSystemUndoStack((prev) => prev.slice(1));
    recordAuditEvent({
      action: 'ADMIN_ACTION',
      actorUid: accountUid,
      targetId: latest.id,
      summary: `Geri Al (Undo): ${latest.label}`,
    });
    refreshAll();
    onShowToast(`Geri qaytarıldı: ${latest.label}`);
  };

  const handleSaveOffice = () => {
    if (!can('canEditCompanyOffice')) {
      onShowToast('Bu funksiya Super Admin tərəfindən bağlanıb.');
      return;
    }
    pushSystemUndo('Ofis ünvanı / telefonu', config);
    setConfig(
      updateCompanyOfficeInfo({
        address: officeAddress,
        phone: officePhone,
        actorUid: accountUid,
      })
    );
    onShowToast('Şirkət ofis ünvanı və telefonu yadda saxlanıldı');
  };

  const handleSaveSystemSettings = () => {
    pushSystemUndo('Sistem parametrləri', config);
    setConfig(
      updateAdminSystemSettings({
        settings: {
          freeModeNotice: freeNotice,
          maintenanceBanner,
          maxSearchRadiusKm: Number(maxRadius) || 500,
        },
        actorUid: accountUid,
      })
    );
    onShowToast('Sistem ayarları yeniləndi');
  };

  const handleSendLetter = () => {
    if (!can('canSendExecutiveLetters')) {
      onShowToast('Məktub göndərmə səlahiyyəti Super Admin tərəfindən bağlanıb.');
      return;
    }
    if (!letterTitle.trim() || !letterBody.trim()) {
      onShowToast('Məktub başlığı və mətnini daxil edin');
      return;
    }
    sendExecutiveLetter({
      title: letterTitle,
      body: letterBody,
      kind: letterKind,
      targetScope: letterScope,
      targetRole: letterScope === 'role' ? letterTargetRole : undefined,
      targetUserUid: letterScope === 'user' ? letterTargetUid.trim() : undefined,
      senderName: isSuperAdmin
        ? 'Super Admin (İdarə Heyəti)'
        : activeSubAdmin?.displayName || 'Admin (İdarə Heyəti)',
      senderRole: isSuperAdmin ? 'super_admin' : 'admin',
      actorUid: accountUid,
    });
    setLetters(loadExecutiveLetters());
    setLetterTitle('');
    setLetterBody('');
    onShowToast('İdarə Heyəti məktubu göndərildi');
  };

  const handleFixMissing = (item: MissingReceiptDiagnostic) => {
    const ok = adminReissueMissingReceipt({
      entityType: item.entityType,
      entityId: item.entityId,
      actorUid,
    });
    if (ok) {
      refreshAll();
      onShowToast('Qaimə / çek bərpa edildi və göndərildi');
    }
  };

  const actorUid = accountUid;

  // Filtered users list for `users` bottom tab
  const matchesCity = (addr?: string) => {
    if (cityFilter === 'Hamısı') return true;
    return (addr || 'Bakı, Azərbaycan').toLowerCase().includes(cityFilter.toLowerCase());
  };

  const roleFilteredUsers = users.filter((u) => {
    if (!matchesCity(u.cityAddress)) return false;
    if (userRoleFilter === 'all') return true;
    const ownsRole = u.activePortal === userRoleFilter || u.ownedPortals?.includes(userRoleFilter);
    if (!ownsRole) return false;
    if (userRoleFilter === 'employer' && userStateFilter === 'executing') {
      return (
        isOnlineUser(u) ||
        jobs.some((j) => j.employerId === u.uid && (j.status === 'open' || j.status === 'assigned'))
      );
    }
    if (userRoleFilter === 'worker') {
      if (userStateFilter === 'executing') {
        return jobs.some(
          (j) =>
            (j.status === 'assigned' &&
              (j.selectedWorkerId === u.uid || j.approvedWorkerIds?.includes(u.uid))) ||
            ((j.status === 'open' || j.status === 'assigned') &&
              j.reservations.some((r) => r.workerId === u.uid && r.status === 'approved'))
        );
      }
      if (userStateFilter === 'online') {
        return isOnlineUser(u);
      }
    }
    if (userRoleFilter === 'delivery' && courierSubTab === 'online') {
      return isOnlineUser(u);
    }
    return true;
  });

  // Colored-border dashboard buttons below the speedometer on `Əsas`
  const overviewCards: Array<{
    testId: string;
    label: string;
    count: string | number;
    borderClass: string;
    countClass: string;
    onClick: () => void;
  }> = [
    {
      testId: 'admin-card-registered-employers',
      label: 'Qeydiyyatda olan iş sahibləri',
      count: registeredEmployers.length,
      borderClass: 'border-indigo-500/80 border-l-4 border-l-indigo-400',
      countClass: 'text-indigo-300',
      onClick: () => {
        setUserRoleFilter('employer');
        setUserStateFilter('all');
        setBottomSection('users');
      },
    },
    {
      testId: 'admin-card-active-employers',
      label: 'Aktiv iş sahibləri',
      count: activeEmployers.length,
      borderClass: 'border-blue-500/80 border-l-4 border-l-blue-400',
      countClass: 'text-blue-300',
      onClick: () => {
        setUserRoleFilter('employer');
        setUserStateFilter('executing');
        setBottomSection('users');
      },
    },
    {
      testId: 'admin-card-registered-workers',
      label: 'Qeydiyyatda olan ustalar',
      count: registeredWorkers.length,
      borderClass: 'border-teal-500/80 border-l-4 border-l-teal-400',
      countClass: 'text-teal-300',
      onClick: () => {
        setUserRoleFilter('worker');
        setUserStateFilter('all');
        setBottomSection('users');
      },
    },
    {
      testId: 'admin-card-online-workers',
      label: 'Onlayn olan ustalar',
      count: onlineWorkers.length,
      borderClass: 'border-emerald-500/80 border-l-4 border-l-emerald-400',
      countClass: 'text-emerald-300',
      onClick: () => {
        setUserRoleFilter('worker');
        setUserStateFilter('online');
        setBottomSection('users');
      },
    },
    {
      testId: 'admin-card-executing-workers',
      label: 'İş icra edən ustalar',
      count: executingWorkers.length,
      borderClass: 'border-green-500/80 border-l-4 border-l-green-400',
      countClass: 'text-green-300',
      onClick: () => {
        setUserRoleFilter('worker');
        setUserStateFilter('executing');
        setBottomSection('users');
      },
    },
    {
      testId: 'admin-card-registered-couriers',
      label: 'Qeydiyyatda olan kuryerlər',
      count: totalCourierCount,
      borderClass: 'border-sky-500/80 border-l-4 border-l-sky-400',
      countClass: 'text-sky-300',
      onClick: () => {
        setUserRoleFilter('delivery');
        setCourierSubTab('registered');
        setBottomSection('users');
      },
    },
    {
      testId: 'admin-card-online-couriers',
      label: 'Onlayn olan kuryerlər',
      count: onlineCouriers.length,
      borderClass: 'border-cyan-500/80 border-l-4 border-l-cyan-400',
      countClass: 'text-cyan-300',
      onClick: () => {
        setUserRoleFilter('delivery');
        setCourierSubTab('online');
        setBottomSection('users');
      },
    },
    {
      testId: 'admin-card-executing-couriers',
      label: 'İş icra edən / Yolda kuryerlər',
      count: `${activeCallouts.length} / ${enRouteCallouts.length}`,
      borderClass: 'border-blue-400/80 border-l-4 border-l-cyan-300',
      countClass: 'text-cyan-200',
      onClick: () => {
        setUserRoleFilter('delivery');
        setCourierSubTab('executing');
        setBottomSection('users');
      },
    },
    {
      testId: 'admin-card-markets',
      label: 'Marketlər və Satış Nöqtələri',
      count: marketStores.length,
      borderClass: 'border-amber-500/80 border-l-4 border-l-amber-400',
      countClass: 'text-amber-300',
      onClick: () => {
        setUserRoleFilter('market');
        setBottomSection('users');
      },
    },
    {
      testId: 'admin-card-material-orders',
      label: 'Material Sifarişləri',
      count: orders.length,
      borderClass: 'border-yellow-500/80 border-l-4 border-l-yellow-400',
      countClass: 'text-yellow-300',
      onClick: () => {
        setJobsSubTab('orders');
        setBottomSection('jobs');
      },
    },
    {
      testId: 'admin-card-companies',
      label: 'Şirkətlər, Obyektlər, Servislər',
      count: companies.length,
      borderClass: 'border-violet-500/80 border-l-4 border-l-violet-400',
      countClass: 'text-violet-300',
      onClick: () => {
        setUserRoleFilter('company');
        setBottomSection('users');
      },
    },
    {
      testId: 'admin-card-open-jobs',
      label: 'Açıq Elanlar',
      count: openJobs.length,
      borderClass: 'border-purple-500/80 border-l-4 border-l-purple-400',
      countClass: 'text-purple-300',
      onClick: () => {
        setJobsSubTab('listings');
        setJobStatusFilter('open');
        setBottomSection('jobs');
      },
    },
    {
      testId: 'admin-card-assigned-jobs',
      label: 'İcrada Olan İşlər',
      count: assignedJobs.length,
      borderClass: 'border-teal-400/80 border-l-4 border-l-emerald-300',
      countClass: 'text-teal-200',
      onClick: () => {
        setJobsSubTab('listings');
        setJobStatusFilter('assigned');
        setBottomSection('jobs');
      },
    },
    {
      testId: 'admin-card-completed-jobs',
      label: 'Tamamlanmış İşlər',
      count: completedJobs.length,
      borderClass: 'border-emerald-600/80 border-l-4 border-l-emerald-500',
      countClass: 'text-emerald-300',
      onClick: () => {
        setJobsSubTab('listings');
        setJobStatusFilter('completed');
        setBottomSection('jobs');
      },
    },
    {
      testId: 'admin-kpi-finance',
      label: 'Bank və Pul Köçürmələri',
      count: wallet.transactions.length,
      borderClass: 'border-lime-500/80 border-l-4 border-l-lime-400',
      countClass: 'text-lime-300',
      onClick: () => {
        setFinanceSubTab('bank');
        setBottomSection('finance');
      },
    },
    {
      testId: 'admin-card-receipts',
      label:
        missingReceipts.length > 0
          ? `Qaimə & Çeklər (⚠${missingReceipts.length})`
          : 'Göndərilmiş & Xətalı Qaimələr',
      count: receipts.length,
      borderClass: 'border-rose-500/80 border-l-4 border-l-rose-400',
      countClass: missingReceipts.length > 0 ? 'text-rose-400' : 'text-rose-300',
      onClick: () => {
        setFinanceSubTab('receipts');
        setBottomSection('finance');
      },
    },
    {
      testId: 'admin-card-reviews',
      label: 'Rəylər və Dəstək',
      count: reviews.length,
      borderClass: 'border-fuchsia-500/80 border-l-4 border-l-fuchsia-400',
      countClass: 'text-fuchsia-300',
      onClick: () => {
        setJobsSubTab('reviews');
        setBottomSection('jobs');
      },
    },
    {
      testId: 'admin-card-sanctions',
      label: 'Bloklanmış / Ban Hesablar',
      count: activeSanctions.length,
      borderClass: 'border-red-600/80 border-l-4 border-l-red-500',
      countClass: 'text-red-400',
      onClick: () => {
        setSystemSubTab('sanctions');
        setBottomSection('system');
      },
    },
  ];

  const overviewCardMap = new Map<
    string,
    {
      testId: string;
      label: string;
      count: string | number;
      borderClass: string;
      countClass: string;
      borderHex: string;
      onClick: () => void;
    }
  >();
  const cardBorderHexes = [
    '#6366F1',
    '#3B82F6',
    '#14B8A6',
    '#10B981',
    '#22C55E',
    '#38BDF8',
    '#06B6D4',
    '#0EA5E9',
    '#F59E0B',
    '#EAB308',
    '#8B5CF6',
    '#A855F7',
    '#2DD4BF',
    '#10B981',
    '#84CC16',
    '#EF4444',
    '#D946EF',
    '#DC2626',
  ];
  overviewCards.forEach((c, idx) => {
    overviewCardMap.set(c.testId, {
      ...c,
      borderHex: cardBorderHexes[idx % cardBorderHexes.length],
    });
  });
  if (isSuperAdmin) {
    overviewCardMap.set('admin-tab-super', {
      testId: 'admin-tab-super',
      label: 'İdarə Heyəti · Admin 1–10+',
      count: config.subAdmins.length + 1,
      borderClass: 'border-amber-500/80 border-l-4 border-l-amber-400',
      countClass: 'text-amber-400',
      borderHex: '#F59E0B',
      onClick: () => {
        setSystemSubTab('super');
        selectBottomSection('system');
      },
    });
  }

  const triggerMenuTileAction = (rawId: string) => {
    if (rawId === 'operators') {
      if (isSuperAdmin || can('canViewOperators')) setSuperAdminView('operators');
      return;
    }
    if (rawId === 'alerts') {
      setBottomSection('menu');
      setShowAlertsDrawer(true);
      return;
    }
    if (rawId === 'roles_auth') {
      selectBottomSection('roles');
      return;
    }
    if (rawId === 'user_view') {
      (onSwitchToUserView ?? onClose)?.();
      return;
    }
    if (rawId === 'signout') {
      onSignOut?.();
      return;
    }
    if (
      rawId === 'security' ||
      rawId === 'duties' ||
      rawId === 'disputes' ||
      rawId === 'reports' ||
      rawId === 'shortcuts'
    ) {
      setMenuInitialCategory(rawId);
      setMenuOpenSignal((v) => v + 1);
      selectBottomSection('menu');
    }
  };

  const resolveItemAction = (itemId: string) => {
    if (itemId.startsWith('pin_menu:')) {
      triggerMenuTileAction(itemId.slice('pin_menu:'.length));
      return;
    }
    if (itemId.startsWith('pin_ov:')) {
      overviewCardMap.get(itemId.slice('pin_ov:'.length))?.onClick();
      return;
    }
    const ov = overviewCardMap.get(itemId);
    if (ov) {
      ov.onClick();
      return;
    }
    triggerMenuTileAction(itemId);
  };

  const crossPinnedOverviewItems = activeLayout.pinnedToMenu
    .map((ovId) => overviewCardMap.get(ovId))
    .filter((c): c is NonNullable<typeof c> => Boolean(c))
    .map((c) => ({
      id: c.testId,
      label: c.label,
      count: c.count,
      borderHex: c.borderHex,
      onClick: c.onClick,
    }));

  const openFolder: AdminLayoutFolder | null = openFolderId
    ? activeLayout.folders.find((f) => f.id === openFolderId) ?? null
    : null;
  const openFolderChildren: ResolvedFolderChild[] = openFolder
    ? openFolder.itemIds.map((cid) => {
        const rawOvId = cid.startsWith('pin_ov:') ? cid.slice('pin_ov:'.length) : cid;
        const ovMatch = overviewCardMap.get(rawOvId);
        return {
          itemId: cid,
          label: getLayoutItemLabel(cid, activeLayout.folders),
          badge: ovMatch?.count,
          borderHex: ovMatch?.borderHex,
          onTrigger: () => resolveItemAction(cid),
        };
      })
    : [];

  type NavTabEntry = {
    id: BottomSectionId | 'layout';
    testId: string;
    label: string;
    icon: typeof Activity;
  };

  const coreTabMap: Record<string, NavTabEntry> = {
    overview: { id: 'overview', testId: 'admin-tab-overview', label: 'Əsas', icon: Activity },
    users: { id: 'users', testId: 'admin-tab-users', label: 'Üzvlər', icon: Users },
    finance: { id: 'finance', testId: 'admin-tab-finance', label: 'Maliyyə', icon: Landmark },
    menu: { id: 'menu', testId: 'admin-tab-menu', label: 'Menyu', icon: LayoutGrid },
    jobs: { id: 'jobs', testId: 'admin-tab-jobs', label: 'Elanlar', icon: BriefcaseBusiness },
    map: { id: 'map', testId: 'admin-tab-map', label: 'Xəritə', icon: MapPin },
    exchange: { id: 'exchange', testId: 'admin-tab-exchange', label: 'Mübadilə', icon: ArrowLeftRight },
    archive: { id: 'archive', testId: 'admin-nav-archive', label: 'Arxiv', icon: Archive },
    roles: { id: 'roles', testId: 'admin-tab-roles', label: 'Yetkiləndir', icon: ShieldCheck },
    themes: { id: 'themes', testId: 'admin-tab-themes', label: 'Temalar', icon: Palette },
    system: { id: 'system', testId: 'admin-tab-system', label: 'Sistem', icon: Settings },
    profile: { id: 'profile', testId: 'admin-tab-profile', label: 'Profil', icon: UserRound },
  };

  const orderedCoreTabs = activeLayout.bottomNavOrder
    .filter((id) => isLayoutEditMode || !activeLayout.hiddenItemIds.includes(id))
    .map((id) => coreTabMap[id])
    .filter(Boolean);

  const bottomTabs: NavTabEntry[] = [
    ...orderedCoreTabs,
    { id: 'layout', testId: 'admin-tab-layout', label: 'Dizayn', icon: SlidersHorizontal },
  ];

  const selectBottomSection = (sec: BottomSectionId) => {
    if (!superAdminView && !activeStaffPanelRole && sec !== bottomSection) {
      setSectionHistory((prev) => [...prev.slice(-9), bottomSection]);
    }
    setActiveStaffPanelRole(null);
    setSuperAdminView(null);
    setStatDetailView(null);
    setSelectedMetric(null);
    setBottomSection(sec);
    if (activeSubAdmin) {
      const lbl = bottomTabs.find((t) => t.id === sec)?.label || sec;
      trackSubAdminSectionVisit(activeSubAdmin.id, lbl);
    }
  };

  const openStaffRolePanel = (roleId: StaffRoleId) => {
    setSuperAdminView(null);
    setSelectedMetric(null);
    setStatDetailView(null);
    setActiveStaffPanelRole(roleId);
  };

  const staffAccountsList = loadStaffAccounts();
  const marketPromotionsList = loadMarketPromotions();

  const resolveStaffAccountForRole = (roleId: StaffRoleId): StaffMemberAccount => {
    const existing = staffAccountsList.find((s) => s.roleId === roleId && s.status === 'active');
    if (existing) return existing;
    const anyMatch = staffAccountsList.find((s) => s.roleId === roleId);
    if (anyMatch) return anyMatch;
    const tpl = STAFF_ROLE_TEMPLATES[roleId];
    return {
      id: `preview_${roleId}`,
      fullName: tpl.defaultFullName,
      roleId,
      login: tpl.defaultLogin,
      password: tpl.defaultPasswordHash,
      status: 'active',
      permissions: getDefaultPermissionsForRole(roleId),
      moduleOrder: getDefaultModuleOrderForRole(roleId),
      hiddenModules: [],
      shiftLabel: tpl.defaultShift,
      handledCount: 0,
      createdAtIso: new Date().toISOString(),
    };
  };

  const handleAdminBack = () => {
    if (activeStaffPanelRole) {
      setActiveStaffPanelRole(null);
      return;
    }
    if (superAdminView) {
      setSuperAdminView(null);
      return;
    }
    if (selectedMetric) {
      setSelectedMetric(null);
      return;
    }
    if (statDetailView) {
      setStatDetailView(null);
      return;
    }
    if (sectionHistory.length > 0) {
      const prevSec = sectionHistory[sectionHistory.length - 1];
      setSectionHistory((prev) => prev.slice(0, -1));
      setBottomSection(prevSec);
      return;
    }
    if (bottomSection !== 'overview') {
      setBottomSection('overview');
    }
  };

  const canGoBack =
    superAdminView !== null ||
    selectedMetric !== null ||
    statDetailView !== null ||
    bottomSection !== 'overview';
  const onlineOperatorsCount = loadSupportOperators().filter((o) => o.status === 'online').length;
  const maintenanceActive = Boolean(config.systemSettings.maintenanceBanner?.trim());

  const SECTION_HEADER_META: Record<string, { title: string; subtitle: string; accent: string }> = {
    overview: {
      title: 'Əsas İcmal · Canlı Nəzarət',
      subtitle: 'Sürət, canlı performans və sistem idarəetməsi',
      accent: 'border-amber-600/60 bg-amber-950/20 text-amber-300',
    },
    users: {
      title: 'İstifadəçilər, Ustalar & Kuryerlər',
      subtitle: 'Şəhər filtri, 360° baxış və hesab nəzarəti',
      accent: 'border-sky-600/60 bg-sky-950/20 text-sky-300',
    },
    finance: {
      title: 'Maliyyə, Bank & Qaimələr',
      subtitle: 'Köçürmələr, Escrow və qaimə/çek paneli',
      accent: 'border-emerald-600/60 bg-emerald-950/20 text-emerald-300',
    },
    jobs: {
      title: 'Elanlar, Sifarişlər & Rəylər',
      subtitle: 'Axtarış, önizləmə və rəy moderasiyası',
      accent: 'border-indigo-600/60 bg-indigo-950/20 text-indigo-300',
    },
    tasks: {
      title: 'Tapşırıqlar (Tasks) Mərkəzi',
      subtitle: 'Əməliyyat tapşırıqları, prioritet və icra',
      accent: 'border-cyan-600/60 bg-cyan-950/20 text-cyan-300',
    },
    roles: {
      title: 'Yetkiləndir & Vəzifələndir Mərkəzi',
      subtitle: '9 şöbə rolu, fərdi login, parol və görmə-icra icazələri',
      accent: 'border-amber-500 bg-amber-950/30 text-amber-300',
    },
    archive: {
      title: 'Vahid Sistem Arxivi',
      subtitle: 'Elan, qaimə, arbitraj, HR, SOC və manual arxiv',
      accent: 'border-amber-500/70 bg-amber-950/25 text-amber-300',
    },
    themes: {
      title: 'Tema & Dizayn Mərkəzi (6 Stil · 3D Premium)',
      subtitle: 'Rəng, 3D relyef, arxa plan, kart strukturu və ikon üslubu idarəetməsi',
      accent: 'border-amber-500 bg-amber-950/30 text-amber-300',
    },
    menu: {
      title: 'İdarəetmə Menyusu & Alətlər',
      subtitle: 'Baxım, vəzifələr, mübahisələr və PDF hesabatlar',
      accent: 'border-teal-600/60 bg-teal-950/20 text-teal-300',
    },
    system: {
      title: 'Sistem İdarəetməsi & Nəzarət',
      subtitle: 'Sanksiyalar, limitsiz idarəetmə, məktub və audit',
      accent: 'border-slate-600/70 bg-slate-900/80 text-slate-200',
    },
    profile: {
      title: 'Admin Profili & Səlahiyyətlər',
      subtitle: 'Kimlik, statistika və aktiv səlahiyyətlər',
      accent: 'border-purple-600/60 bg-purple-950/20 text-purple-300',
    },
    create_admin: {
      title: 'Super Admin · Yeni Admin Yarat',
      subtitle: 'Giriş, parol, görmə və icra səlahiyyətləri',
      accent: 'border-amber-500 bg-amber-950/35 text-amber-300',
    },
    manage_admins: {
      title: 'Super Admin · Bütün Adminlərim',
      subtitle: 'Canlı fəaliyyət, blok/ban və səlahiyyətlər',
      accent: 'border-amber-500 bg-amber-950/35 text-amber-300',
    },
    operators: {
      title: 'Super Admin · Operatorlar Mərkəzi',
      subtitle: 'Aktivlik statusu, cavab sayı və yazışmalar',
      accent: 'border-cyan-600/70 bg-cyan-950/25 text-cyan-300',
    },
    layout: {
      title: 'Düzülüş & Dizayn Redaktoru',
      subtitle: 'Basıb saxla, sürüşdür, qovluq aç və təsdiqlə',
      accent: 'border-amber-500 bg-amber-950/35 text-amber-300',
    },
  };

  const activeHeaderKey = isLayoutEditMode
    ? 'layout'
    : activeStaffPanelRole
      ? `staff_${activeStaffPanelRole}`
      : superAdminView || bottomSection;
  const activeHeaderMeta =
    activeStaffPanelRole
      ? {
          title: STAFF_ROLE_TEMPLATES[activeStaffPanelRole].title,
          subtitle: `${STAFF_ROLE_TEMPLATES[activeStaffPanelRole].deptName} — Canlı Vəzifə Paneli`,
          accent: 'border-sky-500/70 bg-sky-950/25 text-sky-300',
        }
      : SECTION_HEADER_META[activeHeaderKey] || SECTION_HEADER_META.overview;

  useEffect(() => {
    if (typeof window === 'undefined') return;
    window.dispatchEvent(
      new CustomEvent('worklife:admin-tab-changed', { detail: activeHeaderKey })
    );
  }, [activeHeaderKey]);

  const alertCount = missingReceipts.length + activeSanctions.length + unresolvedSystemErrors.length;

  const lookupSearchBlock = (
    <div className="space-y-2">
      <div className="flex gap-1.5">
        <div className="relative flex-1 min-w-0">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            data-testid="admin-global-lookup-input"
            value={globalLookupQuery}
            onChange={(e) => setGlobalLookupQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleGlobalLookup()}
            placeholder="İstifadəçi Adı, 8-rəqəmli ID, Obyekt"
            className="w-full h-8 pl-8 pr-2.5 rounded-xl border border-amber-500/40 bg-[#081121] text-slate-100 text-[11.5px] outline-none focus:border-amber-400"
          />
        </div>
        <button
          type="button"
          data-testid="admin-global-lookup-btn"
          onClick={handleGlobalLookup}
          className="wl-btn-gold-360 !min-w-0 !min-h-8 h-8 px-3 rounded-xl text-[11px] font-black shrink-0 cursor-pointer"
        >
          360° Axtar
        </button>
      </div>
      {qClean && matchedUsers.length > 0 && (
        <div
          data-testid="admin-search-instant-cards"
          className="p-2 rounded-xl wl-cockpit-card border-amber-500/60 space-y-1.5 max-h-48 overflow-y-auto"
        >
          <p className="text-[10px] font-extrabold uppercase text-amber-400">
            Tapılan İstifadəçi Kartları — Özəl Görüş Üçün Toxunun ({matchedUsers.length})
          </p>
          {matchedUsers.map((u) => (
            <div
              key={u.uid}
              data-testid={`search-result-card-${u.userIdCode || u.uid}`}
              onClick={() => setInspectorTarget({ kind: 'user', user: u })}
              className="p-2 rounded-lg wl-cockpit-subcard hover:border-amber-400 flex items-center justify-between gap-2 cursor-pointer"
            >
              <div className="flex items-center gap-2 min-w-0">
                <AvatarBadge name={u.displayName} avatarUrl={u.avatarUrl} sizeClassName="w-8 h-8 rounded-full" />
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-white truncate">
                    {u.displayName} · ID: {u.userIdCode}
                  </p>
                  <p className="text-[10px] text-slate-400 truncate">
                    {formatPortalLabelAz(u.activePortal)} · {u.phone || 'Əlaqə yoxdur'} ·{' '}
                    {u.cityAddress || 'Bakı, Azərbaycan'}
                  </p>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded bg-amber-500 text-slate-950 text-[10px] font-extrabold shrink-0">
                360° Aç
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  const alertsDrawerBlock = showAlertsDrawer ? (
    <div
      data-testid="admin-alerts-drawer"
      className="p-2.5 rounded-2xl wl-cockpit-card border-2 border-[#FACC15] space-y-1.5 max-h-56 overflow-y-auto"
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-[10.5px] font-extrabold text-amber-300">
          Sistem Bildirişləri və Xəbərdarlıqlar ({missingReceipts.length + audits.slice(0, 6).length})
        </p>
        <SectionCloseButton
          testId="admin-alerts-drawer-close-btn"
          variant="dark"
          label="Bildirişlər panelini bağla"
          onClick={() => setShowAlertsDrawer(false)}
        />
      </div>
      {missingReceipts.map((m) => (
        <div
          key={m.id}
          className="p-2 rounded-lg bg-[#2A121B] border border-rose-500/60 space-y-1 text-[11px]"
        >
          <p className="font-bold text-white">{m.title} — {m.reason}</p>
          <div className="flex flex-wrap gap-1">
            <button
              type="button"
              onClick={() => handleFixMissing(m)}
              className="px-2 py-0.5 rounded bg-amber-500 text-slate-950 text-[10px] font-extrabold cursor-pointer"
            >
              Göndər / Bərpa et
            </button>
            <button
              type="button"
              onClick={() => void handleCopy(`${m.title}: ${m.reason}`)}
              className="px-2 py-0.5 rounded bg-[#162033] text-slate-200 text-[10px] font-bold cursor-pointer"
            >
              Kopyala
            </button>
          </div>
        </div>
      ))}
      {audits.slice(0, 6).map((ev) => (
        <div
          key={ev.id}
          className="p-2 rounded-lg wl-cockpit-subcard flex items-center justify-between gap-2 text-[10.5px]"
        >
          <div className="min-w-0">
            <p className="font-bold text-slate-200 truncate">{ev.summary}</p>
            <p className="font-mono text-slate-400 truncate">
              {ev.actorUid} · {new Date(ev.timestampIso).toLocaleTimeString()}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleCopy(ev.summary)}
            className="px-1.5 py-0.5 rounded bg-[#162033] text-slate-300 text-[9.5px] shrink-0 cursor-pointer"
          >
            Kopyala
          </button>
        </div>
      ))}
    </div>
  ) : null;

  const recent24hCardBlock = recent24hVisible ? (() => {
    const pageSize = 4;
    const totalPages = Math.max(1, Math.ceil(filteredRecent24hUsers.length / pageSize));
    const safePage = Math.min(recent24hPage, totalPages);
    const pagedRecent24hUsers = filteredRecent24hUsers.slice(
      (safePage - 1) * pageSize,
      safePage * pageSize
    );
    return (
      <div
        data-testid="admin-recent-24h-card"
        className="wl-cockpit-card p-2.5 sm:p-3 rounded-2xl border border-purple-500/60 space-y-2"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="space-y-1.5 min-w-0">
            <p className="text-[11.5px] font-extrabold text-amber-300 flex items-center gap-1.5 truncate">
              <Users className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span>Son 24 Saatda Qeydiyyatdan Keçənlər ({filteredRecent24hUsers.length})</span>
            </p>
            <div className="flex flex-wrap gap-1">
              {(
                [
                  { id: 'all', testId: 'admin-recent-filter-all', label: 'Hamısı' },
                  { id: 'worker', testId: 'admin-recent-filter-worker', label: 'İşçi' },
                  { id: 'employer', testId: 'admin-recent-filter-employer', label: 'İşəgötürən' },
                ] as const
              ).map((flt) => (
                <button
                  key={flt.id}
                  type="button"
                  data-testid={flt.testId}
                  onClick={() => {
                    setRecent24hFilter(flt.id);
                    setRecent24hPage(1);
                  }}
                  className={`!min-w-0 !min-h-6 px-2 py-0.5 rounded-full text-[9px] font-extrabold border cursor-pointer ${
                    recent24hFilter === flt.id
                      ? 'wl-btn-gold-360'
                      : 'wl-btn-glass-slate text-slate-300'
                  }`}
                >
                  {flt.label}
                </button>
              ))}
            </div>
          </div>
          <button
            type="button"
            data-testid="admin-recent-24h-close-btn"
            onClick={() => setRecent24hVisible(false)}
            className="wl-btn-glass-slate !min-w-0 !min-h-7 px-2.5 py-0.5 rounded-lg text-slate-200 text-[9.5px] font-bold shrink-0 cursor-pointer"
          >
            Bağla
          </button>
        </div>

        <div className="space-y-1.5 max-h-60 overflow-y-auto">
          {pagedRecent24hUsers.length === 0 ? (
            <div className="wl-cockpit-subcard p-2.5 rounded-xl flex items-center justify-between gap-2 text-[10.5px] text-slate-300">
              <span>
                {recent24hFilter === 'all'
                  ? 'Son 24 saat ərzində yeni qeydiyyat olmayıb.'
                  : 'Bu rol üzrə son 24 saat qeydiyyatı yoxdur.'}
              </span>
              <button
                type="button"
                onClick={() => selectBottomSection('users')}
                className="wl-btn-glass-sky !min-w-0 !min-h-6 px-2 py-0.5 rounded-md text-[9.5px] font-bold text-sky-200 shrink-0 cursor-pointer"
              >
                Üzvlərə bax →
              </button>
            </div>
          ) : (
            pagedRecent24hUsers.map((u) => (
              <div
                key={u.uid}
                className="wl-cockpit-subcard px-2.5 py-1.5 rounded-xl flex items-center justify-between gap-2 text-xs"
              >
                <div className="min-w-0">
                  <p className="font-extrabold text-white text-[11px] truncate">
                    {u.displayName} · ID: {u.userIdCode}
                  </p>
                  <p className="text-[9px] text-slate-400 truncate mt-0.5">
                    <span className="px-1.5 py-0.5 rounded bg-[#162033] border border-slate-600/50 text-slate-200 font-bold mr-1">
                      {formatPortalLabelAz(u.activePortal)}
                    </span>
                    {u.phone || 'Əlaqə yoxdur'} ·{' '}
                    {new Date(u.createdAtIso || u.updatedAtIso).toLocaleString()}
                  </p>
                </div>
                <button
                  type="button"
                  data-testid={`admin-recent-inspect-${u.userIdCode || u.uid}`}
                  onClick={() => setInspectorTarget({ kind: 'user', user: u })}
                  className="wl-btn-cyan-open !min-w-0 !min-h-7 px-2.5 py-1 rounded-lg text-white text-[9.5px] font-black shrink-0 cursor-pointer"
                >
                  360° Aç 🚀
                </button>
              </div>
            ))
          )}
        </div>

        {totalPages > 1 && (
          <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-700/50 text-[9.5px]">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setRecent24hPage((p) => Math.max(1, p - 1))}
              className="wl-btn-glass-slate !min-w-0 !min-h-6 px-2 py-0.5 rounded-md text-slate-200 font-bold disabled:opacity-45 cursor-pointer"
            >
              ← Əvvəlki
            </button>
            <span className="font-mono text-slate-300">
              Səhifə {safePage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setRecent24hPage((p) => Math.min(totalPages, p + 1))}
              className="wl-btn-glass-slate !min-w-0 !min-h-6 px-2 py-0.5 rounded-md text-slate-200 font-bold disabled:opacity-45 cursor-pointer"
            >
              Növbəti →
            </button>
          </div>
        )}
      </div>
    );
  })() : null;

  const body = (
    <div
      data-testid="admin-dashboard-modal"
      className="wl-cockpit-frame wl-admin-cockpit flex-1 h-full min-h-0 w-full flex flex-col text-slate-100 rounded-[22px] overflow-hidden"
    >
      {/* MINIMALIST STICKY TOP BAR ACROSS ALL SECTIONS (Title + CANLI + Back + Refresh + Maintenance Badge) */}
      <div className="sticky top-0 z-20 bg-[#0E1729] border-b border-[#293A57] p-2 sm:p-2.5">
        <div className="flex items-center justify-between gap-1.5">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <div className="wl-beacon-tile w-7 h-7 sm:w-8 sm:h-8 rounded-xl flex items-center justify-center shrink-0">
              <span
                className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-emerald-400"
                aria-hidden="true"
              />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 min-w-0">
                <p
                  data-testid="admin-dynamic-header-title"
                  className="text-[10px] sm:text-[11px] font-black uppercase tracking-wide text-white truncate"
                >
                  {activeHeaderMeta.title}
                </p>
                <span className="px-1.5 py-0.5 rounded-full bg-[#0E2A2F] border border-[#10B981] text-emerald-300 text-[8px] font-extrabold shrink-0">
                  CANLI · 1s
                </span>
                {maintenanceActive && (
                  <span
                    data-testid="admin-top-maintenance-badge"
                    className="px-1.5 py-0.5 rounded bg-[#2A220B] border border-[#FACC15] text-yellow-300 text-[7.5px] font-extrabold shrink-0"
                  >
                    Baxım
                  </span>
                )}
              </div>
              <h2 className="font-display text-[9px] font-medium text-slate-300 truncate">
                {activeSubAdmin
                  ? `${activeSubAdmin.displayName} (${activeSubAdmin.login})`
                  : isSuperAdmin
                    ? 'Super Admin · Tam Nəzarət'
                    : 'Admin İdarəetməsi'}{' '}
                — {activeHeaderMeta.subtitle}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {bottomSection === 'overview' && !superAdminView && !activeStaffPanelRole && (
              <button
                type="button"
                data-testid="admin-quantum-cockpit-toggle-btn"
                aria-pressed={quantumOverviewActive}
                onClick={toggleQuantumOverviewTheme}
                title={
                  quantumOverviewActive
                    ? 'Quantum 3D Holo-Kokpit aktivdir — söndürmək üçün toxunun'
                    : 'Quantum 3D Holo-Kokpit gələcək nəsil görünüşünü aktivləşdir'
                }
                className={`!min-w-0 !min-h-7 h-7 px-2.5 py-0.5 rounded-lg inline-flex items-center gap-1 text-[9px] font-black tracking-wide whitespace-nowrap cursor-pointer shrink-0 transition-all duration-300 ${
                  quantumOverviewActive
                    ? 'wl-quantum-top-toggle-active text-cyan-50'
                    : 'wl-quantum-top-toggle-idle text-cyan-200 hover:text-white'
                }`}
              >
                <Sparkles
                  className={`w-3 h-3 shrink-0 ${
                    quantumOverviewActive ? 'text-cyan-200 animate-pulse' : 'text-cyan-400'
                  }`}
                />
                <span>Quantum 3D</span>
                <span
                  className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                    quantumOverviewActive ? 'bg-emerald-300' : 'bg-slate-500'
                  }`}
                  aria-hidden="true"
                />
              </button>
            )}
            {canGoBack && (
              <button
                type="button"
                data-testid="admin-back-btn"
                onClick={handleAdminBack}
                className="wl-btn-glass-slate !min-w-0 !min-h-7 h-7 px-2 py-0.5 rounded-lg text-slate-100 text-[9px] font-extrabold inline-flex items-center gap-1 cursor-pointer shrink-0"
              >
                <ArrowLeft className="w-3 h-3" />
                <span>Geri</span>
              </button>
            )}
            <div className="relative shrink-0">
              <button
                type="button"
                data-testid="admin-manual-sync-btn"
                onClick={handleLiveSyncRefresh}
                className="wl-btn-glass-emerald !min-w-0 !min-h-7 h-7 pl-4 pr-2 py-0.5 rounded-lg text-emerald-100 inline-flex items-center gap-1 text-[9px] font-bold whitespace-nowrap cursor-pointer shrink-0"
              >
                <RefreshCw className="w-3 h-3 text-emerald-300 shrink-0" />
                <span>Yenilə</span>
              </button>
              <AdminCornerHelp k="admin_top_sync_btn" className="top-0.5 left-0.5" />
            </div>
          </div>
        </div>
      </div>

      {isLayoutEditMode && (
        <AdminLayoutEditBanner
          accountUid={accountUid}
          isSuperAdmin={isSuperAdmin}
          draftLayout={draftLayout}
          activeScreen={
            bottomSection === 'menu' ? 'menu' : bottomSection === 'overview' ? 'overview' : 'other'
          }
          canUndo={layoutUndoStack.length > 0}
          isDragging={Boolean(longPressDrag.dragging)}
          hoverTarget={longPressDrag.hoverTarget}
          selectedItem={selectedEditItem}
          onSelectSurfaceScreen={(scr) => {
            setSelectedEditItem(null);
            setBottomSection(scr);
          }}
          onToggleLock={() => {
            setDraftLayout((prev) => ({ ...prev, locked: !prev.locked }));
          }}
          onUndo={() => {
            if (layoutUndoStack.length === 0) return;
            const prevSnapshot = layoutUndoStack[layoutUndoStack.length - 1];
            setLayoutUndoStack((stk) => stk.slice(0, -1));
            setDraftLayout(prevSnapshot);
            setSelectedEditItem(null);
            onShowToast('Əvvəlki düzülüş addımı bərpa edildi');
          }}
          onResetDefault={() => {
            mutateDraftLayout(() => getDefaultAdminLayout());
            setSelectedEditItem(null);
            onShowToast('Standart düzülüş bərpa edildi (Təsdiqlə vurun)');
          }}
          onCancel={cancelLayoutEdit}
          onConfirm={confirmLayoutEdit}
          onApplyPreset={(preset: AdminLayoutPreset) => {
            mutateDraftLayout(() => preset.layout);
            setSelectedEditItem(null);
            onShowToast(`"${preset.name}" şablonu tətbiq edildi`);
          }}
          onSavePreset={(name) => {
            saveCustomLayoutPreset(accountUid, name, draftLayout);
            onShowToast('Şablon yadda saxlanıldı');
          }}
          onDeletePreset={(presetId) => {
            deleteCustomLayoutPreset(accountUid, presetId);
            onShowToast('Şablon silindi');
          }}
          onRestoreHidden={(itemId) => {
            mutateDraftLayout((prev) => toggleHiddenItem(prev, itemId));
            onShowToast('Element geri qaytarıldı');
          }}
          onPublishGlobal={() => {
            const saved = publishGlobalAdminLayout(draftLayout, accountUid);
            setSavedLayout(saved);
            setDraftLayout(saved);
            onShowToast('Bu düzülüş bütün adminlər üçün standart olaraq yayımlandı');
          }}
          onStepSelected={(dir) => {
            if (!selectedEditItem) return;
            mutateDraftLayout((prev) =>
              stepItemInSurface(prev, selectedEditItem.surface, selectedEditItem.itemId, dir)
            );
          }}
          onCycleSelectedSize={() => {
            if (!selectedEditItem) return;
            mutateDraftLayout((prev) => cycleItemSize(prev, selectedEditItem.itemId));
          }}
          onHideSelected={() => {
            if (!selectedEditItem || selectedEditItem.itemId === 'overview') return;
            mutateDraftLayout((prev) => toggleHiddenItem(prev, selectedEditItem.itemId));
            setSelectedEditItem(null);
          }}
          onCrossMoveSelected={() => {
            if (!selectedEditItem) return;
            const targetSurface =
              selectedEditItem.surface === 'menu_grid' ? 'overview_cards' : 'menu_grid';
            mutateDraftLayout((prev) =>
              moveItemCrossPanel(prev, selectedEditItem.itemId, targetSurface)
            );
            setSelectedEditItem(null);
            onShowToast(
              targetSurface === 'overview_cards'
                ? 'Element Əsas səhifəyə köçürüldü'
                : 'Element Menyu bölməsinə köçürüldü'
            );
          }}
          onMergeSelectedWith={(targetId) => {
            if (
              !selectedEditItem ||
              (selectedEditItem.surface !== 'menu_grid' &&
                selectedEditItem.surface !== 'overview_cards')
            ) {
              return;
            }
            mutateDraftLayout((prev) =>
              mergeIntoFolder(
                prev,
                selectedEditItem.surface as 'menu_grid' | 'overview_cards',
                selectedEditItem.itemId,
                targetId
              )
            );
            setSelectedEditItem(null);
            onShowToast('Qovluq yaradıldı və ikonlar qruplaşdırıldı');
          }}
          onClearSelection={() => setSelectedEditItem(null)}
        />
      )}

      {/* MAIN WORKSPACE: CATEGORIZED LEFT VERTICAL SIDEBAR + RIGHT SCROLLABLE CONTENT */}
      <div className="flex-1 min-h-0 flex flex-row overflow-hidden">
        <aside
          data-testid="admin-left-sidebar"
          className={`shrink-0 bg-[#0B1220] border-r-2 border-[#293A57] flex flex-col min-h-0 select-none transition-[width] duration-200 ${
            sidebarExpanded ? 'w-[144px] lg:w-[290px]' : 'w-[70px] sm:w-[132px] lg:w-[110px]'
          }`}
        >
          <div
            data-testid="admin-bottom-nav-shell"
            className="flex flex-col flex-1 min-h-0 w-full"
          >
            <div className="flex items-center justify-between gap-1 px-1 lg:px-2 py-1 lg:py-2 border-b border-[#293A57]/80 shrink-0">
              <button
                type="button"
                data-testid="admin-sidebar-toggle"
                aria-label={sidebarExpanded ? 'Sol menyunu yığ' : 'Sol menyunu genişləndir'}
                title={sidebarExpanded ? 'Menyunu yığ' : 'Menyunu genişləndir'}
                onClick={() => setSidebarExpanded((v) => !v)}
                className="!min-w-0 !min-h-7 lg:!min-h-10 flex-1 h-7 lg:h-10 lg:px-3 rounded-lg lg:rounded-xl bg-[#111B2E] border border-[#293A57] hover:border-amber-400 text-amber-300 flex items-center justify-center gap-1 lg:gap-2 cursor-pointer transition-colors"
              >
                {sidebarExpanded ? (
                  <PanelLeftClose className="w-3.5 h-3.5 lg:w-5 lg:h-5 shrink-0" />
                ) : (
                  <PanelLeftOpen className="w-3.5 h-3.5 lg:w-5 lg:h-5 shrink-0" />
                )}
                {sidebarExpanded && (
                  <span className="text-[8.5px] lg:text-xs font-black uppercase truncate">Menyu</span>
                )}
              </button>
              <button
                type="button"
                data-testid="admin-nav-slide-left"
                aria-label="Sol paneli yuxarı sürüşdür"
                onClick={() =>
                  bottomNavScrollRef.current?.scrollBy({ top: -140, behavior: 'smooth' })
                }
                className="!min-w-0 !min-h-7 lg:!min-h-9 w-6 lg:w-9 h-7 lg:h-9 rounded-lg lg:rounded-xl bg-[#111B2E] border border-[#293A57] hover:border-sky-400 text-sky-300 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
              >
                <ChevronUp className="w-3.5 h-3.5 lg:w-4 lg:h-4" />
              </button>
            </div>

            <nav
              ref={bottomNavScrollRef}
              data-testid="admin-bottom-nav"
              aria-label="Admin navigation"
              className="flex-1 min-h-0 flex flex-col justify-between gap-2 overflow-y-auto wl-hide-scrollbar px-1 py-1 lg:justify-start lg:gap-3 lg:px-2 lg:py-2"
            >
              {(
                [
                  {
                    id: 'core',
                    testId: 'admin-sidebar-group-core',
                    title: 'Əsas',
                    ids: new Set(['overview', 'users', 'finance']),
                  },
                  {
                    id: 'ops',
                    testId: 'admin-sidebar-group-ops',
                    title: 'Əməliyyat',
                    ids: new Set(['jobs', 'map', 'exchange', 'archive', 'menu']),
                  },
                  {
                    id: 'system',
                    testId: 'admin-sidebar-group-system',
                    title: 'Sistem',
                    ids: new Set(['roles', 'themes', 'system', 'profile', 'layout']),
                  },
                ] as const
              ).map((group) => {
                const items = bottomTabs.filter((tab) =>
                  group.id === 'system'
                    ? group.ids.has(tab.id) ||
                      (!['overview', 'users', 'finance', 'jobs', 'map', 'exchange', 'archive', 'menu'].includes(tab.id))
                    : group.ids.has(tab.id)
                );
                if (items.length === 0) return null;

                return (
                  <div key={group.id} className="contents">
                    <div
                      data-testid={group.testId}
                      className="flex flex-col flex-none shrink-0 justify-start gap-1 pt-2 border-t border-[#1E293B] first:pt-0 first:border-t-0 lg:gap-1.5 lg:pt-2.5"
                    >
                      <p
                        className={`text-[7.5px] lg:text-[11px] font-black uppercase tracking-wider text-slate-400 px-1 lg:px-2 lg:pb-1 truncate shrink-0 ${
                          sidebarExpanded ? 'text-left' : 'text-center sm:text-left lg:text-center'
                        }`}
                      >
                        {group.title}
                      </p>
                      <div className="flex flex-col flex-none justify-start gap-0.5 lg:gap-1.5">
                        {items.map((item) => {
                          const Icon = item.icon;
                          const isLayoutTab = item.id === 'layout';
                          const active = isLayoutTab
                            ? isLayoutEditMode
                            : !isLayoutEditMode && !superAdminView && !activeStaffPanelRole && bottomSection === item.id;
                          const isEditingTargetScreen =
                            isLayoutEditMode && !isLayoutTab && bottomSection === item.id;
                          const isTabSelectedInEdit =
                            isLayoutEditMode && !isLayoutTab && selectedEditItem?.itemId === item.id;

                          return (
                            <div key={item.id} className="relative w-full shrink-0">
                              <button
                                type="button"
                                data-testid={item.testId}
                                data-layout-drop-id={!isLayoutTab ? item.id : undefined}
                                data-layout-drop-surface={!isLayoutTab ? 'bottom_nav' : undefined}
                                onPointerDown={(e) => {
                                  if (!isLayoutTab) {
                                    longPressDrag.handleTilePointerDown(
                                      e,
                                      item.id,
                                      'bottom_nav',
                                      item.label
                                    );
                                  }
                                }}
                                onClick={() => {
                                  if (longPressDrag.shouldSuppressClick()) return;
                                  if (item.id === 'layout') {
                                    if (!isLayoutEditMode) {
                                      enterLayoutEditMode();
                                    } else {
                                      setSelectedEditItem(null);
                                    }
                                    return;
                                  }
                                  if (isLayoutEditMode) {
                                    setSelectedEditItem({
                                      itemId: item.id,
                                      surface: 'bottom_nav',
                                      label: item.label,
                                    });
                                    if (item.id === 'overview' || item.id === 'menu') {
                                      setBottomSection(item.id);
                                    }
                                    return;
                                  }
                                  if (item.id === 'menu' && bottomSection === 'menu') {
                                    setMenuResetSignal((v) => v + 1);
                                  }
                                  selectBottomSection(item.id);
                                }}
                                title={item.label}
                                className={`wl-drop-slot-shift !min-w-0 w-full min-h-[34px] relative flex items-center rounded-lg lg:rounded-xl transition-colors cursor-pointer ${
                                  sidebarExpanded
                                    ? 'flex-row justify-start pl-4 pr-2 py-1 gap-2 lg:min-h-[44px] lg:pl-4 lg:pr-3 lg:py-2 lg:gap-2.5'
                                    : 'flex-col sm:flex-row sm:justify-start sm:pl-3.5 sm:pr-2 sm:gap-2 lg:flex-col lg:justify-center lg:min-h-[54px] lg:px-1.5 lg:py-1.5 lg:gap-1 justify-center px-0.5 py-1 gap-0.5'
                                } ${
                                  active
                                    ? 'wl-nav-active-glow border-l-2 border-amber-400 bg-[#17233B] text-amber-300 font-extrabold'
                                    : isTabSelectedInEdit
                                      ? 'bg-[#1D283F] border border-[#FACC15] text-yellow-200 font-bold'
                                      : isEditingTargetScreen
                                        ? 'bg-[#10233D] border-l-2 border-[#38BDF8] text-sky-200 font-bold'
                                        : 'text-slate-400 hover:text-slate-100 hover:bg-[#111B2E] font-semibold'
                                } ${
                                  isLayoutEditMode &&
                                  !isLayoutTab &&
                                  !activeLayout.locked &&
                                  longPressDrag.dragging?.itemId !== item.id
                                    ? 'wl-layout-jiggle'
                                    : ''
                                }`}
                              >
                                <Icon
                                  className={`w-3.5 h-3.5 shrink-0 ${
                                    sidebarExpanded ? 'lg:w-5 lg:h-5' : 'lg:w-5 lg:h-5'
                                  }`}
                                />
                                <span
                                  className={`truncate ${
                                    sidebarExpanded
                                      ? 'text-left text-[10px] leading-tight lg:text-[14px] lg:font-bold'
                                      : 'text-[7.5px] sm:text-[9.5px] leading-tight lg:text-[10.5px] lg:leading-snug lg:font-bold text-center sm:text-left lg:text-center w-full'
                                  }`}
                                >
                                  {item.label}
                                </span>
                              </button>
                              <AdminCornerHelp
                                k={`tab_${item.id}` as AdminCornerHelpKey}
                                className="top-0.5 left-0.5"
                              />
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Place all 8 Staff Role Panels sequentially right after Əməliyyat (before Sistem) */}
                    {group.id === 'ops' && (
                      <div
                        data-testid="admin-sidebar-group-staff-panels"
                        className="flex flex-col justify-start gap-0.5 min-h-0 lg:!flex-none lg:shrink-0 lg:gap-1 pt-2 border-t border-[#1E293B]"
                      >
                        <p
                          className={`text-[7.5px] lg:text-[11px] font-black uppercase tracking-wider text-sky-400 px-1 lg:px-2 lg:pb-1 truncate shrink-0 ${
                            sidebarExpanded ? 'text-left' : 'text-center sm:text-left lg:text-center'
                          }`}
                        >
                          {sidebarExpanded ? 'Vəzifə Panelləri' : 'Panellər'}
                        </p>
                        <div className="flex flex-col gap-0.5 lg:gap-1">
                          {ORDERED_STAFF_PANEL_ITEMS.map((sp) => {
                            const tpl = STAFF_ROLE_TEMPLATES[sp.roleId];
                            const isPanelActive = activeStaffPanelRole === sp.roleId;
                            return (
                              <div key={sp.roleId} className="relative w-full shrink-0">
                                <button
                                  type="button"
                                  data-testid={`admin-sidebar-staff-panel-${sp.roleId}`}
                                  onClick={() => openStaffRolePanel(sp.roleId)}
                                  title={sp.fullLabel}
                                  className={`!min-w-0 w-full min-h-[30px] relative flex items-center rounded-lg lg:rounded-xl transition-colors cursor-pointer ${
                                    sidebarExpanded
                                      ? 'flex-row justify-start pl-4 pr-2 py-1 gap-2 lg:min-h-[38px] lg:pl-4 lg:pr-3 lg:py-2 lg:gap-2'
                                      : 'flex-col sm:flex-row sm:justify-start sm:pl-3.5 sm:pr-2 sm:gap-2 lg:flex-col lg:justify-center lg:min-h-[46px] lg:px-1 lg:py-1 lg:gap-0.5 justify-center px-0.5 py-1 gap-0.5'
                                  } ${
                                    isPanelActive
                                      ? 'wl-nav-active-glow border-l-2 bg-[#17233B] text-white font-extrabold'
                                      : 'text-slate-300 hover:text-white hover:bg-[#111B2E] font-semibold'
                                  }`}
                                  style={isPanelActive ? { borderColor: tpl.accentHex } : undefined}
                                >
                                  <span style={{ color: tpl.accentHex }} className="shrink-0">
                                    <StaffRoleIcon roleId={sp.roleId} className="w-3.5 h-3.5 lg:w-4 lg:h-4" />
                                  </span>
                                  <span
                                    className={`truncate ${
                                      sidebarExpanded
                                        ? 'text-left text-[10px] leading-tight lg:text-[12px] lg:font-bold'
                                        : 'text-[7px] sm:text-[9px] leading-tight lg:text-[9.5px] lg:leading-snug lg:font-bold text-center sm:text-left lg:text-center w-full'
                                    }`}
                                  >
                                    {sidebarExpanded ? sp.fullLabel : sp.shortLabel}
                                  </span>
                                </button>
                                <AdminCornerHelp
                                  k={`panel_${sp.roleId}` as AdminCornerHelpKey}
                                  className="top-0.5 left-0.5"
                                />
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </nav>

            <div className="px-1 lg:px-2 py-1 lg:py-2 border-t border-[#293A57]/80 shrink-0">
              <button
                type="button"
                data-testid="admin-nav-slide-right"
                aria-label="Sol paneli aşağı sürüşdür"
                onClick={() =>
                  bottomNavScrollRef.current?.scrollBy({ top: 140, behavior: 'smooth' })
                }
                className="!min-w-0 !min-h-7 lg:!min-h-9 w-full h-7 lg:h-9 rounded-lg lg:rounded-xl bg-[#111B2E] border border-[#293A57] hover:border-sky-400 text-sky-300 flex items-center justify-center cursor-pointer transition-colors"
              >
                <ChevronDown className="w-3.5 h-3.5 lg:w-4 lg:h-4" />
              </button>
            </div>
          </div>
        </aside>

        {/* RIGHT SCROLLABLE MAIN CONTENT */}
        <div
          data-testid="admin-main-content"
          className="flex-1 min-w-0 p-2 sm:p-2.5 lg:p-5 space-y-2 lg:space-y-3 overflow-y-auto lg:overflow-y-scroll wl-desktop-scroll"
        >

        {/* Universal Section Top-Right X Close Bar for Opened Admin Sections */}
        {!superAdminView && !activeStaffPanelRole && bottomSection !== 'overview' && bottomSection !== 'roles' && (
          <div className="flex items-center justify-between gap-2 pb-1">
            <span className="text-[10.5px] font-black uppercase tracking-wider text-slate-400">
              {bottomSection === 'users'
                ? 'Üzvlər & Tərəfdaşlar'
                : bottomSection === 'finance'
                  ? 'Maliyyə & Qaimələr'
                  : bottomSection === 'jobs'
                    ? 'Elanlar, Sifarişlər & Rəylər'
                    : bottomSection === 'map'
                      ? 'Canlı Cihaz & Əməliyyat Xəritəsi'
                      : bottomSection === 'exchange'
                        ? 'Vəzifələrarası Yazışma & İş Yönləndirmə'
                        : bottomSection === 'menu'
                      ? 'Admin Menyu Alətləri'
                      : bottomSection === 'themes'
                        ? 'Tema & Görünüş Mərkəzi'
                        : bottomSection === 'system'
                          ? 'Sistem & Audit İdarəetməsi'
                          : 'Admin Profil'}
            </span>
            <SectionCloseButton
              testId={`admin-section-close-${bottomSection}`}
              variant="dark"
              label="Bölməni bağla və əsas icmala qayıt"
              onClick={() => setBottomSection('overview')}
            />
          </div>
        )}

        {superAdminView === 'create_admin' && isSuperAdmin && (
          <SuperAdminCreateAdminView
            accountUid={accountUid}
            config={config}
            onConfigUpdated={(next) => {
              setConfig(next);
              refreshAll();
            }}
            onCreatedGoManage={() => setSuperAdminView('manage_admins')}
            onClose={() => setSuperAdminView(null)}
            onShowToast={onShowToast}
          />
        )}

        {superAdminView === 'manage_admins' && isSuperAdmin && (
          <SuperAdminManageAdminsView
            accountUid={accountUid}
            config={config}
            audits={audits}
            sanctions={sanctions}
            onOpenCreateAdmin={() => setSuperAdminView('create_admin')}
            onRefresh={refreshAll}
            onClose={() => setSuperAdminView(null)}
            onShowToast={onShowToast}
          />
        )}

        {superAdminView === 'operators' && (isSuperAdmin || can('canViewOperators')) && (
          <SuperAdminOperatorsView
            accountUid={accountUid}
            onRefresh={refreshAll}
            onClose={() => setSuperAdminView(null)}
            onShowToast={onShowToast}
          />
        )}

        {/* IN-PANE STAFF ROLE PANEL (Director, KYC, Finance, HR, Moderation, Arbitration) */}
        {!superAdminView &&
          activeStaffPanelRole &&
          activeStaffPanelRole !== 'operator_dispatch_tech' &&
          activeStaffPanelRole !== 'marketing_analytics' &&
          activeStaffPanelRole !== 'security_cyber' && (
            <div data-testid="admin-inline-staff-panel" className="space-y-2">
              <div className="flex items-center justify-between gap-2 pb-1">
                <button
                  type="button"
                  data-testid="admin-staff-panel-back-btn"
                  onClick={() => setActiveStaffPanelRole(null)}
                  className="!min-w-0 h-8 px-3 rounded-lg bg-[#111B2E] hover:bg-[#1A2A44] border border-sky-500/50 text-sky-200 text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Admin İcmalına Qayıt
                </button>
                <SectionCloseButton
                  testId="admin-inline-staff-panel-close-btn"
                  variant="dark"
                  label="Vəzifə panelini bağla"
                  onClick={() => setActiveStaffPanelRole(null)}
                />
              </div>
              <StaffRolePortalView
                staffAccount={resolveStaffAccountForRole(activeStaffPanelRole)}
                isPreviewMode
                onExitPreview={() => setActiveStaffPanelRole(null)}
                onClose={() => setActiveStaffPanelRole(null)}
                onShowToast={onShowToast}
              />
            </div>
          )}

        {/* SECTION 1: MATTE OVERVIEW + PER-METRIC INTERACTIVE DRILL-DOWN */}
        {!superAdminView && !activeStaffPanelRole && bottomSection === 'overview' && (
          selectedMetric ? (
            <AdminMetricDetailView
              metric={selectedMetric}
              speedScore={speedScore}
              telemetry={liveTelemetry}
              activeUsersCount={activeUsersList.length}
              newUsers24hCount={newUsers24hList.length}
              registeredUsersCount={users.length}
              onlineUsersCount={onlineUsersCount}
              financialOpsCount={wallet.transactions.length + receipts.length}
              jobsCount={jobs.length}
              activeJobsCount={openJobs.length + assignedJobs.length}
              ordersCount={orders.length}
              unresolvedErrors={unresolvedSystemErrors}
              missingReceipts={missingReceipts}
              audits={audits}
              quantumMode={quantumOverviewActive}
              onSelectMetric={(m) => setSelectedMetric(m)}
              onRefresh={handleLiveSyncRefresh}
              onBack={() => setSelectedMetric(null)}
            />
          ) : (() => {
          const hiddenSet = new Set(activeLayout.hiddenItemIds);
          const overviewFolderById = new Map(
            activeLayout.folders.filter((f) => f.surface === 'overview_cards').map((f) => [f.id, f])
          );
          const speedometerNode = (
            <div className="space-y-2">
              <AdminSpeedometerGauge
              score={speedScore}
              activeUsersCount={activeUsersList.length}
              newUsers24hCount={newUsers24hList.length}
              systemErrorsCount={totalSystemErrorsCount}
              missingReceiptsCount={missingReceipts.length}
              latencyMs={latencyMs}
              financialOpsCount={wallet.transactions.length + receipts.length}
              telemetry={liveTelemetry}
              quantumMode={quantumOverviewActive}
              onSelectMetric={(m) => {
                setStatDetailView(null);
                setSelectedMetric(m);
              }}
              onOpenActiveUsers={() =>
                setStatDetailView((v) => (v === 'active_users' ? null : 'active_users'))
              }
              onOpenNewUsers24h={() => {
                setStatDetailView((v) => (v === 'new_24h' ? null : 'new_24h'));
                setRecent24hVisible(true);
              }}
              onOpenSystemErrors={() =>
                setStatDetailView((v) => (v === 'system_errors' ? null : 'system_errors'))
              }
            />

            {statDetailView && (
              <div
                data-testid="admin-stat-detail-panel"
                className="wl-cockpit-card p-3 rounded-2xl border-amber-500/60 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-slate-800">
                  <p className="text-xs font-black text-amber-300">
                    {statDetailView === 'active_users' &&
                      `Aktiv İstifadəçilər (${activeUsersList.length})`}
                    {statDetailView === 'new_24h' &&
                      `Son 24 Saatda Qeydiyyatdan Keçənlər (${newUsers24hList.length})`}
                    {statDetailView === 'system_errors' &&
                      `Sistem Xətaları və Diaqnostika (${totalSystemErrorsCount})`}
                  </p>
                  <SectionCloseButton
                    testId="admin-stat-detail-close-btn"
                    variant="dark"
                    label="Detal panelini bağla"
                    onClick={() => setStatDetailView(null)}
                  />
                </div>

                {statDetailView === 'active_users' && (
                  <div className="space-y-1.5 max-h-64 overflow-y-auto">
                    {activeUsersList.length === 0 ? (
                      <p className="text-xs text-slate-400">Aktiv istifadəçi tapılmadı.</p>
                    ) : (
                      activeUsersList.map((u) => (
                        <div
                          key={u.uid}
                          className="p-2 rounded-xl wl-cockpit-card flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <AvatarBadge name={u.displayName} avatarUrl={u.avatarUrl} sizeClassName="w-8 h-8 rounded-full" />
                            <div className="min-w-0">
                              <p className="font-extrabold text-white truncate inline-flex items-center gap-1.5">
                                <span>{u.displayName} · ID: {u.userIdCode}</span>
                                {isOnlineUser(u) ? (
                                  <span className="px-1.5 py-0.5 rounded bg-emerald-950 text-emerald-300 text-[9px] font-extrabold shrink-0">
                                    ● Onlayn
                                  </span>
                                ) : (
                                  <span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 text-[9px] font-bold shrink-0">
                                    Oflayn
                                  </span>
                                )}
                              </p>
                              <p className="text-[10.5px] text-slate-400 truncate">
                                {formatPortalLabelAz(u.activePortal)} · {u.phone || 'Əlaqə yoxdur'} ·{' '}
                                {u.cityAddress || 'Bakı, Azərbaycan'}
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => setInspectorTarget({ kind: 'user', user: u })}
                            className="!min-w-0 px-2.5 py-1 rounded-lg bg-amber-500 text-slate-950 text-[10px] font-extrabold shrink-0 cursor-pointer"
                          >
                            360° Aç
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                )}

                {statDetailView === 'new_24h' && (
                  <div className="space-y-1.5 max-h-64 overflow-y-auto">
                    {newUsers24hList.length === 0 ? (
                      <p className="text-xs text-slate-400">
                        Son 24 saat ərzində yeni qeydiyyat olmayıb.
                      </p>
                    ) : (
                      newUsers24hList.map((u) => (
                        <div
                          key={u.uid}
                          className="p-2 rounded-xl wl-cockpit-card flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <AvatarBadge name={u.displayName} avatarUrl={u.avatarUrl} sizeClassName="w-8 h-8 rounded-full" />
                            <div className="min-w-0">
                              <p className="font-extrabold text-white truncate">
                                {u.displayName} · ID: {u.userIdCode}
                              </p>
                              <p className="text-[10.5px] text-slate-400 truncate">
                                {formatPortalLabelAz(u.activePortal)} · {u.phone || 'Əlaqə yoxdur'} ·{' '}
                                {new Date(u.createdAtIso || u.updatedAtIso).toLocaleString()}
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => setInspectorTarget({ kind: 'user', user: u })}
                            className="!min-w-0 px-2.5 py-1 rounded-lg bg-sky-500 text-slate-950 text-[10px] font-extrabold shrink-0 cursor-pointer"
                          >
                            360° Aç
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                )}

                {statDetailView === 'system_errors' && (
                  <div className="space-y-2 max-h-80 overflow-y-auto">
                    {totalSystemErrorsCount === 0 ? (
                      <p className="text-xs text-emerald-400 font-bold">
                        Hazırda sistemdə aktiv xəta aşkarlanmadı ✓
                      </p>
                    ) : (
                      <>
                        <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
                          <span className="text-[10.5px] font-black text-rose-300">
                            Cəmi {totalSystemErrorsCount} aktiv xəta / qaimə
                          </span>
                          <div className="relative">
                            <AdminCornerHelp k="error_autofix" className="top-0.5 left-0.5" />
                            <button
                              type="button"
                              data-testid="admin-errors-autofix-btn"
                              onClick={handleAutoFixAllErrors}
                              className="!min-w-0 h-7 pl-4 pr-2.5 rounded-lg bg-emerald-600/35 border border-emerald-400/80 text-emerald-100 text-[10px] font-black inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Zap className="w-3 h-3" /> Avtomatik Düzəlt
                            </button>
                          </div>
                        </div>
                        {!chain.valid && (
                          <div className="p-2.5 rounded-xl bg-rose-950/40 border border-rose-700 text-xs space-y-1.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <p className="font-extrabold text-rose-200">
                                Audit Zənciri Tamlığı Xəbərdarlığı
                              </p>
                              <button
                                type="button"
                                data-testid="open-error-diag-audit"
                                onClick={() =>
                                  setActiveDiagnostic(
                                    buildAuditChainDiagnostic({
                                      onFindInAudit: handleFindInAudit,
                                      onAutoFixAll: handleAutoFixAllErrors,
                                      actions: [
                                        {
                                          label: 'Tam Audit Jurnalını Aç',
                                          tone: 'amber',
                                          onClick: () => {
                                            setSystemSubTab('audit');
                                            selectBottomSection('system');
                                          },
                                        },
                                      ],
                                    })
                                  )
                                }
                                className="!min-w-0 px-2 py-0.5 rounded bg-rose-800/70 border border-rose-400/60 text-rose-100 text-[10px] font-black cursor-pointer"
                              >
                                Diaqnostika &amp; Həll
                              </button>
                            </div>
                            <p className="text-[10.5px] text-rose-300">
                              Audit qeydlərinin kriptoqrafik zəncirində uyğunsuzluq müşahidə edildi · Kod:{' '}
                              <code className="font-mono text-amber-300">AUDIT_CHAIN</code>
                            </p>
                          </div>
                        )}
                        {missingReceipts.map((m) => (
                          <div
                            key={m.id}
                            className="p-2.5 rounded-xl bg-rose-950/30 border border-rose-800/60 space-y-1.5 text-xs"
                          >
                            <p className="font-extrabold text-white">{m.title}</p>
                            <p className="text-[10.5px] text-rose-200">
                              {m.reason} · Kod: <code className="font-mono text-amber-300">{m.entityId}</code>
                            </p>
                            <div className="flex flex-wrap gap-1.5">
                              <button
                                type="button"
                                data-testid={`open-error-diag-receipt-${m.id}`}
                                onClick={() =>
                                  setActiveDiagnostic(
                                    buildMissingReceiptDiagnostic(m, {
                                      onFindInAudit: handleFindInAudit,
                                      onAutoFixAll: handleAutoFixAllErrors,
                                      onFixSingle: () => handleFixMissing(m),
                                      actions: [
                                        {
                                          label: 'Qaiməni Bərpa Et',
                                          tone: 'amber',
                                          onClick: () => handleFixMissing(m),
                                        },
                                      ],
                                    })
                                  )
                                }
                                className="!min-w-0 px-2.5 py-1 rounded bg-sky-600/30 border border-sky-400/60 text-sky-200 text-[10px] font-extrabold cursor-pointer"
                              >
                                Diaqnostika &amp; Həll
                              </button>
                              <button
                                type="button"
                                onClick={() => handleFixMissing(m)}
                                className="!min-w-0 px-2.5 py-1 rounded bg-amber-500 text-slate-950 text-[10px] font-extrabold cursor-pointer"
                              >
                                Qaiməni Bərpa Et
                              </button>
                              <button
                                type="button"
                                onClick={() => handleFindInAudit(m.entityId)}
                                className="!min-w-0 px-2 py-1 rounded bg-slate-800 border border-sky-500/40 text-sky-200 text-[10px] font-bold cursor-pointer"
                              >
                                Auditdə Tap
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleCopy(m.entityId)}
                                className="!min-w-0 px-2 py-1 rounded bg-slate-800 text-slate-200 text-[10px] font-bold cursor-pointer"
                              >
                                Kodu Kopyala
                              </button>
                            </div>
                          </div>
                        ))}
                        {unresolvedSystemErrors.map((err) => (
                          <div
                            key={err.id}
                            data-testid={`admin-system-error-${err.id}`}
                            className="p-2.5 rounded-xl bg-rose-950/30 border border-rose-800/60 space-y-1 text-xs"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <p className="font-extrabold text-white truncate">{err.title}</p>
                              <span className="px-1.5 py-0.5 rounded bg-rose-900 text-rose-200 text-[9px] font-bold shrink-0">
                                {err.severity === 'critical' ? 'Kritik' : 'Xəbərdarlıq'}
                              </span>
                            </div>
                            <p className="text-[10.5px] text-slate-300">
                              {err.details} · Kod: <code className="font-mono text-amber-300">{err.id}</code>
                            </p>
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-[9.5px] font-mono text-slate-400">
                                {err.source} · {new Date(err.createdAtIso).toLocaleString()}
                              </span>
                              <div className="flex flex-wrap gap-1">
                                <button
                                  type="button"
                                  data-testid={`open-error-diag-${err.id}`}
                                  onClick={() =>
                                    setActiveDiagnostic(
                                      buildSystemErrorDiagnostic(err, {
                                        errorItems: allDiagnosticErrorItems,
                                        onFindInAudit: handleFindInAudit,
                                        onAutoFixAll: handleAutoFixAllErrors,
                                        actions: [
                                          {
                                            label: 'Həll edildi',
                                            tone: 'emerald',
                                            onClick: () => {
                                              setSystemErrors(
                                                resolveSystemError({ errorId: err.id, actorUid })
                                              );
                                              onShowToast('Sistem xətası həll edildi');
                                            },
                                          },
                                        ],
                                      })
                                    )
                                  }
                                  className="!min-w-0 px-2 py-1 rounded bg-sky-600/30 border border-sky-400/60 text-sky-200 text-[10px] font-bold cursor-pointer"
                                >
                                  Diaqnostika &amp; Həll
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleFindInAudit(err.id)}
                                  className="!min-w-0 px-2 py-1 rounded bg-slate-800 border border-sky-500/40 text-sky-200 text-[10px] font-bold cursor-pointer"
                                >
                                  Auditdə Tap
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSystemErrors(
                                      resolveSystemError({ errorId: err.id, actorUid })
                                    );
                                    onShowToast('Sistem xətası həll edildi');
                                  }}
                                  className="!min-w-0 px-2 py-1 rounded bg-emerald-600 text-white text-[10px] font-bold cursor-pointer"
                                >
                                  Həll edildi
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleCopy(`${err.title} — ${err.details}`)}
                                  className="!min-w-0 px-2 py-1 rounded bg-slate-800 text-slate-200 text-[10px] font-bold cursor-pointer"
                                >
                                  Kopyala
                                </button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </>
                    )}
                    {systemErrors.some((e) => e.resolved) && (
                      <button
                        type="button"
                        onClick={() => {
                          setSystemErrors(clearResolvedSystemErrors(actorUid));
                          onShowToast('Həll edilmiş xəta tarixçəsi təmizləndi');
                        }}
                        className="!min-w-0 px-2.5 py-1 rounded-lg bg-slate-800 text-slate-300 text-[10px] font-bold cursor-pointer"
                      >
                        Həll edilmiş xətaları təmizlə
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}
            </div>
          );

          const renderOverviewCardItem = (cardId: string) => {
            if (hiddenSet.has(cardId)) return null;
            const size =
              activeLayout.itemSizes[cardId] ||
              (cardId === 'admin-tab-super' ? 'lg' : 'md');
            const sizeClass =
              size === 'lg' ? 'sm:col-span-2 p-3.5' : size === 'sm' ? 'p-2' : 'p-3';
            const isSelected = isLayoutEditMode && selectedEditItem?.itemId === cardId;
            const isMergeTarget =
              longPressDrag.hoverTarget?.surface === 'overview_cards' &&
              longPressDrag.hoverTarget?.targetId === cardId &&
              longPressDrag.hoverTarget.mode === 'folder';
            const isShiftTarget =
              longPressDrag.hoverTarget?.surface === 'overview_cards' &&
              longPressDrag.hoverTarget?.targetId === cardId &&
              longPressDrag.hoverTarget.mode === 'shift';

            const folder = overviewFolderById.get(cardId);
            if (folder) {
              return (
                <button
                  key={folder.id}
                  type="button"
                  data-testid={`admin-folder-tile-${folder.id}`}
                  data-layout-drop-id={folder.id}
                  data-layout-drop-surface="overview_cards"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    longPressDrag.handleTilePointerDown(e, folder.id, 'overview_cards', folder.name);
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (longPressDrag.shouldSuppressClick()) return;
                    if (isLayoutEditMode) {
                      setSelectedEditItem({
                        itemId: folder.id,
                        surface: 'overview_cards',
                        label: folder.name,
                      });
                    }
                    setOpenFolderId(folder.id);
                  }}
                  className={`wl-drop-slot-shift wl-cockpit-subcard w-full ${sizeClass} rounded-xl border-2 flex items-center justify-between gap-2 text-left cursor-pointer relative ${
                    isLayoutEditMode && !activeLayout.locked && longPressDrag.dragging?.itemId !== folder.id
                      ? 'wl-layout-jiggle'
                      : ''
                  } ${isMergeTarget ? 'wl-folder-merge-target' : ''}`}
                  style={{ borderColor: isSelected ? '#FACC15' : folder.colorHex }}
                >
                  <span className="text-xs font-extrabold text-white inline-flex items-center gap-1.5 min-w-0">
                    <FolderOpen className="w-3.5 h-3.5 shrink-0" style={{ color: folder.colorHex }} />
                    <span className="truncate">{folder.name}</span>
                  </span>
                  <span className="px-2 py-0.5 rounded bg-[#081121] border border-[#334155] font-mono text-[10px] font-black text-amber-300 shrink-0">
                    {folder.itemIds.length} element
                  </span>
                </button>
              );
            }

            if (cardId.startsWith('pin_menu:')) {
              const rawId = cardId.slice('pin_menu:'.length);
              const label = getLayoutItemLabel(cardId, activeLayout.folders);
              return (
                <button
                  key={cardId}
                  type="button"
                  data-testid={`admin-overview-pinned-${rawId}`}
                  data-layout-drop-id={cardId}
                  data-layout-drop-surface="overview_cards"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    longPressDrag.handleTilePointerDown(e, cardId, 'overview_cards', label);
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (longPressDrag.shouldSuppressClick()) return;
                    if (isLayoutEditMode) {
                      setSelectedEditItem({
                        itemId: cardId,
                        surface: 'overview_cards',
                        label,
                      });
                      return;
                    }
                    triggerMenuTileAction(rawId);
                  }}
                  className={`wl-drop-slot-shift wl-cockpit-subcard w-full ${sizeClass} rounded-xl hover:bg-slate-800/80 border border-cyan-500/80 border-l-4 border-l-cyan-400 flex items-center justify-between gap-2 text-left cursor-pointer relative ${
                    isLayoutEditMode && !activeLayout.locked && longPressDrag.dragging?.itemId !== cardId
                      ? 'wl-layout-jiggle'
                      : ''
                  } ${isMergeTarget ? 'wl-folder-merge-target' : ''} ${
                    isShiftTarget ? 'border-dashed opacity-75' : ''
                  } ${isSelected ? 'ring-2 ring-yellow-400' : ''}`}
                >
                  <span className="text-xs font-extrabold text-cyan-100 truncate">{label}</span>
                  <span className="font-mono text-[10px] font-black text-cyan-300 shrink-0">
                    {isMergeTarget ? '📁 Qovluq' : 'Menyu Keçidi →'}
                  </span>
                </button>
              );
            }

            const card = overviewCardMap.get(cardId);
            if (!card) return null;

            return (
              <button
                key={card.testId}
                type="button"
                data-testid={card.testId}
                data-layout-drop-id={cardId}
                data-layout-drop-surface="overview_cards"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  longPressDrag.handleTilePointerDown(e, cardId, 'overview_cards', card.label);
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  if (longPressDrag.shouldSuppressClick()) return;
                  if (isLayoutEditMode) {
                    setSelectedEditItem({
                      itemId: cardId,
                      surface: 'overview_cards',
                      label: card.label,
                    });
                    return;
                  }
                  card.onClick();
                }}
                className={`wl-drop-slot-shift wl-cockpit-subcard w-full ${sizeClass} rounded-xl hover:bg-slate-800/80 border ${card.borderClass} flex items-center justify-between gap-2 text-left transition-colors cursor-pointer relative ${
                  isLayoutEditMode && !activeLayout.locked && longPressDrag.dragging?.itemId !== cardId
                    ? 'wl-layout-jiggle'
                    : ''
                } ${isMergeTarget ? 'wl-folder-merge-target' : ''} ${
                  isShiftTarget ? 'border-dashed opacity-75' : ''
                } ${isSelected ? 'ring-2 ring-yellow-400' : ''}`}
              >
                <span className="text-xs font-extrabold text-slate-100">{card.label}</span>
                <span className={`font-mono text-sm font-black shrink-0 ${card.countClass}`}>
                  {isMergeTarget ? '📁 Qovluq aç' : card.count}
                </span>
              </button>
            );
          };

          const overviewBlocksMap: Record<string, ReactNode> = {
            speedometer: speedometerNode,
            topology: (
              <div className="space-y-2">
                <AdminLiveTopologyCard
                  telemetry={liveTelemetry}
                  registeredUsersCount={users.length}
                  onlineUsersCount={onlineUsersCount}
                  unresolvedErrorsCount={totalSystemErrorsCount}
                  missingReceiptsCount={missingReceipts.length}
                  errorItems={allDiagnosticErrorItems}
                  onOpenErrors={() => setStatDetailView('system_errors')}
                  onInspectError={(rep) => setActiveDiagnostic(rep)}
                  onShowDeviceOnMap={handleShowDeviceOnMap}
                  onFindInAudit={handleFindInAudit}
                  onAutoFixAll={totalSystemErrorsCount > 0 ? handleAutoFixAllErrors : undefined}
                  refreshCadenceLabel={topologyFastMode ? '0.2s Canlı' : 'Standart'}
                  onTriggerSync={() => {
                    void pollLiveTelemetryFromServer(DEFAULT_CLOUD_API_BASE);
                    refreshAll();
                    onShowToast('Canlı topologiya yenidən sinxronlaşdırıldı');
                  }}
                />
                <AdminOverviewLiveCommandDeck
                  users={users}
                  onlineUsersCount={onlineUsersCount}
                  onlineWorkersCount={onlineWorkers.length}
                  onlineCouriersCount={onlineCouriers.length}
                  jobs={jobs}
                  orders={orders}
                  marketStores={marketStores}
                  marketPromos={marketPromotionsList}
                  staffAccounts={staffAccountsList}
                  onOpenUsersSection={() => selectBottomSection('users')}
                  onOpenJobsSection={(subTab) => {
                    if (subTab) setJobsSubTab(subTab);
                    selectBottomSection('jobs');
                  }}
                  onOpenStaffPanel={openStaffRolePanel}
                />
              </div>
            ),
            live_metrics: (
              <AdminLiveMetricsGrid
                telemetry={liveTelemetry}
                quantumMode={quantumOverviewActive}
                onSelectMetric={(m) => {
                  if (isLayoutEditMode) return;
                  setStatDetailView(null);
                  setSelectedMetric(m);
                }}
              />
            ),
            event_logs: (
              <AdminLiveEventLogsCard
                telemetry={liveTelemetry}
                audits={audits}
                unresolvedErrorsCount={totalSystemErrorsCount}
                onOpenErrors={() => setStatDetailView('system_errors')}
                onOpenFullAudit={() => {
                  if (isLayoutEditMode) return;
                  setSystemSubTab('audit');
                  selectBottomSection('system');
                }}
              />
            ),
            system_cards: (
              <div className="relative space-y-1.5 pl-4">
                <AdminCornerHelp k="system_sections_grid" className="top-0 left-0" />
                <p className="text-[10px] font-black uppercase tracking-wider text-white">
                  SİSTEM BÖLMƏLƏRİ{' '}
                  <span className="normal-case font-semibold text-slate-400">
                    {isLayoutEditMode
                      ? '(Basıb saxlayıb sürüşdürün · Ortasına qovluq atın)'
                      : '(Detallı baxış üçün toxunun)'}
                  </span>
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2 lg:gap-3">
                  {activeLayout.overviewCardOrder.map((cardId) => renderOverviewCardItem(cardId))}
                </div>
              </div>
            ),
          };

          return (
            <div
              data-testid="admin-overview-root"
              data-quantum-overview={quantumOverviewActive ? 'true' : 'false'}
              className={`space-y-2 transition-all duration-500 ${
                quantumOverviewActive ? 'wl-quantum-overview-stage' : ''
              }`}
            >
              {activeLayout.overviewBlockOrder.map((blockId) => {
                if (hiddenSet.has(blockId)) return null;
                const node = overviewBlocksMap[blockId];
                if (!node) return null;
                if (!isLayoutEditMode) {
                  return <div key={blockId}>{node}</div>;
                }
                const isBlockSelected = selectedEditItem?.itemId === blockId;
                const blockLabel = getLayoutItemLabel(blockId);
                return (
                  <div
                    key={blockId}
                    data-layout-drop-id={blockId}
                    data-layout-drop-surface="overview_blocks"
                    onPointerDown={(e) =>
                      longPressDrag.handleTilePointerDown(e, blockId, 'overview_blocks', blockLabel)
                    }
                    onClick={() => {
                      if (longPressDrag.shouldSuppressClick()) return;
                      setSelectedEditItem({
                        itemId: blockId,
                        surface: 'overview_blocks',
                        label: blockLabel,
                      });
                    }}
                    className={`wl-drop-slot-shift rounded-2xl p-1 border-2 space-y-1 ${
                      isBlockSelected
                        ? 'border-[#FACC15] bg-[#162033]'
                        : 'border-dashed border-[#334155]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 px-2 py-0.5 rounded-lg bg-[#0E1729] text-[9px] font-black text-amber-300 cursor-grab">
                      <span className="inline-flex items-center gap-1">
                        <GripVertical className="w-3 h-3" />
                        <span>{blockLabel}</span>
                      </span>
                      <span className="text-slate-400 font-semibold">Seç / Sürüşdür</span>
                    </div>
                    {node}
                  </div>
                );
              })}
              <AdminNationwideAndRoadmapPanel
                jobs={jobs}
                users={users}
                marketStores={marketStores}
                callouts={callouts}
                companies={companies}
                orders={orders}
                onlineUidSet={new Set(users.filter((u) => isOnlineUser(u)).map((u) => u.uid))}
                onInspectUser={(user) => setInspectorTarget({ kind: 'user', user })}
                onInspectMarket={(store) => setInspectorTarget({ kind: 'market', store })}
                onInspectCompany={(entity) => setInspectorTarget({ kind: 'company', entity })}
              />
            </div>
          );
          })()
        )}

        {/* SECTION 2: USERS, WORKERS, COURIERS (WITH CITY & LIVE STATUS DRILL-DOWN), MARKETS, COMPANIES */}
        {!superAdminView && !activeStaffPanelRole && bottomSection === 'users' && (
          <div data-testid="admin-users-panel" className="relative space-y-3 pt-4">
            <AdminCornerHelp k="subtab_users_header" className="top-0 left-0" />
            {/* Role Filter Tabs */}
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'all', label: `Hamısı (${users.length})` },
                  { id: 'employer', label: `İşsahibləri (${registeredEmployers.length})` },
                  { id: 'worker', label: `Ustalar (${registeredWorkers.length})` },
                  { id: 'delivery', label: `Kuryerlər (${totalCourierCount})` },
                  { id: 'market', label: `Marketlər (${marketStores.length})` },
                  { id: 'company', label: `Şirkət/Obyekt (${companies.length})` },
                ] as Array<{ id: UserRoleFilter; label: string }>
              ).map((rf) => (
                <button
                  key={rf.id}
                  type="button"
                  data-testid={`users-role-filter-${rf.id}`}
                  onClick={() => {
                    setUserRoleFilter(rf.id);
                    setUserStateFilter('all');
                  }}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold border cursor-pointer ${
                    userRoleFilter === rf.id
                      ? 'bg-amber-500 text-slate-950 border-amber-400'
                      : 'bg-slate-900/75 text-slate-300 border-sky-500/20'
                  }`}
                >
                  {rf.label}
                </button>
              ))}
            </div>

            {/* City Filter Bar */}
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[10px] font-bold text-slate-400 inline-flex items-center gap-1">
                <MapPin className="w-3 h-3 text-teal-400" /> Şəhər:
              </span>
              {CITY_FILTERS.map((city) => (
                <button
                  key={city}
                  type="button"
                  data-testid={`admin-city-filter-${city}`}
                  onClick={() => setCityFilter(city)}
                  className={`px-2 py-1 rounded-md text-[10.5px] font-bold border cursor-pointer ${
                    cityFilter === city
                      ? 'bg-teal-600 text-white border-teal-500'
                      : 'bg-slate-900/70 text-slate-300 border-sky-500/20'
                  }`}
                >
                  {city}
                </button>
              ))}
            </div>

            {/* COURIERS SUB-NAVIGATION & DETAILED CARDS */}
            {userRoleFilter === 'delivery' ? (
              !can('canViewCouriers') ? (
                <div className="p-4 rounded-xl wl-cockpit-card border-amber-500/45 text-xs font-bold text-amber-300 flex items-center gap-2">
                  <Lock className="w-4 h-4 shrink-0" />
                  <span>Kuryerlər bölməsinə baxış icazəsi Super Admin tərəfindən bağlanıb.</span>
                </div>
              ) : (
              <div data-testid="admin-couriers-drilldown" className="space-y-2.5">
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      { id: 'registered', label: `Qeydiyyatda (${totalCourierCount})` },
                      { id: 'online', label: `Onlayn (${onlineCouriers.length})` },
                      { id: 'executing', label: `İş icra edən (${activeCallouts.length})` },
                      { id: 'en_route', label: `Yolda (${enRouteCallouts.length})` },
                    ] as Array<{ id: CourierSubTab; label: string }>
                  ).map((cs) => (
                    <button
                      key={cs.id}
                      type="button"
                      data-testid={`courier-subtab-${cs.id}`}
                      onClick={() => setCourierSubTab(cs.id)}
                      className={`px-2.5 py-1 rounded-lg text-[10.5px] font-extrabold border cursor-pointer ${
                        courierSubTab === cs.id
                          ? 'bg-sky-500 text-slate-950 border-sky-400'
                          : 'bg-slate-900/75 text-sky-200 border-sky-500/25'
                      }`}
                    >
                      {cs.label}
                    </button>
                  ))}
                </div>

                {/* Active / En-Route Callouts with Cargo, Store, Worker & Road Position */}
                {(courierSubTab === 'executing' || courierSubTab === 'en_route') && (
                  <div className="space-y-2">
                    {(courierSubTab === 'en_route' ? enRouteCallouts : activeCallouts)
                      .filter((c) => matchesCity(c.storeAddress))
                      .map((c) => {
                        const linkedOrder = orders.find(
                          (o) =>
                            (c.linkedOrderId &&
                              (o.id === c.linkedOrderId || o.jobId === c.linkedOrderId)) ||
                            o.storeId === c.storeId
                        );
                        return (
                          <div
                            key={c.id}
                            data-testid={`admin-courier-callout-${c.id}`}
                            className="p-3 rounded-xl wl-cockpit-card border-sky-500/40 space-y-1.5 text-xs"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <p className="font-extrabold text-white">
                                  {c.courierName} · {c.courierVehicleBrand || 'Kuryer'} ({c.courierPlate})
                                </p>
                                <p className="text-[11px] text-sky-300">
                                  Mövqe: {c.courierCoords.lat.toFixed(4)}, {c.courierCoords.lng.toFixed(4)} ·
                                  Status: {formatCalloutStatusAz(c.status)}
                                </p>
                                <p className="text-[11px] text-slate-300">
                                  Yük: {linkedOrder ? `${linkedOrder.itemsSummary} (${linkedOrder.totalAmount} AZN)` : c.storeName}
                                </p>
                                <p className="text-[11px] text-emerald-300">
                                  Hədəf Usta: {linkedOrder ? `${linkedOrder.workerName} → ${linkedOrder.jobAddress || c.storeAddress}` : c.storeAddress}
                                </p>
                              </div>
                              <div className="flex flex-col gap-1 shrink-0">
                                <button
                                  type="button"
                                  data-testid={`admin-inspect-courier-${c.id}`}
                                  onClick={() => setInspectorTarget({ kind: 'courier', callout: c })}
                                  className="px-2 py-1 rounded bg-amber-500 text-slate-950 text-[10px] font-extrabold cursor-pointer"
                                >
                                  360° Bax
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    adminUpdateCourierCalloutStatus(c.id, 'stop', actorUid);
                                    refreshAll();
                                    onShowToast('Kuryer səfəri dayandırıldı');
                                  }}
                                  className="px-2 py-1 rounded bg-slate-800 text-amber-300 text-[10px] font-bold cursor-pointer"
                                >
                                  Dayandır
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    adminUpdateCourierCalloutStatus(c.id, 'delete', actorUid);
                                    refreshAll();
                                    onShowToast('Kuryer çağırışı silindi');
                                  }}
                                  className="px-2 py-1 rounded bg-rose-900 text-rose-100 text-[10px] font-bold cursor-pointer"
                                >
                                  Sil
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    {(courierSubTab === 'en_route' ? enRouteCallouts : activeCallouts).length === 0 && (
                      <p className="text-xs text-slate-400">Hazırda yolda/icrada olan kuryer yoxdur.</p>
                    )}
                  </div>
                )}

                {/* Registered / Online Courier Pool + Registered Courier Users */}
                {(courierSubTab === 'registered' || courierSubTab === 'online') && (
                  <div className="space-y-2">
                    {EXTRA_COURIER_POOL.map((pool) => (
                      <div
                        key={pool.plate}
                        className="p-2.5 rounded-xl wl-cockpit-card flex items-center justify-between gap-2 text-xs"
                      >
                        <div>
                          <p className="font-extrabold text-white">
                            {pool.name} · {pool.brand} ({pool.color} · {pool.plate})
                          </p>
                          <p className="text-[10.5px] text-slate-400">
                            Tel: {pool.phone} · Reytinq: {pool.rating} ★ · Bakı
                          </p>
                        </div>
                        <div className="flex gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              void handleCopy(`${pool.name} | ${pool.phone} | ${pool.plate}`)
                            }
                            className="px-2 py-1 rounded bg-slate-800 text-slate-200 text-[10px] font-bold cursor-pointer"
                          >
                            Kopyala
                          </button>
                        </div>
                      </div>
                    ))}
                    {roleFilteredUsers.length === 0 ? (
                      <p className="text-xs text-slate-400">
                        {courierSubTab === 'online'
                          ? 'Hazırda onlayn kuryer yoxdur.'
                          : 'Qeydiyyatda olan kuryer yoxdur.'}
                      </p>
                    ) : (
                      roleFilteredUsers.map((u) => (
                        <div
                          key={u.uid}
                          onClick={() => setInspectorTarget({ kind: 'user', user: u })}
                          className="p-2.5 rounded-xl wl-cockpit-card hover:border-amber-400 flex items-center justify-between gap-2 text-xs cursor-pointer"
                        >
                          <div className="min-w-0">
                            <p className="font-extrabold text-white inline-flex items-center gap-1.5">
                              <span className="truncate">{u.displayName} (ID: {u.userIdCode})</span>
                              {isOnlineUser(u) ? (
                                <span className="px-1.5 py-0.5 rounded bg-emerald-950 text-emerald-300 text-[9px] font-extrabold shrink-0">
                                  ● Onlayn
                                </span>
                              ) : (
                                <span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 text-[9px] font-bold shrink-0">
                                  Oflayn
                                </span>
                              )}
                            </p>
                            <p className="text-[10.5px] text-slate-400 truncate">
                              {u.phone || '—'} · {u.cityAddress || 'Bakı, Azərbaycan'}
                            </p>
                          </div>
                          <span className="px-2 py-1 rounded bg-amber-500 text-slate-950 text-[10px] font-extrabold shrink-0">
                            360° Aç
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
              )
            ) : userRoleFilter === 'market' ? (
              <div data-testid="admin-markets-panel" className="space-y-2">
                {marketStores
                  .filter((st) => matchesCity(st.address))
                  .map((st) => (
                    <div
                      key={st.id}
                      className="p-2.5 rounded-xl wl-cockpit-card flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-extrabold text-white truncate">{st.name}</p>
                        <p className="text-[10.5px] text-slate-400 truncate">
                          {st.address} · {st.phone} · {st.workHours}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => setInspectorTarget({ kind: 'market', store: st })}
                          className="px-2 py-1 rounded bg-amber-500 text-slate-950 text-[10px] font-extrabold cursor-pointer"
                        >
                          Bax
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleCopy(`${st.name} | ${st.address} | ${st.phone}`)}
                          className="px-2 py-1 rounded bg-slate-800 text-slate-200 text-[10px] font-bold cursor-pointer"
                        >
                          Kopyala
                        </button>
                        {st.isCustom && (
                          <button
                            type="button"
                            onClick={() => {
                              deleteCustomMarketStore(st.id);
                              refreshAll();
                              onShowToast('Market silindi');
                            }}
                            className="p-1 rounded bg-rose-950 text-rose-300 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
              </div>
            ) : userRoleFilter === 'company' ? (
              <div data-testid="admin-companies-panel" className="space-y-2">
                {companies.length === 0 ? (
                  <p className="text-xs text-slate-400">
                    Qeydiyyatlı şirkət, obyekt və ya servis yoxdur.
                  </p>
                ) : (
                  companies
                    .filter((c) => matchesCity(c.address))
                    .map((c) => (
                      <div
                        key={c.id}
                        className="p-2.5 rounded-xl wl-cockpit-card flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-extrabold text-white truncate">
                            {c.name} ({c.category})
                          </p>
                          <p className="text-[10.5px] text-slate-400 truncate">
                            ID: {c.id} · VÖEN: {c.voen || '—'} · {c.address}
                          </p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => setInspectorTarget({ kind: 'company', entity: c })}
                            className="px-2 py-1 rounded bg-amber-500 text-slate-950 text-[10px] font-extrabold cursor-pointer"
                          >
                            Bax
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              deleteCompanyEntity(c.id);
                              refreshAll();
                              onShowToast('Obyekt silindi');
                            }}
                            className="p-1 rounded bg-rose-950 text-rose-300 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))
                )}
              </div>
            ) : (
              /* REGULAR USERS / EMPLOYERS / WORKERS WITH FULL INLINE ACTIONS */
              <div className="space-y-2">
                {!can('canManageUsers') ? (
                  <p className="text-xs text-amber-400 font-bold">
                    <Lock className="w-3.5 h-3.5 inline mr-1" />
                    İstifadəçi idarəetməsi Super Admin tərəfindən bağlanıb.
                  </p>
                ) : roleFilteredUsers.length === 0 ? (
                  <p className="text-xs text-slate-400">Bu filtr üzrə istifadəçi tapılmadı.</p>
                ) : (
                  roleFilteredUsers.map((u) => {
                    const suspended = isUserSuspendedByAdmin(u.uid);
                    const portalBadges = (u.ownedPortals?.length ? u.ownedPortals : [u.activePortal]).map((p) =>
                      formatPortalLabelAz(p)
                    );
                    const isConfirmBlock =
                      pendingCriticalAction?.kind === 'block_user' &&
                      pendingCriticalAction.id === u.uid;
                    const isConfirmDelete =
                      pendingCriticalAction?.kind === 'delete_user' &&
                      pendingCriticalAction.id === u.uid;
                    const hasOptionalMeta = Boolean(
                      u.phone || u.whatsappBusinessNumber || u.email || u.finCode || u.voen
                    );
                    return (
                      <div
                        key={u.uid}
                        data-testid={`admin-user-row-${u.userIdCode || u.uid}`}
                        className="p-3 rounded-xl wl-cockpit-card space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-start gap-2.5 min-w-0">
                            <AvatarBadge
                              name={u.displayName}
                              avatarUrl={u.avatarUrl}
                              sizeClassName="w-9 h-9 rounded-full"
                            />
                            <div className="min-w-0 space-y-1">
                              <p className="text-xs font-extrabold text-white flex items-center gap-1.5 flex-wrap">
                                <span>{u.displayName}</span>
                                <span className="px-1.5 py-0.5 rounded bg-slate-800/90 border border-slate-700 font-mono text-[9.5px] text-amber-300">
                                  ID: {u.userIdCode}
                                </span>
                                {isOnlineUser(u) ? (
                                  <span className="px-1.5 py-0.5 rounded bg-emerald-950/85 border border-emerald-500/45 text-emerald-300 text-[9px] font-extrabold">
                                    ● Onlayn
                                  </span>
                                ) : (
                                  <span className="px-1.5 py-0.5 rounded bg-slate-800/80 text-slate-400 text-[9px] font-bold">
                                    Oflayn
                                  </span>
                                )}
                                {suspended && (
                                  <span className="px-1.5 py-0.5 rounded bg-rose-950/90 border border-rose-500/50 text-rose-300 text-[9px] font-bold">
                                    Bloklu / Ban
                                  </span>
                                )}
                              </p>
                              <div className="flex flex-wrap items-center gap-1">
                                {portalBadges.map((label, idx) => (
                                  <span
                                    key={`${u.uid}_p_${idx}`}
                                    className="px-1.5 py-0.5 rounded-md bg-sky-950/75 border border-sky-500/35 text-sky-200 text-[9px] font-bold"
                                  >
                                    {label}
                                  </span>
                                ))}
                                <span className="text-[10px] text-slate-300">
                                  {u.cityAddress || 'Bakı, Azərbaycan'}
                                </span>
                              </div>
                              {hasOptionalMeta ? (
                                <p className="text-[10px] text-slate-300 flex flex-wrap gap-x-2 gap-y-0.5">
                                  {u.phone && <span>Tel: {u.phone}</span>}
                                  {u.whatsappBusinessNumber && (
                                    <span className="text-teal-300 font-semibold">
                                      WA Biznes: {u.whatsappBusinessNumber}
                                    </span>
                                  )}
                                  {u.email && <span>E-poçt: {u.email}</span>}
                                  {u.finCode && <span className="font-mono text-slate-400">FİN: {u.finCode}</span>}
                                  {u.voen && <span className="font-mono text-slate-400">VÖEN: {u.voen}</span>}
                                </p>
                              ) : (
                                <p className="text-[9.5px] text-slate-500">
                                  Əlavə əlaqə və FİN/VÖEN məlumatı qeyd edilməyib
                                </p>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            data-testid={`admin-inspect-user-${u.userIdCode || u.uid}`}
                            onClick={() => setInspectorTarget({ kind: 'user', user: u })}
                            className="wl-btn-gold-360 !min-w-0 !min-h-7 px-2.5 py-1 rounded-lg text-[10px] font-extrabold cursor-pointer"
                          >
                            360° Özəl Görüş
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              void handleCopy(
                                `${u.displayName} | ID: ${u.userIdCode} | Tel: ${u.phone || '-'} | Ünvan: ${u.cityAddress || '-'}`,
                                'İstifadəçi məlumatı kopyalandı'
                              )
                            }
                            className="wl-btn-glass-slate !min-w-0 !min-h-7 px-2 py-1 rounded-lg text-slate-200 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Copy className="w-3 h-3" /> Kopyala
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setLetterScope('user');
                              setLetterTargetUid(u.uid);
                              setSystemSubTab('letters');
                              selectBottomSection('system');
                            }}
                            className="wl-btn-glass-sky !min-w-0 !min-h-7 px-2 py-1 rounded-lg text-sky-100 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Mail className="w-3 h-3" /> Göndər
                          </button>
                          {u.uid === accountUid ? (
                            <span
                              data-testid="admin-self-protected-pill"
                              className="px-2 py-1 rounded-lg bg-emerald-950/70 border border-emerald-500/50 text-emerald-300 text-[10px] font-bold inline-flex items-center gap-1"
                            >
                              <ShieldCheck className="w-3 h-3" /> Öz hesabınız · Qorunur
                            </span>
                          ) : (
                            u.accountType !== 'super_admin' &&
                            (u.accountType !== 'admin' || isSuperAdmin) && (
                              <>
                                {can('canManageUsers') && (
                                  <button
                                    type="button"
                                    data-testid={`admin-block-user-${u.userIdCode || u.uid}`}
                                    onClick={() =>
                                      setPendingCriticalAction({
                                        kind: 'block_user',
                                        id: u.uid,
                                        label: `${u.displayName} (24 saat blok)`,
                                      })
                                    }
                                    className="wl-btn-glass-rose !min-w-0 !min-h-7 px-2 py-1 rounded-lg text-rose-100 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                                  >
                                    <Ban className="w-3 h-3" /> Blokla
                                  </button>
                                )}
                                {can('canDeleteUsers') && (
                                  <button
                                    type="button"
                                    data-testid={`admin-delete-user-${u.userIdCode || u.uid}`}
                                    onClick={() =>
                                      setPendingCriticalAction({
                                        kind: 'delete_user',
                                        id: u.uid,
                                        label: `${u.displayName} qeydiyyatı silinsin?`,
                                      })
                                    }
                                    className="wl-btn-glass-rose !min-w-0 !min-h-7 px-2 py-1 rounded-lg text-red-100 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                                  >
                                    <Trash2 className="w-3 h-3" /> Sil
                                  </button>
                                )}
                              </>
                            )
                          )}
                        </div>

                        {(isConfirmBlock || isConfirmDelete) && (
                          <div
                            data-testid={`admin-confirm-bar-${u.uid}`}
                            className="wl-cockpit-subcard p-2 rounded-xl border-rose-500/55 flex flex-wrap items-center justify-between gap-2 text-[10.5px]"
                          >
                            <span className="text-rose-200 font-bold">
                              Təsdiq: {pendingCriticalAction.label}
                            </span>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                data-testid={`admin-confirm-yes-${u.uid}`}
                                onClick={() => {
                                  if (isConfirmBlock) {
                                    adminApplyUserSanction({
                                      targetUid: u.uid,
                                      targetName: u.displayName,
                                      targetIdCode: u.userIdCode,
                                      kind: 'ban_timed',
                                      durationLabel: '24 saat',
                                      reason: 'Admin panelindən sürətli bloklama',
                                      actorUid,
                                    });
                                    onShowToast('İstifadəçi 24 saat bloklandı');
                                  } else {
                                    adminDeleteUserAccountPermanently(u.uid, u.displayName, actorUid);
                                    onShowToast('Qeydiyyat silindi');
                                  }
                                  setPendingCriticalAction(null);
                                  refreshAll();
                                }}
                                className="wl-btn-glass-rose !min-w-0 !min-h-7 px-2.5 py-0.5 rounded-lg text-white font-extrabold cursor-pointer"
                              >
                                Təsdiqlə ✓
                              </button>
                              <button
                                type="button"
                                onClick={() => setPendingCriticalAction(null)}
                                className="wl-btn-glass-slate !min-w-0 !min-h-7 px-2.5 py-0.5 rounded-lg text-slate-200 font-bold cursor-pointer"
                              >
                                Ləğv et
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </div>
        )}

        {/* SECTION 3: FINANCE, BANK TRANSFERS & RECEIPTS */}
        {!superAdminView && !activeStaffPanelRole && bottomSection === 'finance' && (
          !can('canViewFinance') ? (
            <div className="p-4 rounded-xl wl-cockpit-card border-amber-500/45 text-xs font-bold text-amber-300 flex items-center gap-2">
              <Lock className="w-4 h-4 shrink-0" />
              <span>Maliyyə və qaimələr bölməsi Super Admin tərəfindən bağlanıb.</span>
            </div>
          ) : (
          <div data-testid="admin-finance-panel" className="relative space-y-3 pt-4">
            <AdminCornerHelp k="subtab_finance_header" className="top-0 left-0" />
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => setFinanceSubTab('bank')}
                className={`!min-w-0 min-h-9 rounded-xl text-[11px] font-extrabold border cursor-pointer ${
                  financeSubTab === 'bank'
                    ? 'wl-btn-gold-360'
                    : 'wl-btn-glass-slate text-slate-300'
                }`}
              >
                Bank & Köçürmələr ({wallet.transactions.length})
              </button>
              <button
                type="button"
                onClick={() => setFinanceSubTab('receipts')}
                className={`!min-w-0 min-h-9 rounded-xl text-[11px] font-extrabold border cursor-pointer ${
                  financeSubTab === 'receipts'
                    ? 'wl-btn-gold-360'
                    : 'wl-btn-glass-slate text-slate-300'
                }`}
              >
                Qaimə & Çeklər ({receipts.length}) {missingReceipts.length > 0 && `· ⚠${missingReceipts.length}`}
              </button>
            </div>

            <div className="wl-cockpit-subcard px-2.5 py-1.5 rounded-xl flex items-center justify-between gap-2 text-[10px]">
              <span className="text-sky-200 font-bold">
                {financeSubTab === 'bank'
                  ? 'Bölmə: Bank & Pul Köçürmələri · Aktiv hesablar üzrə canlı balans'
                  : 'Bölmə: Rəsmi Qaimə & Çeklər · Ödəniş təsdiqi və bərpa paneli'}
              </span>
              <span className="font-mono text-emerald-300 shrink-0">
                Ümumi: {wallet.escrowLocked + wallet.workerNetBalance + wallet.marketPayable} AZN
              </span>
            </div>

            {financeSubTab === 'bank' ? (
              <div className="space-y-2">
                <div className="grid grid-cols-3 gap-1.5 text-center">
                  <div className="p-2 rounded-xl wl-cockpit-card">
                    <p className="font-mono text-xs sm:text-sm font-black text-amber-400">{wallet.escrowLocked} AZN</p>
                    <p className="text-[9.5px] text-slate-300 font-semibold">Escrow (Gözləyən)</p>
                  </div>
                  <div className="p-2 rounded-xl wl-cockpit-card">
                    <p className="font-mono text-xs sm:text-sm font-black text-emerald-400">{wallet.workerNetBalance} AZN</p>
                    <p className="text-[9.5px] text-slate-300 font-semibold">Usta Balansı</p>
                  </div>
                  <div className="p-2 rounded-xl wl-cockpit-card">
                    <p className="font-mono text-xs sm:text-sm font-black text-sky-400">{wallet.marketPayable} AZN</p>
                    <p className="text-[9.5px] text-slate-300 font-semibold">Market Ödənişi</p>
                  </div>
                </div>
                <input
                  type="text"
                  value={financeSearch}
                  onChange={(e) => setFinanceSearch(e.target.value)}
                  placeholder="Bank, kart son 4 rəqəm, ID və ya məbləğ axtar"
                  className="w-full h-9 px-3 rounded-lg border border-sky-500/25 bg-[#081121] text-slate-100 text-xs"
                />
                {wallet.transactions.length === 0 ? (
                  <p className="text-xs text-slate-400">Hələ bank / pul köçürməsi qeydə alınmayıb.</p>
                ) : (
                  wallet.transactions
                    .filter((tx) => {
                      const q = financeSearch.trim().toLowerCase();
                      if (!q) return true;
                      return (
                        tx.title.toLowerCase().includes(q) ||
                        (tx.bankName && tx.bankName.toLowerCase().includes(q)) ||
                        (tx.cardLast4 && tx.cardLast4.includes(q)) ||
                        (tx.actorIdCode && tx.actorIdCode.includes(q))
                      );
                    })
                    .map((tx) => {
                      const linkedDoc = receipts.find(
                        (r) => r.docNumber === tx.receiptDocNumber || r.id === `doc_wallet_${tx.id}`
                      );
                      const decision = txDecisions[tx.id];
                      return (
                        <div
                          key={tx.id}
                          className="p-2.5 rounded-xl wl-cockpit-card space-y-1.5 text-[11px]"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="font-extrabold text-white truncate">{tx.title}</p>
                              <p className="text-slate-300 text-[10.5px]">
                                Bank: <strong>{tx.bankName || formatPaymentMethodAz(tx.method)}</strong>
                                {tx.cardLast4 ? ` (•••• ${tx.cardLast4})` : ''} · Tarix:{' '}
                                {new Date(tx.createdAtIso).toLocaleString()}
                              </p>
                              <p className="text-[10px] font-mono text-slate-400">
                                İstifadəçi: {tx.actorName || tx.actorIdCode || tx.actorUid || 'Ümumi'} ·{' '}
                                Qaimə: {tx.receiptDocNumber ? `${tx.receiptDocNumber} (Yüklənib ✓)` : 'Yüklənməyib ⚠'}
                              </p>
                            </div>
                            <div className="text-right shrink-0 space-y-0.5">
                              <p className="font-mono text-sm font-black text-emerald-400">{tx.amount} AZN</p>
                              {decision && (
                                <span
                                  className={`inline-block px-1.5 py-0.5 rounded text-[8.5px] font-extrabold ${
                                    decision === 'approved'
                                      ? 'bg-emerald-950 text-emerald-300 border border-emerald-500/45'
                                      : 'bg-rose-950 text-rose-300 border border-rose-500/45'
                                  }`}
                                >
                                  {decision === 'approved' ? 'Təsdiqləndi ✓' : 'Rədd edildi ✕'}
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-1 pt-1 border-t border-slate-700/50">
                            {linkedDoc ? (
                              <button
                                type="button"
                                onClick={() => setInspectorTarget({ kind: 'receipt', doc: linkedDoc })}
                                className="wl-btn-cyan-open !min-w-0 !min-h-6 px-2 py-0.5 rounded text-white text-[9.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <FileText className="w-3 h-3" /> Qaiməyə Bax
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() =>
                                  handleFixMissing({
                                    id: `miss_tx_${tx.id}`,
                                    entityType: 'wallet_tx',
                                    entityId: tx.id,
                                    title: tx.title,
                                    amountAzn: Math.abs(tx.amount),
                                    bankOrChannel: tx.bankName || formatPaymentMethodAz(tx.method),
                                    occurredAtIso: tx.createdAtIso,
                                    reason: 'Qaimə yaradılmayıb',
                                  })
                                }
                                className="wl-btn-gold-360 !min-w-0 !min-h-6 px-2 py-0.5 rounded text-[9.5px] font-extrabold cursor-pointer"
                              >
                                Qaiməni Yarat
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                setTxDecisions((prev) => ({ ...prev, [tx.id]: 'approved' }));
                                recordAuditEvent({
                                  action: 'ADMIN_ACTION',
                                  actorUid,
                                  targetId: tx.id,
                                  summary: `Ödəniş təsdiqləndi: ${tx.title} (${tx.amount} AZN)`,
                                });
                                onShowToast('Ödəniş əməliyyatı təsdiqləndi');
                              }}
                              className="wl-btn-glass-emerald !min-w-0 !min-h-6 px-2 py-0.5 rounded text-emerald-200 text-[9.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <CheckCircle2 className="w-3 h-3" /> Təsdiqlə
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setTxDecisions((prev) => ({ ...prev, [tx.id]: 'rejected' }));
                                recordAuditEvent({
                                  action: 'ADMIN_ACTION',
                                  actorUid,
                                  targetId: tx.id,
                                  summary: `Ödəniş rədd edildi: ${tx.title} (${tx.amount} AZN)`,
                                });
                                onShowToast('Ödəniş əməliyyatı rədd edildi');
                              }}
                              className="wl-btn-glass-rose !min-w-0 !min-h-6 px-2 py-0.5 rounded text-rose-200 text-[9.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <XCircle className="w-3 h-3" /> Rədd et
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                void handleCopy(`${tx.title} | ${tx.bankName || formatPaymentMethodAz(tx.method)} | ${tx.amount} AZN`)
                              }
                              className="wl-btn-glass-slate !min-w-0 !min-h-6 px-2 py-0.5 rounded text-slate-200 text-[9.5px] ml-auto cursor-pointer"
                            >
                              Kopyala
                            </button>
                          </div>
                        </div>
                      );
                    })
                )}
              </div>
            ) : (
              <div data-testid="admin-receipts-panel" className="space-y-3">
                {missingReceipts.length > 0 && (
                  <div className="p-3 rounded-xl bg-amber-950/30 border border-amber-700/60 space-y-2">
                    <p className="text-xs font-extrabold text-amber-300 flex items-center gap-1.5">
                      <AlertTriangle className="w-4 h-4" />
                      Göndərilməmiş / Sistem Xətalı Qaimələr ({missingReceipts.length})
                    </p>
                    {missingReceipts.map((m) => (
                      <div
                        key={m.id}
                        className="p-2 rounded-lg wl-cockpit-subcard border-amber-500/35 flex items-center justify-between gap-2 text-[11px]"
                      >
                        <div>
                          <button
                            type="button"
                            onClick={() =>
                              setActiveDiagnostic(
                                buildMissingReceiptDiagnostic(m, {
                                  onFindInAudit: handleFindInAudit,
                                  onAutoFixAll: handleAutoFixAllErrors,
                                  onFixSingle: () => handleFixMissing(m),
                                  actions: [
                                    {
                                      label: 'Qaiməni Yarat / Göndər',
                                      tone: 'amber',
                                      onClick: () => handleFixMissing(m),
                                    },
                                  ],
                                })
                              )
                            }
                            className="text-left font-bold text-white hover:underline cursor-pointer"
                          >
                            {m.title}
                          </button>
                          <p className="text-amber-200/90">
                            {m.reason} · {m.actorName || m.actorUid || 'İstifadəçi'} · {m.amountAzn} AZN
                          </p>
                        </div>
                        <button
                          type="button"
                          data-testid={`admin-reissue-${m.entityId}`}
                          onClick={() => handleFixMissing(m)}
                          className="px-2.5 py-1 rounded-lg bg-amber-500 text-slate-950 text-[10.5px] font-extrabold shrink-0 cursor-pointer"
                        >
                          Qaiməni Yarat / Göndər
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {receipts.length === 0 ? (
                  <p className="text-xs text-slate-400">Hələ qaimə və ya çek yaradılmayıb.</p>
                ) : (
                  receipts.map((r) => (
                    <OfficialReceiptCard
                      key={r.id}
                      doc={r}
                      variant="dark"
                      expanded={false}
                      onToggle={() => setInspectorTarget({ kind: 'receipt', doc: r })}
                      onCopied={() => onShowToast('Çek məlumatı kopyalandı')}
                    />
                  ))
                )}
              </div>
            )}
          </div>
          )
        )}

        {/* SECTION 3B: ADMIN & SUPERADMIN LIVE DEVICE & OPERATIONS MAP */}
        {!superAdminView && !activeStaffPanelRole && bottomSection === 'map' && (
          <AdminLiveMapSection
            devices={liveTelemetry.connectedDevices}
            focusedDeviceId={focusedMapDeviceId}
            onFocusDevice={setFocusedMapDeviceId}
            users={users}
            onlineUidSet={new Set(users.filter((u) => isOnlineUser(u)).map((u) => u.uid))}
            jobs={jobs}
            callouts={callouts}
            stores={marketStores}
            onShowToast={onShowToast}
          />
        )}

        {/* SECTION 3C: INTER-ROLE MESSAGING, DOCUMENT, APPROVAL & TASK HANDOFF HUB */}
        {!superAdminView && !activeStaffPanelRole && bottomSection === 'exchange' && (
          <StaffExchangeHubPanel
            currentRole={isSuperAdmin ? 'super_admin' : 'admin'}
            currentActorName={
              activeSubAdmin?.displayName ||
              auth?.account?.displayName ||
              (isSuperAdmin ? 'Super Admin' : 'Admin')
            }
            actorUid={accountUid}
            onShowToast={onShowToast}
          />
        )}

        {/* SECTION 3D: UNIFIED ADMIN & SUPERADMIN ARCHIVE */}
        {!superAdminView && !activeStaffPanelRole && bottomSection === 'archive' && (
          <AdminArchiveSection
            actorUid={accountUid}
            actorName={
              activeSubAdmin?.displayName ||
              auth?.account?.displayName ||
              (isSuperAdmin ? 'Super Admin' : 'Admin')
            }
            isSuperAdmin={isSuperAdmin}
            onShowToast={onShowToast}
            onJumpToAudit={handleFindInAudit}
          />
        )}

        {/* SECTION 4: JOBS, PROFANITY MODERATION, ORDERS & REVIEWS */}
        {!superAdminView && !activeStaffPanelRole && bottomSection === 'jobs' && (
          <div data-testid="admin-jobs-panel" className="relative space-y-3 pt-4">
            <AdminCornerHelp k="subtab_jobs_header" className="top-0 left-0" />
            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={() => setJobsSubTab('listings')}
                className={`min-h-9 rounded-xl text-xs font-extrabold border cursor-pointer ${
                  jobsSubTab === 'listings'
                    ? 'bg-amber-500 text-slate-950 border-amber-400'
                    : 'bg-slate-900/75 text-slate-300 border-sky-500/20'
                }`}
              >
                Elanlar ({jobs.length})
              </button>
              <button
                type="button"
                onClick={() => setJobsSubTab('orders')}
                className={`min-h-9 rounded-xl text-xs font-extrabold border cursor-pointer ${
                  jobsSubTab === 'orders'
                    ? 'bg-amber-500 text-slate-950 border-amber-400'
                    : 'bg-slate-900/75 text-slate-300 border-sky-500/20'
                }`}
              >
                Sifarişlər ({orders.length})
              </button>
              <button
                type="button"
                onClick={() => setJobsSubTab('reviews')}
                className={`min-h-9 rounded-xl text-xs font-extrabold border cursor-pointer ${
                  jobsSubTab === 'reviews'
                    ? 'bg-amber-500 text-slate-950 border-amber-400'
                    : 'bg-slate-900/75 text-slate-300 border-sky-500/20'
                }`}
              >
                Rəylər ({reviews.length})
              </button>
            </div>

            {jobsSubTab === 'listings' && (
              <div className="space-y-2">
                {/* Fast Job Search + Colored Status Filter Pills with Live Counts */}
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    data-testid="admin-jobs-search-input"
                    value={jobSearchQuery}
                    onChange={(e) => setJobSearchQuery(e.target.value)}
                    placeholder="Elan №, başlıq, iş sahibi və ya ünvan axtar..."
                    className="w-full h-8 pl-8 pr-2.5 rounded-xl border border-[#334155] bg-[#0A1323] text-slate-100 text-xs"
                  />
                </div>

                <div className="flex flex-wrap gap-1">
                  {(
                    [
                      { id: 'all', label: `Hamısı (${jobs.length})`, border: '#38BDF8' },
                      { id: 'open', label: `Açıq (${openJobs.length})`, border: '#10B981' },
                      { id: 'assigned', label: `İcrada (${assignedJobs.length})`, border: '#FACC15' },
                      { id: 'completed', label: `Tamamlandı (${completedJobs.length})`, border: '#A855F7' },
                      {
                        id: 'cancelled',
                        label: `Ləğv edilib (${jobs.filter((j) => j.status === 'cancelled').length})`,
                        border: '#EF4444',
                      },
                    ] as Array<{ id: JobStatusFilter; label: string; border: string }>
                  ).map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => setJobStatusFilter(st.id)}
                      className="!min-w-0 !min-h-7 px-2 py-1 rounded-lg text-[10px] font-bold border cursor-pointer"
                      style={{
                        backgroundColor: jobStatusFilter === st.id ? '#162033' : '#0E1729',
                        borderColor: jobStatusFilter === st.id ? st.border : '#334155',
                        color: jobStatusFilter === st.id ? '#F8FAFC' : '#94A3B8',
                      }}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>

                {/* Inline Quick Preview Panel */}
                {previewJobId && (() => {
                  const previewJob = jobs.find((j) => j.id === previewJobId);
                  if (!previewJob) return null;
                  const jobPhoto = previewJob.photoDataUrl || previewJob.photoDataUrls?.[0];
                  return (
                    <div
                      data-testid="admin-job-quick-preview"
                      className="p-3 rounded-2xl bg-[#111B2E] border-2 border-[#FACC15] space-y-2 text-xs"
                    >
                      <div className="flex items-start justify-between gap-2 pb-1.5 border-b border-[#293A57]">
                        <div className="min-w-0">
                          <p className="text-[10px] font-black uppercase text-yellow-300">
                            Sürətli Önizləmə · Elan #{previewJob.jobNumber}
                          </p>
                          <p className="text-sm font-black text-white break-words">{previewJob.title}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setPreviewJobId(null)}
                          className="!min-w-0 !min-h-7 px-2.5 py-0.5 rounded-lg bg-[#162033] border border-[#38BDF8] text-sky-200 text-[10px] font-bold shrink-0 cursor-pointer"
                        >
                          Bağla
                        </button>
                      </div>

                      {jobPhoto && (
                        <img
                          src={jobPhoto}
                          alt={previewJob.title}
                          className="w-full max-h-36 object-cover rounded-xl border border-[#293A57]"
                        />
                      )}

                      <div className="grid grid-cols-2 gap-1.5 text-[10.5px]">
                        <div className="p-2 rounded-xl bg-[#0E1729] border border-[#334155]">
                          <span className="text-slate-400">Status:</span>{' '}
                          <strong className="text-sky-300">{formatJobStatusAz(previewJob.status)}</strong>
                        </div>
                        <div className="p-2 rounded-xl bg-[#0E1729] border border-[#334155]">
                          <span className="text-slate-400">Qiymət:</span>{' '}
                          <strong className="text-emerald-300">
                            {previewJob.priceNegotiable
                              ? 'Razılaşma'
                              : `${previewJob.price} ${previewJob.currencySymbol || '₼'}`}
                          </strong>
                        </div>
                        <div className="p-2 rounded-xl bg-[#0E1729] border border-[#334155] col-span-2">
                          <span className="text-slate-400">Ünvan:</span>{' '}
                          <strong className="text-white">{previewJob.exactAddressNote || 'Göstərilməyib'}</strong>
                        </div>
                        <div className="p-2 rounded-xl bg-[#0E1729] border border-[#334155]">
                          <span className="text-slate-400">İş sahibi:</span>{' '}
                          <strong className="text-white">{previewJob.employerName}</strong>
                        </div>
                        <div className="p-2 rounded-xl bg-[#0E1729] border border-[#334155]">
                          <span className="text-slate-400">Usta / PIN:</span>{' '}
                          <strong className="text-white">
                            {previewJob.reservations.find((r) => r.workerId === previewJob.selectedWorkerId || r.status === 'approved')?.workerName || 'Təyin yoxdur'} · {previewJob.handoverPin || '—'}
                          </strong>
                        </div>
                      </div>

                      {can('canManageJobs') && (
                        <div className="space-y-1.5 pt-1">
                          <p className="text-[9.5px] font-bold text-slate-400 uppercase">
                            Sürətli Status Dəyişikliyi
                          </p>
                          <div className="flex flex-wrap gap-1">
                            {(['open', 'assigned', 'completed', 'cancelled'] as const).map((nextSt) => (
                              <button
                                key={nextSt}
                                type="button"
                                onClick={() => {
                                  setJobs(
                                    adminUpdateJobListing({
                                      jobId: previewJob.id,
                                      status: nextSt,
                                      actorUid,
                                    })
                                  );
                                  onShowToast(`Elan statusu: ${formatJobStatusAz(nextSt)}`);
                                }}
                                className="!min-w-0 !min-h-7 px-2 py-0.5 rounded-lg border text-[10px] font-bold cursor-pointer"
                                style={{
                                  backgroundColor: previewJob.status === nextSt ? '#162033' : '#0E1729',
                                  borderColor: previewJob.status === nextSt ? '#10B981' : '#334155',
                                  color: previewJob.status === nextSt ? '#6EE7B7' : '#CBD5E1',
                                }}
                              >
                                {formatJobStatusAz(nextSt)}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })()}

                {!can('canManageJobs') ? (
                  <p className="text-xs text-amber-400 font-bold">
                    <Lock className="w-3.5 h-3.5 inline mr-1" />
                    Elan idarəetməsi Super Admin tərəfindən bağlanıb.
                  </p>
                ) : (
                  jobs
                    .filter((j) => {
                      if (jobStatusFilter !== 'all' && j.status !== jobStatusFilter) return false;
                      const jq = jobSearchQuery.trim().toLowerCase();
                      if (!jq) return true;
                      return (
                        j.title.toLowerCase().includes(jq) ||
                        String(j.jobNumber).includes(jq) ||
                        j.employerName.toLowerCase().includes(jq) ||
                        j.reservations.some((r) => r.workerName.toLowerCase().includes(jq)) ||
                        (j.exactAddressNote && j.exactAddressNote.toLowerCase().includes(jq))
                      );
                    })
                    .map((job) => {
                      const isConfirmBanAuthor =
                        pendingCriticalAction?.kind === 'ban_author' &&
                        pendingCriticalAction.id === job.id;
                      const isConfirmDeleteJob =
                        pendingCriticalAction?.kind === 'delete_job' &&
                        pendingCriticalAction.id === job.id;
                      return (
                      <div
                        key={job.id}
                        data-testid={`admin-job-card-${job.id}`}
                        className="p-3 rounded-xl wl-cockpit-card space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-xs font-extrabold text-white">
                              #{job.jobNumber} · {job.title}
                            </p>
                            <p className="text-[10.5px] text-slate-400">
                              Müəllif: {job.employerName} · Ünvan: {job.exactAddressNote || '—'}
                            </p>
                          </div>
                          <div className="flex flex-col items-end gap-1 shrink-0">
                            <span className="px-2 py-0.5 rounded-full bg-emerald-950/80 border border-emerald-500/45 font-mono text-[10px] font-black text-emerald-300">
                              {job.priceNegotiable ? 'Razılaşma' : `${job.price} ${job.currencySymbol || '₼'}`}
                            </span>
                            <span className="px-1.5 py-0.5 rounded bg-sky-950/75 border border-sky-500/35 text-sky-200 text-[9px] font-bold">
                              {formatJobStatusAz(job.status)}
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            data-testid={`admin-preview-job-${job.id}`}
                            onClick={() =>
                              setPreviewJobId((prev) => (prev === job.id ? null : job.id))
                            }
                            className="wl-btn-glass-sky !min-w-0 !min-h-7 px-2 py-1 rounded-lg text-sky-100 text-[10px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Eye className="w-3 h-3" /> Önizləmə
                          </button>
                          <button
                            type="button"
                            onClick={() => setInspectorTarget({ kind: 'job', job })}
                            className="wl-btn-gold-360 !min-w-0 !min-h-7 px-2 py-1 rounded-lg text-[10px] font-extrabold cursor-pointer"
                          >
                            Bax
                          </button>
                          <button
                            type="button"
                            data-testid={`admin-copy-job-${job.id}`}
                            onClick={() =>
                              void handleCopy(
                                `#${job.jobNumber} | ${job.title} | ${job.exactAddressNote}`,
                                'Elan mətni kopyalandı'
                              )
                            }
                            className="wl-btn-glass-slate !min-w-0 !min-h-7 px-2 py-1 rounded-lg text-slate-200 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Copy className="w-3 h-3" /> Kopyala
                          </button>
                          <button
                            type="button"
                            data-testid={`admin-edit-job-${job.id}`}
                            onClick={() => {
                              setEditingJobId(editingJobId === job.id ? null : job.id);
                              setEditTitle(job.title);
                              setEditAddress(job.exactAddressNote || '');
                              setEditPrice(String(job.price));
                            }}
                            className="wl-btn-glass-sky !min-w-0 !min-h-7 px-2 py-1 rounded-lg text-sky-100 text-[10px] font-bold cursor-pointer"
                          >
                            Dəyiş / Düzəlt
                          </button>
                          <button
                            type="button"
                            data-testid={`admin-ban-author-${job.id}`}
                            onClick={() =>
                              setPendingCriticalAction({
                                kind: 'ban_author',
                                id: job.id,
                                label: `${job.employerName} (24 saat ban)`,
                              })
                            }
                            className="wl-btn-glass-rose !min-w-0 !min-h-7 px-2 py-1 rounded-lg text-rose-100 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Ban className="w-3 h-3" /> Müəllifi Banla
                          </button>
                          <button
                            type="button"
                            data-testid={`admin-delete-job-${job.id}`}
                            onClick={() =>
                              setPendingCriticalAction({
                                kind: 'delete_job',
                                id: job.id,
                                label: `Elan #${job.jobNumber} silinsin?`,
                              })
                            }
                            className="wl-btn-glass-rose !min-w-0 !min-h-7 px-2 py-1 rounded-lg text-red-100 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" /> Sil
                          </button>
                        </div>

                        {(isConfirmBanAuthor || isConfirmDeleteJob) && (
                          <div
                            data-testid={`admin-job-confirm-bar-${job.id}`}
                            className="wl-cockpit-subcard p-2 rounded-xl border-rose-500/55 flex flex-wrap items-center justify-between gap-2 text-[10.5px]"
                          >
                            <span className="text-rose-200 font-bold">
                              Təsdiq: {pendingCriticalAction.label}
                            </span>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                data-testid={`admin-job-confirm-yes-${job.id}`}
                                onClick={() => {
                                  if (isConfirmBanAuthor) {
                                    adminApplyUserSanction({
                                      targetUid: job.employerId,
                                      targetName: job.employerName,
                                      kind: 'ban_timed',
                                      durationLabel: '24 saat',
                                      reason: `Elan #${job.jobNumber} qayda pozuntusu`,
                                      actorUid,
                                    });
                                    onShowToast(`${job.employerName} 24 saat ban edildi`);
                                  } else {
                                    setJobs(adminDeleteJobListing(job.id, accountUid));
                                    onShowToast('Elan silindi');
                                  }
                                  setPendingCriticalAction(null);
                                  refreshAll();
                                }}
                                className="wl-btn-glass-rose !min-w-0 !min-h-7 px-2.5 py-0.5 rounded-lg text-white font-extrabold cursor-pointer"
                              >
                                Təsdiqlə ✓
                              </button>
                              <button
                                type="button"
                                onClick={() => setPendingCriticalAction(null)}
                                className="wl-btn-glass-slate !min-w-0 !min-h-7 px-2.5 py-0.5 rounded-lg text-slate-200 font-bold cursor-pointer"
                              >
                                Ləğv et
                              </button>
                            </div>
                          </div>
                        )}

                        {editingJobId === job.id && (
                          <div className="space-y-1.5 pt-1 border-t border-slate-800">
                            <input
                              type="text"
                              data-testid={`admin-edit-job-title-${job.id}`}
                              value={editTitle}
                              onChange={(e) => setEditTitle(e.target.value)}
                              placeholder="Elan mətni (nalayiq sözləri dəyiş...)"
                              className="w-full h-8 px-2.5 rounded border border-sky-500/25 bg-[#0A1323] text-slate-100 text-[11px]"
                            />
                            <div className="flex gap-1.5">
                              <input
                                type="text"
                                value={editAddress}
                                onChange={(e) => setEditAddress(e.target.value)}
                                placeholder="Ünvan"
                                className="flex-1 h-8 px-2.5 rounded border border-sky-500/25 bg-[#0A1323] text-slate-100 text-[11px]"
                              />
                              {can('canManagePrices') && (
                                <input
                                  type="number"
                                  value={editPrice}
                                  onChange={(e) => setEditPrice(e.target.value)}
                                  className="w-20 h-8 px-2 rounded border border-sky-500/25 bg-[#0A1323] text-slate-100 text-[11px]"
                                />
                              )}
                              <button
                                type="button"
                                data-testid={`admin-save-job-${job.id}`}
                                onClick={() => {
                                  setJobs(
                                    adminUpdateJobListing({
                                      jobId: job.id,
                                      title: editTitle,
                                      exactAddressNote: editAddress,
                                      price: can('canManagePrices') ? Number(editPrice) : undefined,
                                      actorUid: accountUid,
                                    })
                                  );
                                  setEditingJobId(null);
                                  onShowToast('Elan mətni və məlumatı yeniləndi');
                                }}
                                className="px-3 h-8 rounded bg-emerald-600 text-white text-[11px] font-extrabold cursor-pointer"
                              >
                                Saxla
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                      );
                    })
                )}
              </div>
            )}

            {jobsSubTab === 'orders' && (
              <div className="space-y-2">
                {orders.length === 0 ? (
                  <p className="text-xs text-slate-400">Market sifarişi yoxdur.</p>
                ) : (
                  orders.map((ord) => (
                    <div
                      key={ord.id}
                      className="p-2.5 rounded-xl wl-cockpit-card flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-white truncate">{ord.storeName}</p>
                        <p className="text-[10.5px] text-slate-400">
                          {ord.workerName} · <strong className="text-emerald-300">{ord.totalAmount} AZN</strong> ·{' '}
                          <span className="text-sky-300 font-semibold">{formatOrderStatusAz(ord.status)}</span>
                        </p>
                      </div>
                      <select
                        value={ord.status}
                        onChange={(e) => {
                          setOrders(
                            adminUpdateMaterialOrderStatus({
                              orderId: ord.id,
                              status: e.target.value as typeof ord.status,
                              actorUid: accountUid,
                            })
                          );
                          onShowToast('Sifariş statusu yeniləndi');
                        }}
                        className="h-8 px-2 rounded-lg border border-sky-500/25 bg-[#0A1323] text-slate-100 text-[11px]"
                      >
                        <option value="requested">Gözləmədə</option>
                        <option value="employer_approved">Təsdiqləndi</option>
                        <option value="dispatched">Yoldadır</option>
                        <option value="delivered">Təhvil verildi</option>
                      </select>
                    </div>
                  ))
                )}
              </div>
            )}

            {jobsSubTab === 'reviews' && (
              <div data-testid="admin-reviews-split-panel" className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      data-testid="admin-reviews-tab-all"
                      onClick={() => setAdminReviewsFilter('all')}
                      className={`!min-w-0 !min-h-7 px-2.5 rounded-lg text-[10.5px] font-extrabold border cursor-pointer ${
                        adminReviewsFilter === 'all'
                          ? 'bg-amber-500 text-slate-950 border-amber-400'
                          : 'bg-slate-900/75 text-slate-300 border-slate-700'
                      }`}
                    >
                      Hamısı ({reviews.length})
                    </button>
                    <button
                      type="button"
                      data-testid="admin-reviews-tab-received"
                      onClick={() => setAdminReviewsFilter('received')}
                      className={`!min-w-0 !min-h-7 px-2.5 rounded-lg text-[10.5px] font-extrabold border cursor-pointer ${
                        adminReviewsFilter === 'received'
                          ? 'bg-emerald-600 text-white border-emerald-400'
                          : 'bg-slate-900/75 text-slate-300 border-slate-700'
                      }`}
                    >
                      Aldığı rəylər — Usta üzrə ({reviews.length})
                    </button>
                    <button
                      type="button"
                      data-testid="admin-reviews-tab-given"
                      onClick={() => setAdminReviewsFilter('given')}
                      className={`!min-w-0 !min-h-7 px-2.5 rounded-lg text-[10.5px] font-extrabold border cursor-pointer ${
                        adminReviewsFilter === 'given'
                          ? 'bg-sky-600 text-white border-sky-400'
                          : 'bg-slate-900/75 text-slate-300 border-slate-700'
                      }`}
                    >
                      Verdiyi rəylər — İşsahibi üzrə ({reviews.length})
                    </button>
                  </div>
                  <AdminInfoHelpButton
                    size="xs"
                    content={ADMIN_ACTION_HELP_META.reviewsSplit}
                  />
                </div>

                {reviews.length === 0 ? (
                  <p className="text-xs text-slate-400">Hələ rəy yoxdur.</p>
                ) : adminReviewsFilter === 'received' ? (
                  reviews.map((rev, i) => (
                    <div
                      key={rev.id || i}
                      className="p-2.5 rounded-xl wl-cockpit-card border-emerald-600/40 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="px-1.5 py-0.5 rounded bg-emerald-950 border border-emerald-600 text-emerald-300 text-[9.5px] font-black">
                            Aldığı rəy
                          </span>
                          <p className="font-bold text-white truncate">
                            Alan (Usta): {rev.workerName} · {rev.stars} ★
                          </p>
                        </div>
                        <p className="text-[10.5px] text-slate-400">
                          Verən (İşsahibi): {rev.employerName} · #{rev.jobNumber}
                        </p>
                        <p className="text-[11px] text-slate-200">{rev.comment || 'Şərh yoxdur'}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleCopy(`${rev.workerName}: ${rev.comment || rev.stars}`)}
                        className="!min-w-0 px-2 py-1 rounded bg-slate-800 text-slate-200 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
                      >
                        <Copy className="w-3 h-3" /> Kopyala
                      </button>
                    </div>
                  ))
                ) : adminReviewsFilter === 'given' ? (
                  reviews.map((rev, i) => (
                    <div
                      key={rev.id || i}
                      className="p-2.5 rounded-xl wl-cockpit-card border-sky-600/40 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="px-1.5 py-0.5 rounded bg-sky-950 border border-sky-600 text-sky-300 text-[9.5px] font-black">
                            Verdiyi rəy
                          </span>
                          <p className="font-bold text-white truncate">
                            Verən (İşsahibi): {rev.employerName} · {rev.stars} ★
                          </p>
                        </div>
                        <p className="text-[10.5px] text-slate-400">
                          Alan (Usta): {rev.workerName} · #{rev.jobNumber}
                        </p>
                        <p className="text-[11px] text-slate-200">{rev.comment || 'Şərh yoxdur'}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleCopy(`${rev.employerName} -> ${rev.workerName}: ${rev.comment || rev.stars}`)}
                        className="!min-w-0 px-2 py-1 rounded bg-slate-800 text-slate-200 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
                      >
                        <Copy className="w-3 h-3" /> Kopyala
                      </button>
                    </div>
                  ))
                ) : (
                  reviews.map((rev, i) => (
                    <div
                      key={rev.id || i}
                      className="p-2.5 rounded-xl wl-cockpit-card flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <p className="font-bold text-white">
                          <span className="text-sky-300">Verən:</span> {rev.employerName} →{' '}
                          <span className="text-emerald-300">Alan:</span> {rev.workerName} ·{' '}
                          <span className="text-amber-300">{rev.stars} ★</span>
                        </p>
                        <p className="text-[11px] text-slate-400">{rev.comment || 'Şərh yoxdur'}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleCopy(`${rev.workerName}: ${rev.comment || rev.stars}`)}
                        className="!min-w-0 px-2 py-1 rounded bg-slate-800 text-slate-200 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
                      >
                        <Copy className="w-3 h-3" /> Kopyala
                      </button>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        )}

        {/* SECTION 5: ADMIN MENU & GOVERNANCE TOOLS (SMARTPHONE APP-GRID + RELOCATED SEARCH & 24H) */}
        {!superAdminView && !activeStaffPanelRole && bottomSection === 'menu' && (
          <div className="relative pt-4">
            <AdminCornerHelp k="subtab_menu_header" className="top-0 left-0" />
            <AdminMenuToolsView
            accountUid={accountUid}
            isSuperAdmin={isSuperAdmin}
            canViewOperators={can('canViewOperators')}
            externalCategory={menuInitialCategory}
            openCategorySignal={menuOpenSignal}
            resetMenuSignal={menuResetSignal}
            onExternalCategoryChange={setMenuInitialCategory}
            alertCount={alertCount}
            onlineOperatorsCount={onlineOperatorsCount}
            layout={activeLayout}
            isEditMode={isLayoutEditMode}
            selectedEditItemId={selectedEditItem?.itemId ?? null}
            draggingItemId={longPressDrag.dragging?.itemId ?? null}
            hoverTarget={longPressDrag.hoverTarget}
            crossPinnedOverviewItems={crossPinnedOverviewItems}
            onSelectEditItem={(itemId, surface, label) =>
              setSelectedEditItem({ itemId, surface, label })
            }
            onTilePointerDown={longPressDrag.handleTilePointerDown}
            onOpenFolder={(folder) => setOpenFolderId(folder.id)}
            shouldSuppressClick={longPressDrag.shouldSuppressClick}
            searchNode={lookupSearchBlock}
            alertsDrawerNode={alertsDrawerBlock}
            recent24hNode={recent24hCardBlock}
            actorName={
              activeSubAdmin?.displayName ||
              auth?.account?.displayName ||
              (isSuperAdmin ? 'Super Admin' : 'Admin')
            }
            config={config}
            can={can}
            users={users}
            onlineUsersCount={users.filter((u) => isOnlineUser(u)).length}
            registeredEmployers={registeredEmployers}
            registeredWorkers={registeredWorkers}
            onlineWorkers={onlineWorkers}
            registeredCouriers={registeredCouriers}
            onlineCouriers={onlineCouriers}
            marketStores={marketStores}
            companies={companies}
            jobs={jobs}
            orders={orders}
            reviews={reviews}
            receipts={receipts}
            wallet={wallet}
            sanctions={sanctions}
            missingReceipts={missingReceipts}
            systemErrors={systemErrors}
            auditsCount={audits.length}
            onOpenSystemSubTab={(sub) => {
              setSystemSubTab(sub);
              selectBottomSection('system');
            }}
            onOpenUsersRole={(role) => {
              setUserRoleFilter(role);
              setUserStateFilter('all');
              selectBottomSection('users');
            }}
            onOpenOperators={
              isSuperAdmin || can('canViewOperators')
                ? () => setSuperAdminView('operators')
                : undefined
            }
            onToggleAlerts={() => setShowAlertsDrawer((v) => !v)}
            onSwitchToUserView={onSwitchToUserView ?? onClose}
            onSignOut={onSignOut}
            onOpenCreateAdmin={isSuperAdmin ? () => setSuperAdminView('create_admin') : undefined}
            onOpenManageAdmins={isSuperAdmin ? () => setSuperAdminView('manage_admins') : undefined}
            onOpenRoleAuthz={() => selectBottomSection('roles')}
            onOpenThemes={() => selectBottomSection('themes')}
            onOpenFinanceReceipts={() => {
              setFinanceSubTab('receipts');
              selectBottomSection('finance');
            }}
            onOpenCancelledJobs={() => {
              setJobsSubTab('listings');
              setJobStatusFilter('cancelled');
              selectBottomSection('jobs');
            }}
            onOpenOrders={() => {
              setJobsSubTab('orders');
              selectBottomSection('jobs');
            }}
            onOpenSystemErrors={() => {
              setStatDetailView('system_errors');
              selectBottomSection('overview');
            }}
            onOpenSuperAdmins={
              isSuperAdmin ? () => setSuperAdminView('manage_admins') : undefined
            }
            onExportReport={() =>
              triggerAuditJsonDownload({
                exportedAtIso: new Date().toISOString(),
                metrics: {
                  usersCount: users.length,
                  jobsCount: jobs.length,
                  ordersCount: orders.length,
                  transactionsCount: wallet.transactions.length,
                  missingReceiptsCount: missingReceipts.length,
                  activeSanctionsCount: activeSanctions.length,
                },
                audits,
              })
            }
            onBeforeConfigChange={pushSystemUndo}
            onConfigUpdated={(next) => {
              setConfig(next);
              refreshAll();
            }}
            onRefresh={refreshAll}
            onShowToast={onShowToast}
          />
          </div>
        )}

        {/* SECTION 5C: YETKİLƏNDİR / VƏZİFƏLƏNDİR (CENTRALIZED ROLE & STAFF PERMISSIONS CENTER) */}
        {!superAdminView && !activeStaffPanelRole && bottomSection === 'roles' && (
          <div className="relative pt-4">
            <AdminCornerHelp k="subtab_roles_header" className="top-0 left-0" />
            <AdminRoleAuthorizationPanel
              actorUid={accountUid}
              onClose={() => setBottomSection('overview')}
              onShowToast={onShowToast}
            />
          </div>
        )}

        {/* SECTION 5D: ADMIN & SUPER ADMIN GLOBAL THEMES CENTER */}
        {!superAdminView && !activeStaffPanelRole && bottomSection === 'themes' && (
          <div className="relative pt-4">
            <AdminCornerHelp k="subtab_themes_header" className="top-0 left-0" />
            <AdminThemesPanel
              actorUid={accountUid}
              onShowToast={onShowToast}
            />
          </div>
        )}

        {/* SECTION 6: SYSTEM GOVERNANCE (SEARCH FILTERS, UNDO, LIVE PREVIEW, SANCTIONS, CMS, LETTERS, OFFICE, AUDIT, SUPER ADMIN) */}
        {!superAdminView && !activeStaffPanelRole && bottomSection === 'system' && (() => {
          const sysQ = systemSearchQuery.trim().toLowerCase();
          const filteredSanctions = sanctions.filter((s) => {
            if (!sysQ) return true;
            return (
              s.targetName.toLowerCase().includes(sysQ) ||
              s.reason.toLowerCase().includes(sysQ) ||
              formatSanctionKindAz(s.kind).toLowerCase().includes(sysQ)
            );
          });
          const filteredLetters = letters.filter((l) => {
            if (!sysQ) return true;
            return l.title.toLowerCase().includes(sysQ) || l.body.toLowerCase().includes(sysQ);
          });
          const auditQ = (auditSearchQuery.trim() || sysQ).toLowerCase();
          const filteredAudits = audits.filter((ev) => {
            if (!auditQ) return true;
            return (
              ev.summary.toLowerCase().includes(auditQ) ||
              ev.actorUid.toLowerCase().includes(auditQ) ||
              ev.action.toLowerCase().includes(auditQ) ||
              (ev.targetId || '').toLowerCase().includes(auditQ) ||
              (ev.id || '').toLowerCase().includes(auditQ) ||
              (ev.entryHash || '').toLowerCase().includes(auditQ) ||
              String(ev.sequence || '').includes(auditQ)
            );
          });
          const auditMatchMissing = auditQ
            ? missingReceipts.filter(
                (m) =>
                  m.entityId.toLowerCase().includes(auditQ) ||
                  m.id.toLowerCase().includes(auditQ) ||
                  m.title.toLowerCase().includes(auditQ)
              )
            : [];
          const auditMatchReceipts = auditQ
            ? receipts.filter(
                (r) =>
                  r.id.toLowerCase().includes(auditQ) ||
                  (r.docNumber || '').toLowerCase().includes(auditQ) ||
                  (r.orderId || '').toLowerCase().includes(auditQ) ||
                  (r.jobId || '').toLowerCase().includes(auditQ) ||
                  String(r.jobNumber || '').includes(auditQ)
              )
            : [];
          const auditMatchErrors = auditQ
            ? systemErrors.filter(
                (e) =>
                  e.id.toLowerCase().includes(auditQ) ||
                  e.title.toLowerCase().includes(auditQ) ||
                  e.details.toLowerCase().includes(auditQ)
              )
            : [];
          return (
          <div className="relative space-y-3 pt-4">
            <AdminCornerHelp k="subtab_system_header" className="top-0 left-0" />
            {/* Global System Search Filter + Undo Bar */}
            <div
              data-testid="admin-system-filter-bar"
              className="p-2.5 rounded-2xl bg-[#111B2E] border-2 border-[#38BDF8] space-y-2"
            >
              <div className="flex items-center gap-1.5">
                <div className="relative flex-1 min-w-0">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    data-testid="admin-system-search-input"
                    value={systemSearchQuery}
                    onChange={(e) => setSystemSearchQuery(e.target.value)}
                    placeholder="Sistem üzrə süzgəc: sanksiya, mətn, məktub, audit..."
                    className="w-full h-8 pl-8 pr-2.5 rounded-xl border border-[#334155] bg-[#0A1323] text-slate-100 text-xs"
                  />
                </div>
                {systemSearchQuery && (
                  <button
                    type="button"
                    onClick={() => setSystemSearchQuery('')}
                    className="!min-w-0 !min-h-8 px-2.5 rounded-xl bg-[#162033] border border-[#334155] text-[10px] font-bold text-slate-200 cursor-pointer"
                  >
                    Təmizlə
                  </button>
                )}
              </div>

              <div
                data-testid="admin-system-undo-bar"
                className="flex items-center justify-between gap-2 pt-1 border-t border-[#293A57]"
              >
                <span className="text-[10px] text-slate-300 truncate">
                  {systemUndoStack.length > 0
                    ? `Son dəyişiklik: ${systemUndoStack[0].label}`
                    : 'Dəyişiklik etdikdə burada bir toxunuşla "Geri Al" aktiv olacaq'}
                </span>
                <div className="relative shrink-0">
                  <button
                    type="button"
                    data-testid="admin-system-undo-btn"
                    disabled={systemUndoStack.length === 0}
                    onClick={handleSystemUndo}
                    className="!min-w-0 !min-h-7 pl-4 pr-2.5 py-1 rounded-lg bg-[#2A220B] border border-[#FACC15] text-yellow-200 text-[10px] font-extrabold inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer shrink-0"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Geri Al (Undo){systemUndoStack.length > 0 ? ` (${systemUndoStack.length})` : ''}</span>
                  </button>
                  <AdminCornerHelp k="sys_undo_btn" className="top-0.5 left-0.5" />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'sanctions', testId: 'admin-tab-sanctions', label: `Sanksiya & Ban (${activeSanctions.length})`, border: '#EF4444' },
                  { id: 'cms', testId: 'admin-tab-cms', label: 'Limitsiz İdarəetmə', border: '#FACC15' },
                  { id: 'letters', testId: 'admin-tab-letters', label: `Məktublar (${letters.length})`, border: '#A855F7' },
                  { id: 'office', testId: 'admin-tab-office', label: 'Ofis & Ayarlar', border: '#10B981' },
                  { id: 'audit', testId: 'admin-tab-audit', label: `Audit (${audits.length})`, border: '#38BDF8' },
                  ...(isSuperAdmin
                    ? [{ id: 'super' as const, testId: 'admin-tab-super', label: `Super Admin · Adminlər (${config.subAdmins.length})`, border: '#F59E0B' }]
                    : []),
                ] as Array<{ id: SystemSubTab; testId: string; label: string; border: string }>
              ).map((st) => {
                const helpKeyMap: Record<SystemSubTab, AdminCornerHelpKey> = {
                  sanctions: 'sys_tab_sanctions',
                  cms: 'sys_tab_cms',
                  letters: 'sys_tab_letters',
                  office: 'sys_tab_office',
                  audit: 'sys_tab_audit',
                  super: 'sys_tab_super',
                };
                return (
                  <div key={st.id} className="relative">
                    <button
                      type="button"
                      data-testid={st.testId}
                      onClick={() => setSystemSubTab(st.id)}
                      className="!min-w-0 pl-4 pr-2.5 py-1.5 rounded-lg text-[10.5px] font-extrabold border cursor-pointer"
                      style={{
                        backgroundColor: systemSubTab === st.id ? '#162033' : '#0E1729',
                        borderColor: systemSubTab === st.id ? st.border : '#293A57',
                        color: systemSubTab === st.id ? '#F8FAFC' : '#94A3B8',
                      }}
                    >
                      {st.label}
                    </button>
                    <AdminCornerHelp k={helpKeyMap[st.id]} className="top-0.5 left-0.5" />
                  </div>
                );
              })}
            </div>

            {systemSubTab === 'sanctions' && (
              <div data-testid="admin-sanctions-panel" className="space-y-2">
                <div className="wl-cockpit-subcard px-2.5 py-1.5 rounded-xl flex items-center justify-between gap-2 text-[10px]">
                  <span className="text-rose-200 font-bold">
                    Sanksiya & Ban ({filteredSanctions.length}) · Məhdudiyyətləri buradan izləyin və qaldırın
                  </span>
                </div>
                {filteredSanctions.length === 0 ? (
                  <div className="p-3 rounded-xl wl-cockpit-card flex items-center justify-between gap-2 text-xs text-slate-300">
                    <span>Uyğun sanksiya və ya blok qeydi tapılmadı.</span>
                    <button
                      type="button"
                      onClick={() => selectBottomSection('users')}
                      className="wl-btn-glass-sky !min-w-0 !min-h-7 px-2.5 py-0.5 rounded-lg text-[10px] font-bold text-sky-200 shrink-0 cursor-pointer"
                    >
                      Üzvlərə keç →
                    </button>
                  </div>
                ) : (
                  filteredSanctions.map((s) => (
                    <div
                      key={s.id}
                      className="p-2.5 rounded-xl wl-cockpit-card flex items-center justify-between gap-2 text-[11px]"
                    >
                      <div className="min-w-0">
                        <p className="font-extrabold text-white">
                          {s.targetName} · {formatSanctionKindAz(s.kind)} ({s.durationLabel}) ·{' '}
                          <span className={s.active ? 'text-rose-300' : 'text-emerald-300'}>
                            {s.active ? 'Aktivdir' : 'Ləğv edilib'}
                          </span>
                        </p>
                        <p className="text-slate-400 truncate">
                          Səbəb: {s.reason} · {new Date(s.createdAtIso).toLocaleString()}
                        </p>
                      </div>
                      {s.active && (
                        <button
                          type="button"
                          onClick={() => {
                            adminLiftUserSanction(s.id, actorUid);
                            refreshAll();
                            onShowToast('Blok/ban qaldırıldı');
                          }}
                          className="wl-btn-glass-emerald !min-w-0 px-2 py-1 rounded text-emerald-200 text-[10px] font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer"
                        >
                          <ShieldCheck className="w-3 h-3" /> Qaldır
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}

            {systemSubTab === 'cms' && (
              <AdminUnlimitedControlCenter
                accountUid={accountUid}
                config={config}
                canEditTexts={can('canEditTexts')}
                canManageGovernance={isSuperAdmin || can('canReorderSections')}
                externalSearchQuery={systemSearchQuery}
                onBeforeConfigChange={pushSystemUndo}
                onConfigUpdated={(next) => {
                  setConfig(next);
                  refreshAll();
                }}
                onShowToast={onShowToast}
              />
            )}

            {systemSubTab === 'letters' && (
              <div data-testid="admin-letters-panel" className="space-y-3">
                {!can('canSendExecutiveLetters') ? (
                  <p className="text-xs text-amber-400 font-bold">
                    <Lock className="w-3.5 h-3.5 inline mr-1" />
                    Məktub göndərmə səlahiyyəti Super Admin tərəfindən bağlanıb.
                  </p>
                ) : (
                  <div className="p-3 rounded-xl wl-cockpit-card space-y-2">
                    <p className="text-xs font-extrabold text-white">
                      İdarə Heyəti Məktubu / Təklifi Göndər (Çatlardan ayrı)
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      <select
                        value={letterKind}
                        onChange={(e) => setLetterKind(e.target.value as ExecutiveLetter['kind'])}
                        className="h-9 px-2 rounded-lg border border-sky-500/25 bg-[#0A1323] text-slate-100 text-xs"
                      >
                        <option value="letter">Rəsmi Məktub</option>
                        <option value="offer">Xüsusi Təklif</option>
                        <option value="warning">Xəbərdarlıq</option>
                      </select>
                      <select
                        value={letterScope}
                        onChange={(e) =>
                          setLetterScope(e.target.value as ExecutiveLetter['targetScope'])
                        }
                        className="h-9 px-2 rounded-lg border border-sky-500/25 bg-[#0A1323] text-slate-100 text-xs"
                      >
                        <option value="all">Bütün istifadəçilər</option>
                        <option value="role">Konkret rol üzrə</option>
                        <option value="user">Konkret istifadəçi (UID)</option>
                      </select>
                    </div>
                    {letterScope === 'role' && (
                      <select
                        value={letterTargetRole}
                        onChange={(e) => setLetterTargetRole(e.target.value)}
                        className="w-full h-9 px-2 rounded-lg border border-sky-500/25 bg-[#0A1323] text-slate-100 text-xs"
                      >
                        <option value="employer">İşsahibi</option>
                        <option value="worker">Usta</option>
                        <option value="market">Market</option>
                        <option value="delivery">Kuryer</option>
                        <option value="company">Şirkətlər</option>
                      </select>
                    )}
                    {letterScope === 'user' && (
                      <input
                        type="text"
                        value={letterTargetUid}
                        onChange={(e) => setLetterTargetUid(e.target.value)}
                        placeholder="İstifadəçi UID"
                        className="w-full h-9 px-3 rounded-lg border border-sky-500/25 bg-[#0A1323] text-slate-100 text-xs"
                      />
                    )}
                    <input
                      type="text"
                      data-testid="admin-letter-title-input"
                      value={letterTitle}
                      onChange={(e) => setLetterTitle(e.target.value)}
                      placeholder="Məktub / təklif başlığı"
                      className="w-full h-9 px-3 rounded-lg border border-sky-500/25 bg-[#0A1323] text-slate-100 text-xs"
                    />
                    <textarea
                      data-testid="admin-letter-body-input"
                      value={letterBody}
                      onChange={(e) => setLetterBody(e.target.value)}
                      rows={3}
                      placeholder="Məktubun mətni..."
                      className="w-full p-2.5 rounded-lg border border-sky-500/25 bg-[#0A1323] text-slate-100 text-xs"
                    />
                    <button
                      type="button"
                      data-testid="admin-letter-send-btn"
                      onClick={handleSendLetter}
                      className="min-h-9 px-3 rounded-lg bg-indigo-600 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Göndər</span>
                    </button>
                  </div>
                )}

                {filteredLetters.length === 0 ? (
                  <div className="p-3 rounded-xl wl-cockpit-subcard text-xs text-slate-400">
                    Uyğun İdarə Heyəti məktubu və ya xüsusi təklif tapılmadı.
                  </div>
                ) : (
                  filteredLetters.map((l) => (
                    <div
                      key={l.id}
                      className="p-2.5 rounded-xl wl-cockpit-card flex items-start justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-white truncate">{l.title}</p>
                        <p className="text-[10.5px] text-slate-400 truncate">{l.body}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          deleteExecutiveLetter(l.id, accountUid);
                          setLetters(loadExecutiveLetters());
                        }}
                        className="wl-btn-glass-rose !min-w-0 p-1 rounded text-rose-200 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            )}

            {systemSubTab === 'office' && (
              <div className="space-y-2.5">
                <div className="wl-cockpit-card p-3 rounded-xl space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-extrabold text-white">
                    <Building2 className="w-4 h-4 text-amber-400" />
                    <span>Şirkətin Ofis Ünvanı və Əlaqə Nömrəsi</span>
                  </div>
                  <input
                    type="text"
                    data-testid="admin-office-address-input"
                    value={officeAddress}
                    onChange={(e) => setOfficeAddress(e.target.value)}
                    disabled={!can('canEditCompanyOffice')}
                    placeholder="Şirkət ofis ünvanı (məs: Bakı, Nizami küç. 45)"
                    className="w-full h-9 px-3 rounded-lg border border-sky-500/25 bg-[#0A1323] text-slate-100 text-xs disabled:opacity-50"
                  />
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        data-testid="admin-office-phone-input"
                        value={officePhone}
                        onChange={(e) => setOfficePhone(e.target.value)}
                        disabled={!can('canEditCompanyOffice')}
                        placeholder="+994 XX XXX XX XX"
                        className="w-full h-9 pl-8 pr-3 rounded-lg border border-sky-500/25 bg-[#0A1323] text-slate-100 text-xs disabled:opacity-50"
                      />
                    </div>
                    <button
                      type="button"
                      data-testid="admin-save-office-btn"
                      disabled={!can('canEditCompanyOffice')}
                      onClick={handleSaveOffice}
                      className="min-h-9 px-3 rounded-lg bg-emerald-600 text-white text-xs font-extrabold disabled:opacity-50 cursor-pointer"
                    >
                      Yadda saxla
                    </button>
                  </div>
                </div>
                <div className="p-3 rounded-xl wl-cockpit-card space-y-2">
                  <p className="text-xs font-extrabold text-white">Sistem Parametrləri</p>
                  <input
                    type="text"
                    value={freeNotice}
                    onChange={(e) => setFreeNotice(e.target.value)}
                    placeholder="Abunəlik / sistem bildirişi"
                    className="w-full h-9 px-3 rounded-lg border border-sky-500/25 bg-[#0A1323] text-slate-100 text-xs"
                  />
                  <div className="flex gap-2">
                    <input
                      type="text"
                      data-testid="admin-office-banner-input"
                      value={maintenanceBanner}
                      onChange={(e) => setMaintenanceBanner(e.target.value)}
                      placeholder="Ümumi elan/baxım banneri (boş = gizli)"
                      className="flex-1 h-9 px-3 rounded-lg border border-sky-500/25 bg-[#0A1323] text-slate-100 text-xs"
                    />
                    <input
                      type="number"
                      value={maxRadius}
                      onChange={(e) => setMaxRadius(e.target.value)}
                      className="w-20 h-9 px-2 rounded-lg border border-sky-500/25 bg-[#0A1323] text-slate-100 text-xs"
                    />
                    <button
                      type="button"
                      data-testid="admin-office-apply-settings-btn"
                      onClick={handleSaveSystemSettings}
                      className="min-h-9 px-3 rounded-lg bg-amber-500 text-slate-950 text-xs font-extrabold cursor-pointer"
                    >
                      Tətbiq et
                    </button>
                  </div>
                </div>

                {/* Live Preview inside Ofis & Ayarlar */}
                <div
                  data-testid="admin-office-live-preview"
                  className="p-2.5 rounded-xl bg-[#111B2E] border-2 border-[#06B6D4] space-y-1.5 text-[10.5px]"
                >
                  <p className="text-[10px] font-black uppercase text-cyan-300 inline-flex items-center gap-1.5">
                    <Eye className="w-3.5 h-3.5" /> Canlı Önizləmə (İstifadəçi Ekranı)
                  </p>
                  <div className="rounded-lg bg-[#0B1220] border border-[#293A57] p-2 space-y-1">
                    <p className="text-slate-200 truncate">
                      <strong>Banner:</strong> {maintenanceBanner.trim() || 'Gizlidir (Normal rejim)'}
                    </p>
                    <p className="text-slate-300 truncate">
                      <strong>Bildiriş:</strong> {freeNotice || '—'} · <strong>Radius:</strong> {maxRadius} km
                    </p>
                    <p className="text-slate-400 truncate">
                      <strong>Ofis:</strong> {officeAddress || '—'} · {officePhone || '—'}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {systemSubTab === 'audit' && (
              <div className="space-y-2.5">
                {!can('canViewAudit') ? (
                  <p className="text-xs text-amber-400 font-bold">
                    <Lock className="w-3.5 h-3.5 inline mr-1" />
                    Audit jurnalı Super Admin tərəfindən bağlanıb.
                  </p>
                ) : (
                  <>
                    <div className="grid grid-cols-3 gap-1.5 text-center">
                      <div className="p-2 rounded-xl wl-cockpit-subcard">
                        <p className="font-mono text-xs font-black text-white">{filteredAudits.length}</p>
                        <p className="text-[9.5px] text-slate-400">Audit Qeydi</p>
                      </div>
                      <div className="p-2 rounded-xl wl-cockpit-subcard">
                        <p className={`text-[11px] font-black ${chain.valid ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {chain.valid ? 'Tam Qorunub ✓' : 'Pozulma ⚠'}
                        </p>
                        <p className="text-[9.5px] text-slate-400">Zəncir Tamlığı</p>
                      </div>
                      <div className="p-2 rounded-xl wl-cockpit-subcard">
                        <p className="font-mono text-[10.5px] font-bold text-sky-300 truncate">
                          {filteredAudits[0] ? new Date(filteredAudits[0].timestampIso).toLocaleTimeString() : '—'}
                        </p>
                        <p className="text-[9.5px] text-slate-400">Son Əməliyyat</p>
                      </div>
                    </div>
                    <div className="relative rounded-xl bg-[#0B1526] border border-sky-500/45 p-2.5 pl-4 space-y-2">
                      <AdminCornerHelp k="audit_search" className="top-1.5 left-1.5" />
                      <div className="flex flex-wrap items-center gap-2">
                        <div className="relative flex-1 min-w-[200px]">
                          <Search className="w-3.5 h-3.5 text-sky-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            data-testid="admin-audit-search-input"
                            value={auditSearchQuery}
                            onChange={(e) => setAuditSearchQuery(e.target.value)}
                            placeholder="Audit axtarışı: qaimə kodu, seriya nömrəsi, elan #, xəta ID yapışdırın..."
                            className="w-full h-8 pl-8 pr-3 rounded-lg bg-[#07101C] border border-slate-700 focus:border-sky-400 text-xs font-mono text-white placeholder:text-slate-500 outline-none"
                          />
                        </div>
                        {auditSearchQuery && (
                          <button
                            type="button"
                            onClick={() => setAuditSearchQuery('')}
                            className="!min-w-0 h-8 px-2.5 rounded-lg bg-slate-800 border border-slate-600 text-slate-200 text-[10px] font-bold cursor-pointer"
                          >
                            Təmizlə
                          </button>
                        )}
                      </div>
                      {(auditMatchMissing.length > 0 || auditMatchReceipts.length > 0 || auditMatchErrors.length > 0) && (
                        <div data-testid="admin-audit-linked-matches" className="space-y-1 pt-1 border-t border-slate-800">
                          {auditMatchMissing.map((m) => (
                            <div key={m.id} className="p-2 rounded-lg bg-rose-950/50 border border-rose-500/50 flex flex-wrap items-center justify-between gap-2 text-[10.5px]">
                              <span className="text-rose-200 font-bold">
                                Çatışmayan Qaimə: {m.title} (<code className="text-amber-300 font-mono">{m.entityId}</code>)
                              </span>
                              <button
                                type="button"
                                onClick={() => handleFixMissing(m)}
                                className="!min-w-0 px-2 py-0.5 rounded bg-amber-500 text-slate-950 font-black cursor-pointer"
                              >
                                Qaiməni Bərpa Et
                              </button>
                            </div>
                          ))}
                          {auditMatchReceipts.map((r) => (
                            <div key={r.id} className="p-2 rounded-lg bg-emerald-950/40 border border-emerald-500/40 flex flex-wrap items-center justify-between gap-2 text-[10.5px]">
                              <span className="text-emerald-200 font-bold">
                                Rəsmi Sənəd: {r.docNumber || r.id} ({r.title})
                              </span>
                              <button
                                type="button"
                                onClick={() => setInspectorTarget({ kind: 'receipt', doc: r })}
                                className="!min-w-0 px-2 py-0.5 rounded bg-emerald-600 text-white font-bold cursor-pointer"
                              >
                                Aç
                              </button>
                            </div>
                          ))}
                          {auditMatchErrors.map((e) => (
                            <div key={e.id} className="p-2 rounded-lg bg-amber-950/40 border border-amber-500/40 flex flex-wrap items-center justify-between gap-2 text-[10.5px]">
                              <span className="text-amber-200 font-bold">
                                Sistem Xətası: {e.title} (<code className="font-mono">{e.id}</code>) · {e.resolved ? 'Həll edilib ✓' : 'Açıq'}
                              </span>
                              {!e.resolved && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSystemErrors(resolveSystemError({ errorId: e.id, actorUid: accountUid }));
                                    onShowToast('Sistem xətası həll edildi');
                                  }}
                                  className="!min-w-0 px-2 py-0.5 rounded bg-emerald-600 text-white font-bold cursor-pointer"
                                >
                                  Həll et
                                </button>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10.5px] font-bold text-slate-300">
                        Bütün sistem və admin hərəkətləri xronoloji izlənir
                      </span>
                      <button
                        type="button"
                        data-testid="admin-export-audit-btn"
                        onClick={() => {
                          triggerAuditJsonDownload({
                            exportedAtIso: new Date().toISOString(),
                            users,
                            jobs,
                            orders,
                            companies,
                            receipts,
                            missingReceipts,
                            sanctions,
                            walletTransactions: wallet.transactions,
                            audits,
                          });
                          onShowToast('Tam sistem hesabatı JSON olaraq endirildi');
                        }}
                        className="wl-btn-glass-emerald !min-w-0 min-h-8 px-2.5 rounded-lg text-emerald-100 text-[10.5px] font-extrabold inline-flex items-center gap-1 cursor-pointer shrink-0"
                      >
                        <Download className="w-3.5 h-3.5" /> Tam Rapor Endir (JSON)
                      </button>
                    </div>
                    <div className="space-y-1.5 max-h-80 overflow-y-auto">
                      {filteredAudits.map((ev) => (
                        <div
                          key={ev.id}
                          className="p-2 rounded-lg wl-cockpit-card text-[10.5px] flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <p className="font-bold text-slate-200 truncate">{ev.summary}</p>
                            <p className="font-mono text-slate-400 truncate">
                              Kod: <span className="text-amber-300">{ev.targetId || ev.id}</span> · {ev.actorUid} · {ev.action} · {new Date(ev.timestampIso).toLocaleString()}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => void handleCopy(ev.targetId || ev.id)}
                            className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 text-[9.5px] shrink-0 cursor-pointer"
                          >
                            Kodu Kopyala
                          </button>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}

            {systemSubTab === 'super' && isSuperAdmin && (
              <div data-testid="superadmin-permissions-panel">
                <SuperAdminManageAdminsView
                  accountUid={accountUid}
                  config={config}
                  audits={audits}
                  sanctions={sanctions}
                  onOpenCreateAdmin={() => setSuperAdminView('create_admin')}
                  onRefresh={refreshAll}
                  onShowToast={onShowToast}
                />
              </div>
            )}
          </div>
          );
        })()}

        {/* SECTION 7: ADMIN & SUPER ADMIN DEDICATED PROFILE TAB (RIGHT OF SİSTEM) */}
        {!superAdminView &&
          !activeStaffPanelRole &&
          bottomSection === 'profile' &&
          (() => {
            const adminBadgeRole = isSuperAdmin
              ? 'SUPER ADMIN'
              : activeSubAdmin
                ? 'ALT ADMİN'
                : 'ADMİN';
            const adminDisplayName =
              activeSubAdmin?.displayName ||
              auth?.account?.displayName ||
              (isSuperAdmin ? 'Super Admin' : 'Admin');
            const adminLogin =
              activeSubAdmin?.login || (isSuperAdmin ? '*superadmin*' : '*admin*');
            const adminIdCode = auth?.account?.userIdCode || '--------';
            const adminPhone = (auth?.contactPhone || '').includes('@')
              ? ''
              : auth?.contactPhone || '';
            const adminEmail = (auth?.email || '').includes('@') ? auth?.email || '' : '';
            const myAudits = audits.filter(
              (ev) =>
                ev.actorUid === accountUid ||
                (activeSubAdmin &&
                  (ev.actorUid.includes(activeSubAdmin.login) ||
                    ev.summary.includes(activeSubAdmin.login)))
            );
            const mySanctionsCount = sanctions.filter((s) => s.actorUid === accountUid).length;
            const myLettersCount = letters.filter(
              (l) => l.senderRole === (isSuperAdmin ? 'super_admin' : 'admin')
            ).length;

            return (
              <div data-testid="admin-profile-section" className="space-y-3">
                {/* 1. Identity Card */}
                <div
                  data-testid="admin-profile-identity-card"
                  className="p-3.5 rounded-2xl wl-cockpit-card border-purple-500/45 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <AvatarBadge
                        name={adminDisplayName}
                        avatarUrl={auth?.account?.avatarUrl}
                        verified
                        sizeClassName="w-11 h-11 rounded-2xl"
                        toneClassName="bg-amber-500/20 border-amber-500/50 text-amber-300"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <h3 className="text-sm font-black text-white truncate">
                            {adminDisplayName}
                          </h3>
                          <span className="px-2 py-0.5 rounded-full bg-amber-500 text-slate-950 text-[9.5px] font-black shrink-0">
                            {adminBadgeRole}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 mt-1">
                          <span className="px-2 py-0.5 rounded-md bg-slate-900/90 border border-sky-500/30 font-mono text-[10px] text-amber-300">
                            Loqin: {adminLogin}
                          </span>
                          <span className="px-2 py-0.5 rounded-md bg-emerald-950/80 border border-emerald-500/45 text-[10px] font-bold text-emerald-300">
                            Status: Aktiv ✓
                          </span>
                        </div>
                      </div>
                    </div>

                    {auth && (
                      <button
                        type="button"
                        data-testid="admin-profile-edit-btn"
                        onClick={() => {
                          if (!isEditingAdminProfile) {
                            setAdminNameDraft(adminDisplayName);
                            setAdminPhoneDraft(adminPhone);
                            setAdminEmailDraft(adminEmail);
                          }
                          setIsEditingAdminProfile((v) => !v);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
                      >
                        <Edit3 className="w-3 h-3" />
                        <span>{isEditingAdminProfile ? 'Bağla' : 'Redaktə'}</span>
                      </button>
                    )}
                  </div>

                  {!isEditingAdminProfile ? (
                    <div className="space-y-1.5 text-[11px]">
                      <div className="px-2.5 py-1.5 rounded-xl wl-cockpit-subcard flex items-center justify-between gap-2">
                        <span className="text-slate-400 font-bold">8-Rəqəmli ID</span>
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono font-extrabold text-white">{adminIdCode}</span>
                          {adminIdCode !== '--------' && (
                            <button
                              type="button"
                              onClick={async () => {
                                if (await copyTextToClipboard(adminIdCode)) {
                                  setCopiedOwnId(true);
                                  window.setTimeout(() => setCopiedOwnId(false), 1500);
                                  onShowToast(`ID kopyalandı: ${adminIdCode}`);
                                }
                              }}
                              className="p-1 rounded bg-slate-800 text-slate-300 cursor-pointer"
                              aria-label="ID kopyala"
                            >
                              {copiedOwnId ? (
                                <Check className="w-3 h-3 text-emerald-400" />
                              ) : (
                                <Copy className="w-3 h-3" />
                              )}
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="px-2.5 py-1.5 rounded-xl wl-cockpit-subcard flex items-center justify-between gap-2">
                        <span className="text-slate-400 font-bold inline-flex items-center gap-1">
                          <Phone className="w-3 h-3" /> Mobil nömrə
                        </span>
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono font-bold text-slate-200">
                            {adminPhone || 'Qeyd edilməyib'}
                          </span>
                          {!adminPhone && auth && (
                            <button
                              type="button"
                              onClick={() => {
                                setAdminNameDraft(adminDisplayName);
                                setAdminPhoneDraft(adminPhone);
                                setAdminEmailDraft(adminEmail);
                                setIsEditingAdminProfile(true);
                              }}
                              className="wl-btn-glass-sky !min-w-0 !min-h-6 px-2 py-0.5 rounded text-[9.5px] font-bold text-sky-200 cursor-pointer"
                            >
                              Əlavə et
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="px-2.5 py-1.5 rounded-xl wl-cockpit-subcard flex items-center justify-between gap-2">
                        <span className="text-slate-400 font-bold inline-flex items-center gap-1">
                          <Mail className="w-3 h-3 text-teal-400" /> Gmail / E-poçt
                        </span>
                        <div className="flex items-center gap-1.5">
                          <span className="font-semibold text-slate-200 break-all">
                            {adminEmail || 'Qeyd edilməyib'}
                          </span>
                          {!adminEmail && auth && (
                            <button
                              type="button"
                              onClick={() => {
                                setAdminNameDraft(adminDisplayName);
                                setAdminPhoneDraft(adminPhone);
                                setAdminEmailDraft(adminEmail);
                                setIsEditingAdminProfile(true);
                              }}
                              className="wl-btn-glass-sky !min-w-0 !min-h-6 px-2 py-0.5 rounded text-[9.5px] font-bold text-sky-200 cursor-pointer"
                            >
                              Əlavə et
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="px-2.5 py-1.5 rounded-xl wl-cockpit-subcard flex items-center justify-between gap-2">
                        <span className="text-slate-400 font-bold">Audit İmzası & Qorunma</span>
                        <span className="font-bold text-emerald-400">
                          {chain.valid ? 'Tam Təsdiqli ✓' : 'Yoxlanılır'} · Öz hesabı qorunur
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2 pt-1 border-t border-slate-800">
                      <input
                        type="text"
                        data-testid="admin-profile-name-input"
                        value={adminNameDraft}
                        onChange={(e) => setAdminNameDraft(e.target.value)}
                        placeholder="Ad və Soyad"
                        className="w-full h-9 px-3 rounded-lg border border-sky-500/25 bg-[#0A1323] text-slate-100 text-xs"
                      />
                      <input
                        type="text"
                        data-testid="admin-profile-phone-input"
                        value={adminPhoneDraft}
                        onChange={(e) => setAdminPhoneDraft(e.target.value)}
                        placeholder="+994 XX XXX XX XX"
                        className="w-full h-9 px-3 rounded-lg border border-sky-500/25 bg-[#0A1323] text-slate-100 text-xs font-mono"
                      />
                      <input
                        type="email"
                        data-testid="admin-profile-email-input"
                        value={adminEmailDraft}
                        onChange={(e) => setAdminEmailDraft(e.target.value)}
                        placeholder="admin@worklife.az"
                        className="w-full h-9 px-3 rounded-lg border border-sky-500/25 bg-[#0A1323] text-slate-100 text-xs"
                      />
                      <button
                        type="button"
                        data-testid="admin-profile-save-btn"
                        onClick={() => {
                          if (!auth) return;
                          const res = auth.updateProfileInfo({
                            displayName: adminNameDraft || adminDisplayName,
                            phone: adminPhoneDraft,
                            email: adminEmailDraft,
                          });
                          if (!res.ok) {
                            onShowToast(res.error || 'Yadda saxlanmadı');
                            return;
                          }
                          setIsEditingAdminProfile(false);
                          onShowToast('Admin profil məlumatları yeniləndi');
                        }}
                        className="w-full min-h-9 rounded-xl bg-emerald-600 text-white text-xs font-extrabold cursor-pointer"
                      >
                        Məlumatları Yadda Saxla
                      </button>
                    </div>
                  )}
                </div>

                {/* 2. Personal Activity Statistics (Clickable Drill-Downs) */}
                <div
                  data-testid="admin-profile-activity-card"
                  className="p-3 rounded-2xl wl-cockpit-card space-y-2"
                >
                  <p className="text-xs font-extrabold text-sky-300">
                    Şəxsi Fəaliyyət Statistikası (Keçid üçün toxunun)
                  </p>
                  <div className="grid grid-cols-3 gap-1.5 text-center">
                    <button
                      type="button"
                      data-testid="admin-profile-stat-audit"
                      onClick={() => {
                        setSystemSubTab('audit');
                        selectBottomSection('system');
                      }}
                      className="!min-w-0 p-2 rounded-xl wl-cockpit-subcard hover:border-sky-400/60 flex flex-col items-center cursor-pointer"
                    >
                      <span className="font-mono text-sm font-black text-white">{myAudits.length}</span>
                      <span className="text-[10px] text-slate-300">Əməliyyatım →</span>
                    </button>
                    <button
                      type="button"
                      data-testid="admin-profile-stat-sanctions"
                      onClick={() => {
                        setSystemSubTab('sanctions');
                        selectBottomSection('system');
                      }}
                      className="!min-w-0 p-2 rounded-xl wl-cockpit-subcard hover:border-amber-400/60 flex flex-col items-center cursor-pointer"
                    >
                      <span className="font-mono text-sm font-black text-amber-400">
                        {mySanctionsCount}
                      </span>
                      <span className="text-[10px] text-slate-300">Sanksiyalar →</span>
                    </button>
                    <button
                      type="button"
                      data-testid="admin-profile-stat-letters"
                      onClick={() => {
                        setSystemSubTab('letters');
                        selectBottomSection('system');
                      }}
                      className="!min-w-0 p-2 rounded-xl wl-cockpit-subcard hover:border-indigo-400/60 flex flex-col items-center cursor-pointer"
                    >
                      <span className="font-mono text-sm font-black text-indigo-400">
                        {myLettersCount}
                      </span>
                      <span className="text-[10px] text-slate-300">Məktublar →</span>
                    </button>
                  </div>
                  {myAudits.slice(0, 4).map((ev) => (
                    <p key={ev.id} className="text-[10px] font-mono text-slate-400 truncate">
                      • {ev.summary} ({new Date(ev.timestampIso).toLocaleTimeString()})
                    </p>
                  ))}
                </div>

                {/* 3. Active Permissions (Interactive Guide Cards + Açıq / Bağlı Toggles) */}
                <div
                  data-testid="admin-profile-permissions-card"
                  className="p-3 rounded-2xl wl-cockpit-card space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-extrabold text-emerald-300 inline-flex items-center gap-1.5">
                      <HelpCircle className="w-3.5 h-3.5" /> Aktiv Səlahiyyətlərim &amp; Təlimat
                    </p>
                    <span className="text-[9px] text-slate-400">
                      İzah &amp; keçid üçün karta toxunun
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {ALL_ADMIN_PERMISSION_LABELS.map(({ key, label }) => {
                      const effectiveAllowed = activeSubAdmin
                        ? Boolean(activeSubAdmin.permissions[key])
                        : Boolean(config.adminPermissions[key]);
                      const guide = ADMIN_PERMISSION_GUIDES[key];
                      const isExpanded = expandedPermKey === key;
                      return (
                        <div
                          key={key}
                          className="rounded-xl bg-[#0E1729] border-2 p-2 space-y-1.5 text-[10.5px]"
                          style={{ borderColor: isExpanded ? guide.borderHex : '#293A57' }}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <button
                              type="button"
                              data-testid={`admin-profile-perm-info-${key}`}
                              onClick={() =>
                                setExpandedPermKey((prev) => (prev === key ? null : key))
                              }
                              className="!min-w-0 flex-1 text-left font-bold text-slate-200 hover:text-white inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <HelpCircle
                                className="w-3.5 h-3.5 shrink-0"
                                style={{ color: guide.borderHex }}
                              />
                              <span className="truncate">{label}</span>
                            </button>
                            <button
                              type="button"
                              data-testid={`admin-profile-perm-toggle-${key}`}
                              onClick={() => {
                                const nextEnabled = !effectiveAllowed;
                                pushSystemUndo(`İcazə (${label})`, config);
                                const nextCfg = activeSubAdmin
                                  ? updateSubAdminPermission({
                                      adminId: activeSubAdmin.id,
                                      key,
                                      enabled: nextEnabled,
                                      actorUid: accountUid,
                                    })
                                  : toggleAdminPermissionBySuperAdmin({
                                      key,
                                      enabled: nextEnabled,
                                      actorUid: accountUid,
                                    });
                                setConfig(nextCfg);
                                refreshAll();
                                onShowToast(`${label}: ${nextEnabled ? 'Açıq' : 'Bağlı'}`);
                              }}
                              className={`!min-w-0 !min-h-7 px-2.5 rounded-lg border text-[10px] font-extrabold shrink-0 cursor-pointer transition-colors ${
                                effectiveAllowed
                                  ? 'bg-[#0E2A2F] border-[#10B981] text-emerald-300'
                                  : 'bg-[#2A121B] border-[#EF4444] text-rose-300'
                              }`}
                            >
                              {effectiveAllowed ? 'Açıq' : 'Bağlı'}
                            </button>
                          </div>

                          {isExpanded && (
                            <div
                              data-testid={`admin-profile-perm-guide-${key}`}
                              className="p-2 rounded-lg bg-[#0B1220] border border-[#293A57] space-y-1.5 text-[10px]"
                            >
                              <p className="text-slate-200">
                                <strong className="text-sky-300">Nə edir:</strong> {guide.whatItDoes}
                              </p>
                              <p className={effectiveAllowed ? 'text-emerald-300' : 'text-rose-300'}>
                                <strong>Sistemə təsiri ({effectiveAllowed ? 'Açıq' : 'Bağlı'}):</strong>{' '}
                                {effectiveAllowed ? guide.whenEnabled : guide.whenDisabled}
                              </p>
                              <p className="text-amber-200">
                                <strong>Əyani nümunə:</strong> {guide.example}
                              </p>
                              <button
                                type="button"
                                data-testid={`admin-profile-perm-goto-${key}`}
                                onClick={() => {
                                  if (guide.targetSection === 'operators') {
                                    setSuperAdminView('operators');
                                    return;
                                  }
                                  if (guide.targetSection === 'tasks') {
                                    selectBottomSection('menu');
                                    return;
                                  }
                                  if (guide.targetSection === 'system' && guide.targetSystemSubTab) {
                                    setSystemSubTab(guide.targetSystemSubTab);
                                  }
                                  selectBottomSection(guide.targetSection);
                                }}
                                className="!min-w-0 !min-h-7 w-full px-2.5 py-1 rounded-lg bg-[#162033] border text-white text-[10px] font-extrabold cursor-pointer"
                                style={{ borderColor: guide.borderHex }}
                              >
                                {guide.targetLabel}
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* 4. Security & Navigation */}
                <div
                  data-testid="admin-profile-actions-card"
                  className="p-3 rounded-2xl wl-cockpit-card space-y-2"
                >
                  {auth && (
                    <button
                      type="button"
                      onClick={() => setShowAdminPwdBox((v) => !v)}
                      className="w-full min-h-9 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <KeyRound className="w-3.5 h-3.5 text-amber-400" />
                      <span>Şifrəni yenilə</span>
                    </button>
                  )}

                  {showAdminPwdBox && auth && (
                    <div className="space-y-1.5 p-2 rounded-xl wl-cockpit-subcard">
                      <input
                        type="password"
                        value={adminCurPwd}
                        onChange={(e) => setAdminCurPwd(e.target.value)}
                        placeholder="Hazırkı şifrə"
                        className="w-full h-8 px-2.5 rounded-lg border border-slate-700 bg-slate-900 text-slate-100 text-xs"
                      />
                      <input
                        type="password"
                        value={adminNewPwd}
                        onChange={(e) => setAdminNewPwd(e.target.value)}
                        placeholder="Yeni şifrə (ən azı 4 simvol)"
                        className="w-full h-8 px-2.5 rounded-lg border border-slate-700 bg-slate-900 text-slate-100 text-xs"
                      />
                      {adminPwdFeedback && (
                        <p className="text-[10.5px] text-amber-300">{adminPwdFeedback}</p>
                      )}
                      <button
                        type="button"
                        onClick={async () => {
                          const r = await auth.changePassword(adminCurPwd, adminNewPwd);
                          if (!r.ok) {
                            setAdminPwdFeedback(r.error || 'Yenilənmədi');
                          } else {
                            setAdminPwdFeedback('Şifrə yeniləndi');
                            setAdminCurPwd('');
                            setAdminNewPwd('');
                          }
                        }}
                        className="w-full min-h-8 rounded-lg bg-amber-500 text-slate-950 text-xs font-extrabold cursor-pointer"
                      >
                        Təsdiqlə
                      </button>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={onSwitchToUserView ?? onClose}
                      className="min-h-10 px-3 rounded-xl bg-teal-700 hover:bg-teal-600 text-white text-xs font-extrabold cursor-pointer"
                    >
                      Tətbiqə Bax
                    </button>
                    {onSignOut && (
                      <button
                        type="button"
                        onClick={onSignOut}
                        className="min-h-10 px-3 rounded-xl bg-rose-950 border border-rose-800 text-rose-200 text-xs font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5" /> Çıxış
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })()}
        </div>
      </div>

      {openFolder && (
        <AdminFolderModal
          folder={openFolder}
          childrenItems={openFolderChildren}
          isEditMode={isLayoutEditMode}
          locked={activeLayout.locked}
          onClose={() => setOpenFolderId(null)}
          onUpdateMeta={(patch) => {
            if (isLayoutEditMode) {
              mutateDraftLayout((prev) => updateFolderMeta(prev, openFolder.id, patch));
            } else {
              const updated = updateFolderMeta(savedLayout, openFolder.id, patch);
              setSavedLayout(saveAdminLayout(accountUid, updated));
            }
            onShowToast('Qovluq tənzimləmələri yeniləndi');
          }}
          onExtractItem={(itemId) => {
            if (isLayoutEditMode) {
              mutateDraftLayout((prev) => {
                const next = extractFromFolder(prev, openFolder.id, itemId);
                if (!next.folders.some((f) => f.id === openFolder.id)) {
                  setOpenFolderId(null);
                }
                return next;
              });
            }
            onShowToast('İkon qovluqdan çıxarıldı');
          }}
          onDissolveFolder={() => {
            if (isLayoutEditMode) {
              mutateDraftLayout((prev) => dissolveFolder(prev, openFolder.id));
            }
            setOpenFolderId(null);
            onShowToast('Qovluq dağıdıldı');
          }}
        />
      )}

      {longPressDrag.dragging && (
        <div
          data-testid="admin-layout-drag-ghost"
          className="fixed z-[90] pointer-events-none px-3 py-1.5 rounded-xl bg-[#2A220B] border-2 border-[#FACC15] text-yellow-200 text-[10.5px] font-black flex items-center gap-1.5"
          style={{
            left: Math.max(8, longPressDrag.dragging.pointerX - 60),
            top: Math.max(8, longPressDrag.dragging.pointerY - 44),
          }}
        >
          <span>{longPressDrag.dragging.label}</span>
          <span className="text-[9px] text-amber-300">
            {longPressDrag.hoverTarget?.mode === 'folder'
              ? '· 📁 Qovluq aç'
              : longPressDrag.hoverTarget?.mode === 'dock_overview'
                ? '· ↪ Əsas-a at'
                : longPressDrag.hoverTarget?.mode === 'dock_menu'
                  ? '· ↪ Menyu-ya at'
                  : longPressDrag.hoverTarget?.mode === 'dock_hide'
                    ? '· 👁 Gizlət'
                    : '· ↔ Yer açılır'}
          </span>
        </div>
      )}

      {inspectorTarget && (
        <AdminInspectorModal
          target={inspectorTarget}
          actorUid={accountUid}
          actorAccountType={accountType}
          canManageUsers={can('canManageUsers')}
          canDeleteUsers={can('canDeleteUsers')}
          canViewChats={can('canViewChats')}
          canSendLetters={can('canSendExecutiveLetters')}
          jobs={jobs}
          orders={orders}
          receipts={receipts}
          transactions={wallet.transactions}
          reviews={reviews}
          missingReceipts={missingReceipts}
          onComposeLetterToUser={(uid) => {
            setLetterScope('user');
            setLetterTargetUid(uid);
            setSystemSubTab('letters');
            selectBottomSection('system');
          }}
          onRefresh={refreshAll}
          onClose={() => setInspectorTarget(null)}
          onShowToast={onShowToast}
        />
      )}

      {/* FULL-SCREEN COMMAND PORTALS (Operator, Marketing & Security SOC Panels) */}
      {(activeStaffPanelRole === 'operator_dispatch_tech' ||
        activeStaffPanelRole === 'marketing_analytics' ||
        activeStaffPanelRole === 'security_cyber') && (
        <div
          data-testid="admin-staff-panel-overlay"
          className="fixed inset-0 z-[65] bg-[#060B15]"
        >
          <div className="fixed top-0 left-0 right-0 h-7 z-[75] bg-[#07101C] border-b border-slate-800/90 px-2 flex items-center justify-between">
            <div className="relative inline-flex items-center">
              <button
                type="button"
                data-testid="admin-staff-panel-back-btn"
                onClick={() => setActiveStaffPanelRole(null)}
                title="Admin Panelinə Qayıt"
                className="!min-w-0 !min-h-0 h-5 pl-4 pr-2 rounded-full bg-amber-500/95 hover:bg-amber-400 text-slate-950 text-[9px] font-black border border-amber-200/80 inline-flex items-center gap-1 cursor-pointer leading-none"
              >
                <ArrowLeft className="w-2.5 h-2.5 shrink-0" />
                <span>Admin</span>
              </button>
              <AdminCornerHelp k="back_to_admin" className="top-1 left-1" />
            </div>
            <span className="text-[9.5px] font-bold text-slate-400 truncate pr-1">
              {STAFF_ROLE_TEMPLATES[activeStaffPanelRole].title}
            </span>
          </div>
          <StaffRolePortalView
            staffAccount={resolveStaffAccountForRole(activeStaffPanelRole)}
            isPreviewMode
            onOpenAdminOverview={() => {
              setActiveStaffPanelRole(null);
              setSuperAdminView(null);
              setBottomSection('overview');
            }}
            onExitPreview={() => setActiveStaffPanelRole(null)}
            onClose={() => setActiveStaffPanelRole(null)}
            onShowToast={onShowToast}
          />
        </div>
      )}
      <AdminErrorDiagnosticsModal
        report={activeDiagnostic}
        onClose={() => setActiveDiagnostic(null)}
        onShowToast={onShowToast}
      />
    </div>
  );

  if (standalone) {
    return body;
  }

  return (
    <div
      data-testid="admin-fullscreen-overlay"
      role="dialog"
      aria-modal="true"
      aria-label={isSuperAdmin ? 'Super Admin İdarəetmə Paneli' : 'Admin İdarəetmə Paneli'}
      className="wl-admin-cockpit fixed inset-0 z-50 w-full h-full bg-[#060B15] text-slate-100 overflow-hidden p-2 flex flex-col"
    >
      {body}
    </div>
  );
}
