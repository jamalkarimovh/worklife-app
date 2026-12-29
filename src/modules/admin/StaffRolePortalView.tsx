import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowLeftRight,
  Ban,
  BarChart3,
  BriefcaseBusiness,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  Download,
  FileText,
  Gavel,
  Headphones,
  Landmark,
  LogOut,
  Megaphone,
  Plus,
  RefreshCw,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Trash2,
  Truck,
  UserCheck,
  Users,
  Wrench,
} from 'lucide-react';
import { readAuditEvents, verifyAuditChain } from '../../core/security.ts';
import { getLiveTelemetrySnapshot } from '../../services/liveTelemetry.ts';
import {
  DirectorExecutiveProHelper,
  DisputeEvidenceProHelper,
  FinanceAccountingProHelper,
  HrWorkforceProHelper,
  ModerationTrustProHelper,
  PartnerKycProHelper,
} from './StaffRoleProHelpers.tsx';
import {
  adminApplyUserSanction,
  adminDeleteJobListing,
  adminLiftUserSanction,
  adminReissueMissingReceipt,
  adminUpdateCourierCalloutStatus,
  appendSupportMessage,
  clearResolvedSystemErrors,
  createMarketingCampaign,
  deleteCompanyEntity,
  findMissingReceiptsDiagnostics,
  incrementStaffHandledCount,
  loadAdminConfig,
  loadAllMarketStores,
  loadAllWorkerReviews,
  loadCompanyEntities,
  loadCourierCallouts,
  loadDisputeResolutions,
  loadJobs,
  loadKycRecords,
  loadMarketOrders,
  loadMarketingCampaigns,
  loadMarketPromotions,
  getBoardExecutiveLetters,
  loadStaffAccounts,
  loadStaffExchangeItems,
  loadSupportMessages,
  loadSystemErrors,
  loadUserSanctions,
  loadWallet,
  loadWorkLifeDocuments,
  recordDisputeResolution,
  resolveSystemError,
  sendExecutiveLetter,
  STAFF_MODULE_DEFS,
  STAFF_PERMISSION_META,
  STAFF_ROLE_TEMPLATES,
  toggleMaintenanceBanner,
  updateKycRecord,
  upsertCompanyEntity,
  upsertStaffAccount,
  type DisputeResolutionRecord,
  type StaffMemberAccount,
  type StaffRoleId,
} from '../../services/worklifeStore.ts';
import { SectionCloseButton } from '../../shared/components/SectionCloseButton.tsx';
import { downloadDailyAdminReportPdf, downloadReceiptAsPdf } from '../../shared/utils/pdfExport.ts';
import { loadOnlinePresenceMap, loadRegisteredUserDirectory } from '../auth/AuthContext.tsx';
import { formatCalloutStatusAz, formatJobStatusAz, formatPortalLabelAz } from './adminLabels.ts';
import {
  AdminErrorDiagnosticsModal,
  buildMissingReceiptDiagnostic,
  buildSystemErrorDiagnostic,
  type ErrorDiagnosticReport,
} from './AdminErrorDiagnosticsModal.tsx';
import { AdminInfoHelpButton } from './AdminInfoHelpButton.tsx';
import { HrSuitePanel } from './HrSuitePanel.tsx';
import { MarketingAnalyticsPortalView } from './MarketingAnalyticsPortalView.tsx';
import { OperatorDispatchPortalView } from './OperatorDispatchPortalView.tsx';
import { SecurityDefensePortalView } from './SecurityDefensePortalView.tsx';
import { StaffExchangeHubPanel } from './StaffExchangeHubPanel.tsx';
import {
  ADMIN_ACTION_HELP_META,
  STAFF_MODULE_HELP_META,
  STAFF_PERMISSION_HELP_META,
  STAFF_ROLE_HELP_META,
} from './staffHelpCatalog.ts';
import { StaffModuleIcon, StaffPermissionIcon, StaffRoleIcon } from './StaffRoleIcons.tsx';

interface StaffRolePortalViewProps {
  staffAccount: StaffMemberAccount;
  isPreviewMode?: boolean;
  onOpenAdminOverview?: () => void;
  onExitPreview?: () => void;
  onClose?: () => void;
  onSignOut?: () => void;
  onShowToast: (msg: string) => void;
}

const QUICK_SUPPORT_REPLIES = [
  'Salam, WorkLife dəstək xətti. Necə kömək edə bilərəm?',
  'Müraciətiniz qəbul edildi, nəzarət altındadır.',
  'Kuryer yönləndirildi, zəhmət olmasa xəritədən izləyin.',
];

const SHIFT_OPTIONS = ['09:00–18:00', '10:00–19:00', '12:00–21:00', '21:00–06:00', 'Tam Nəzarət'];

const DISPUTE_DECISIONS: Array<{ id: DisputeResolutionRecord['decision']; label: string }> = [
  { id: 'settled', label: 'Qarşılıqlı razılaşma' },
  { id: 'employer_favor', label: 'İşsahibi xeyrinə' },
  { id: 'worker_favor', label: 'Usta xeyrinə' },
  { id: 'warning_issued', label: 'Rəsmi xəbərdarlıq' },
];

function triggerJsonExport(prefix: string, payload: Record<string, unknown>): void {
  if (typeof window === 'undefined' || typeof URL === 'undefined') return;
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${prefix}-${Date.now()}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function StaffRolePortalView({
  staffAccount,
  isPreviewMode = false,
  onOpenAdminOverview,
  onExitPreview,
  onClose,
  onSignOut,
  onShowToast,
}: StaffRolePortalViewProps) {
  if (staffAccount.roleId === 'operator_dispatch_tech') {
    return (
      <OperatorDispatchPortalView
        staffAccount={staffAccount}
        isPreviewMode={isPreviewMode}
        onExitPreview={onExitPreview}
        onClose={onClose}
        onSignOut={onSignOut}
        onShowToast={onShowToast}
      />
    );
  }
  if (staffAccount.roleId === 'marketing_analytics') {
    return (
      <MarketingAnalyticsPortalView
        staffAccount={staffAccount}
        isPreviewMode={isPreviewMode}
        onExitPreview={onExitPreview}
        onClose={onClose}
        onSignOut={onSignOut}
        onShowToast={onShowToast}
      />
    );
  }
  if (staffAccount.roleId === 'security_cyber') {
    return (
      <SecurityDefensePortalView
        staffAccount={staffAccount}
        isPreviewMode={isPreviewMode}
        onOpenAdminOverview={onOpenAdminOverview}
        onExitPreview={onExitPreview}
        onClose={onClose}
        onSignOut={onSignOut}
        onShowToast={onShowToast}
      />
    );
  }
  return (
    <StandardStaffRolePortalView
      staffAccount={staffAccount}
      isPreviewMode={isPreviewMode}
      onExitPreview={onExitPreview}
      onClose={onClose}
      onSignOut={onSignOut}
      onShowToast={onShowToast}
    />
  );
}

function StandardStaffRolePortalView({
  staffAccount,
  isPreviewMode = false,
  onExitPreview,
  onClose,
  onSignOut,
  onShowToast,
}: StaffRolePortalViewProps) {
  const [refreshTick, setRefreshTick] = useState(0);
  const [supportReply, setSupportReply] = useState('');
  const [dispatchQuery, setDispatchQuery] = useState('');
  const [maintDraft, setMaintDraft] = useState(
    () => loadAdminConfig().systemSettings.maintenanceBanner || 'Sistemdə texniki yoxlama aparılır.'
  );
  const [kycFilter, setKycFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [kycNote, setKycNote] = useState('');
  const [partnerName, setPartnerName] = useState('');
  const [partnerVoen, setPartnerVoen] = useState('');
  const [partnerAddress, setPartnerAddress] = useState('');
  const [partnerPhone, setPartnerPhone] = useState('');
  const [partnerQuery, setPartnerQuery] = useState('');
  const [campaignTitle, setCampaignTitle] = useState('');
  const [campaignBody, setCampaignBody] = useState('');
  const [campaignTargetRole, setCampaignTargetRole] = useState('all');
  const [campaignCity, setCampaignCity] = useState('Bakı');
  const [financeQuery, setFinanceQuery] = useState('');
  const [moderationQuery, setModerationQuery] = useState('');
  const [disputeNote, setDisputeNote] = useState('');
  const [disputeDecision, setDisputeDecision] =
    useState<DisputeResolutionRecord['decision']>('settled');
  const [disputeTargetId, setDisputeTargetId] = useState('');
  const [hrRoleFilter, setHrRoleFilter] = useState<'all' | StaffRoleId>('all');
  const [hrNoteDrafts, setHrNoteDrafts] = useState<Record<string, string>>({});
  const [directiveTitle, setDirectiveTitle] = useState('');
  const [directiveBody, setDirectiveBody] = useState('');
  const [directiveScope, setDirectiveScope] = useState<string>('all_board');
  const [activeDiagnostic, setActiveDiagnostic] = useState<ErrorDiagnosticReport | null>(null);

  const bump = () => setRefreshTick((t) => t + 1);
  void refreshTick;

  const tpl = STAFF_ROLE_TEMPLATES[staffAccount.roleId];
  const roleHelp = STAFF_ROLE_HELP_META[staffAccount.roleId];
  const perms = staffAccount.permissions;

  const authorizedModules = useMemo(() => {
    const defMap = new Map(STAFF_MODULE_DEFS.map((m) => [m.id, m]));
    const hiddenSet = new Set(staffAccount.hiddenModules);
    return staffAccount.moduleOrder
      .map((id) => defMap.get(id))
      .filter((m): m is NonNullable<typeof m> =>
        Boolean(m && perms[m.requiredPerm] && !hiddenSet.has(m.id))
      );
  }, [perms, staffAccount.hiddenModules, staffAccount.moduleOrder]);

  const [selectedTab, setSelectedTab] = useState<string>('first');
  const validTabIds = [...authorizedModules.map((m) => m.id), 'exchange', 'profile'];
  const activeTab =
    selectedTab !== 'first' && validTabIds.includes(selectedTab)
      ? selectedTab
      : authorizedModules[0]?.id ?? 'profile';

  const users = loadRegisteredUserDirectory();
  const presenceMap = loadOnlinePresenceMap();
  const jobs = loadJobs();
  const orders = loadMarketOrders();
  const callouts = loadCourierCallouts();
  const supportMsgs = loadSupportMessages();
  const systemErrors = loadSystemErrors();
  const unresolvedErrors = systemErrors.filter((e) => !e.resolved);
  const wallet = loadWallet();
  const missingReceipts = findMissingReceiptsDiagnostics(wallet.transactions);
  const receipts = loadWorkLifeDocuments();
  const stores = loadAllMarketStores();
  const companies = loadCompanyEntities();
  const reviews = loadAllWorkerReviews();
  const sanctions = loadUserSanctions();
  const activeSanctions = sanctions.filter((s) => s.active);
  const kycMap = loadKycRecords();
  const campaigns = loadMarketingCampaigns();
  const marketPromos = loadMarketPromotions();
  const disputes = loadDisputeResolutions();
  const allStaff = loadStaffAccounts();
  const exchangeInboxCount = loadStaffExchangeItems().filter(
    (i) => i.toRole === staffAccount.roleId || i.toRole === 'all_roles'
  ).length;
  const onlineUsersCount = users.filter((u) => presenceMap[u.uid]?.online).length;
  const openJobsCount = jobs.filter((j) => j.status === 'open').length;
  const assignedJobsCount = jobs.filter((j) => j.status === 'assigned').length;
  const completedJobsCount = jobs.filter((j) => j.status === 'completed').length;
  const cancelledJobsCount = jobs.filter((j) => j.status === 'cancelled').length;
  const lowStarReviews = reviews.filter((r) => r.stars <= 2);
  const telemetry = getLiveTelemetrySnapshot({
    onlineUsersCount,
    registeredUsersCount: users.length,
    activeOpsCount: openJobsCount + assignedJobsCount + callouts.length,
    unresolvedErrorsCount: unresolvedErrors.length,
    missingReceiptsCount: missingReceipts.length,
  });
  const audits = perms.viewAuditLogs ? readAuditEvents().slice(0, 25) : [];
  const adminCfg = loadAdminConfig();
  const isMaintOn = Boolean(adminCfg.systemSettings.maintenanceBanner?.trim());
  const actorUid = `staff_${staffAccount.id}`;
  const countEnabledPerms = STAFF_PERMISSION_META.filter((p) => perms[p.key]).length;
  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((s, r) => s + r.stars, 0) / reviews.length).toFixed(1)
      : '5.0';

  const approvedKycCount = users.filter((u) => kycMap[u.uid]?.status === 'approved').length;
  const pendingKycCount = users.filter((u) => !kycMap[u.uid] || kycMap[u.uid]?.status === 'pending').length;

  const roleKpis: Array<{ label: string; value: string; borderHex: string; textClass: string }> =
    (() => {
      switch (staffAccount.roleId) {
        case 'security_cyber':
          return [
            { label: 'Ping / CPU', value: `${telemetry.pingMs} ms · ${telemetry.cpuPercent}%`, borderHex: '#22D3EE', textClass: 'text-cyan-300' },
            { label: 'Aktiv Cihaz', value: String(telemetry.connectedDevices.length), borderHex: '#38BDF8', textClass: 'text-sky-300' },
            { label: 'Açıq Xəta', value: String(unresolvedErrors.length), borderHex: '#EF4444', textClass: 'text-rose-300' },
            { label: 'Audit Qeyd', value: String(audits.length), borderHex: '#10B981', textClass: 'text-emerald-300' },
          ];
        case 'operator_dispatch_tech':
          return [
            { label: 'Dəstək Mesajları', value: String(supportMsgs.length), borderHex: '#38BDF8', textClass: 'text-sky-300' },
            { label: 'Aktiv Çağırış', value: String(callouts.length), borderHex: '#06B6D4', textClass: 'text-cyan-300' },
            { label: 'Ping / CPU', value: `${telemetry.pingMs} ms · ${telemetry.cpuPercent}%`, borderHex: '#10B981', textClass: 'text-emerald-300' },
            { label: 'Açıq Xəta', value: String(unresolvedErrors.length), borderHex: '#EF4444', textClass: 'text-rose-300' },
          ];
        case 'partner_kyc':
          return [
            { label: 'Gözləyən KYC', value: String(pendingKycCount), borderHex: '#F97316', textClass: 'text-orange-300' },
            { label: 'Təsdiqli Profillər', value: String(approvedKycCount), borderHex: '#10B981', textClass: 'text-emerald-300' },
            { label: 'Market Sayı', value: String(stores.length), borderHex: '#F59E0B', textClass: 'text-amber-300' },
            { label: 'Şirkət / Obyekt', value: String(companies.length), borderHex: '#38BDF8', textClass: 'text-sky-300' },
          ];
        case 'marketing_analytics':
          return [
            { label: 'Ümumi Üzv / Onlayn', value: `${users.length} / ${onlineUsersCount}`, borderHex: '#EC4899', textClass: 'text-pink-300' },
            { label: 'Kampaniyalar', value: String(campaigns.length), borderHex: '#D946EF', textClass: 'text-fuchsia-300' },
            { label: 'Tamamlanan İş', value: String(completedJobsCount), borderHex: '#10B981', textClass: 'text-emerald-300' },
            { label: 'Orta Reytinq', value: `${avgRating} ★`, borderHex: '#FACC15', textClass: 'text-amber-300' },
          ];
        case 'hr_manager':
          return [
            { label: 'Ümumi Heyət', value: String(allStaff.length), borderHex: '#14B8A6', textClass: 'text-teal-300' },
            { label: 'Aktiv Əməkdaş', value: String(allStaff.filter((s) => s.status === 'active').length), borderHex: '#10B981', textClass: 'text-emerald-300' },
            { label: 'Dayandırılan', value: String(allStaff.filter((s) => s.status === 'suspended').length), borderHex: '#EF4444', textClass: 'text-rose-300' },
            { label: 'Ümumi İcra', value: String(allStaff.reduce((s, x) => s + x.handledCount, 0)), borderHex: '#FACC15', textClass: 'text-amber-300' },
          ];
        case 'director':
          return [
            { label: 'Üzv / Onlayn', value: `${users.length} / ${onlineUsersCount}`, borderHex: '#38BDF8', textClass: 'text-sky-300' },
            { label: 'Aktiv / Bitən Elan', value: `${openJobsCount + assignedJobsCount} / ${completedJobsCount}`, borderHex: '#10B981', textClass: 'text-emerald-300' },
            { label: 'Aktiv Heyət', value: `${allStaff.filter((s) => s.status === 'active').length}/${allStaff.length}`, borderHex: '#FACC15', textClass: 'text-amber-300' },
            { label: 'Açıq Risk', value: String(unresolvedErrors.length + missingReceipts.length), borderHex: '#EF4444', textClass: 'text-rose-300' },
          ];
        case 'finance_accounting':
          return [
            { label: 'Əməliyyatlar', value: String(wallet.transactions.length), borderHex: '#10B981', textClass: 'text-emerald-300' },
            { label: 'Rəsmi Çeklər', value: String(receipts.length), borderHex: '#38BDF8', textClass: 'text-sky-300' },
            { label: 'Çatışmayan Qaimə', value: String(missingReceipts.length), borderHex: '#EF4444', textClass: 'text-rose-300' },
            { label: 'Sifariş Sayı', value: String(orders.length), borderHex: '#FACC15', textClass: 'text-amber-300' },
          ];
        case 'moderation_safety':
          return [
            { label: 'Yoxlanan Elan', value: String(jobs.length), borderHex: '#38BDF8', textClass: 'text-sky-300' },
            { label: 'Aşağı Rəylər', value: String(lowStarReviews.length), borderHex: '#F97316', textClass: 'text-orange-300' },
            { label: 'Aktiv Sanksiya', value: String(activeSanctions.length), borderHex: '#EF4444', textClass: 'text-rose-300' },
            { label: 'İcralarım', value: String(staffAccount.handledCount), borderHex: '#10B981', textClass: 'text-emerald-300' },
          ];
        case 'dispute_legal':
          return [
            { label: 'Arbitraj Qərarları', value: String(disputes.length), borderHex: '#A855F7', textClass: 'text-purple-300' },
            { label: 'Aşağı Rəy Şikayət', value: String(lowStarReviews.length), borderHex: '#F97316', textClass: 'text-orange-300' },
            { label: 'Ləğv Edilən İş', value: String(cancelledJobsCount), borderHex: '#EF4444', textClass: 'text-rose-300' },
            { label: 'Audit Qeydləri', value: String(audits.length), borderHex: '#38BDF8', textClass: 'text-sky-300' },
          ];
      }
    })();

  const handleClosePortal = () => {
    if (isPreviewMode && onExitPreview) {
      onExitPreview();
      return;
    }
    if (onClose) {
      onClose();
      return;
    }
    if (onSignOut) {
      onSignOut();
    }
  };

  const handleDownloadPdf = () => {
    downloadDailyAdminReportPdf({
      dateLabel: new Date().toLocaleDateString('az-AZ'),
      generatedBy: staffAccount.fullName,
      totalUsers: users.length,
      onlineUsers: onlineUsersCount,
      employersCount: users.length,
      workersCount: users.filter((u) => (u.ownedPortals ?? [u.activePortal]).includes('worker')).length,
      onlineWorkersCount: onlineUsersCount,
      couriersCount: users.filter((u) => (u.ownedPortals ?? [u.activePortal]).includes('delivery')).length,
      onlineCouriersCount: 0,
      openJobsCount,
      assignedJobsCount,
      completedJobsCount,
      ordersCount: orders.length,
      receiptsCount: receipts.length,
      missingReceiptsCount: missingReceipts.length,
      walletTurnoverAzn: Number(
        wallet.transactions.reduce((s, t) => s + Math.abs(t.amount || 0), 0).toFixed(2)
      ),
      activeSanctionsCount: activeSanctions.length,
      systemErrorsCount: unresolvedErrors.length,
      auditsCount: audits.length,
    });
    onShowToast('PDF hesabat endirildi');
  };

  const handleDownloadJson = () => {
    triggerJsonExport('worklife-analytics', {
      exportedAtIso: new Date().toISOString(),
      exportedBy: staffAccount.fullName,
      usersCount: users.length,
      onlineUsersCount,
      portalCounts,
      jobs: {
        total: jobs.length,
        open: openJobsCount,
        assigned: assignedJobsCount,
        completed: completedJobsCount,
        cancelled: cancelledJobsCount,
      },
      avgRating: Number(avgRating),
      campaignsCount: campaigns.length,
    });
    onShowToast('Analitik JSON hesabat endirildi');
  };

  const portalCounts: Record<string, number> = {
    employer: users.filter((u) => (u.ownedPortals ?? [u.activePortal]).includes('employer')).length,
    worker: users.filter((u) => (u.ownedPortals ?? [u.activePortal]).includes('worker')).length,
    market: users.filter((u) => (u.ownedPortals ?? [u.activePortal]).includes('market')).length,
    delivery: users.filter((u) => (u.ownedPortals ?? [u.activePortal]).includes('delivery')).length,
  };

  const filteredKycUsers = users.filter((u) => {
    const st = kycMap[u.uid]?.status ?? 'pending';
    return kycFilter === 'all' ? true : st === kycFilter;
  });

  const filteredCallouts = callouts.filter((c) => {
    const q = dispatchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      c.courierName.toLowerCase().includes(q) ||
      c.courierPlate.toLowerCase().includes(q) ||
      c.storeName.toLowerCase().includes(q)
    );
  });

  const filteredModerationJobs = jobs.filter((j) => {
    const q = moderationQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      j.title.toLowerCase().includes(q) ||
      j.employerName.toLowerCase().includes(q) ||
      String(j.jobNumber).includes(q)
    );
  });

  const filteredStaffHr = allStaff.filter((s) =>
    hrRoleFilter === 'all' ? true : s.roleId === hrRoleFilter
  );

  const filteredTransactions = wallet.transactions.filter((tx) => {
    const q = financeQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      tx.title.toLowerCase().includes(q) ||
      (tx.bankName || '').toLowerCase().includes(q) ||
      (tx.receiptDocNumber || '').toLowerCase().includes(q)
    );
  });

  const getModuleBadgeCount = (modId: string): number | null => {
    switch (modId) {
      case 'support_chats':
        return supportMsgs.length;
      case 'dispatch':
        return callouts.length;
      case 'telemetry':
        return unresolvedErrors.length;
      case 'kyc':
        return pendingKycCount;
      case 'partners':
        return stores.length + companies.length;
      case 'campaigns':
        return campaigns.length;
      case 'finance':
        return missingReceipts.length;
      case 'moderation':
        return jobs.length;
      case 'disputes':
        return lowStarReviews.length + disputes.length;
      case 'hr':
        return allStaff.length;
      default:
        return null;
    }
  };

  return (
    <div
      data-testid="staff-role-portal"
      data-staff-role={staffAccount.roleId}
      className="wl-admin-cockpit min-h-full w-full max-w-[1600px] mx-auto overflow-x-hidden flex flex-col bg-[#060B15] text-slate-100 p-2 lg:p-5 space-y-3"
    >
      {/* Top Role Header */}
      <header
        className="rounded-2xl bg-[#0B1220] border-2 p-3 lg:p-4 space-y-3"
        style={{ borderColor: tpl.accentHex }}
      >
        <div className="flex flex-wrap items-start justify-between gap-2.5">
          <div className="flex items-start gap-2.5 min-w-0">
            <div
              className="w-11 h-11 rounded-xl border-2 flex items-center justify-center shrink-0"
              style={{
                borderColor: tpl.accentHex,
                color: tpl.accentHex,
                backgroundColor: '#111B2E',
              }}
            >
              <StaffRoleIcon roleId={staffAccount.roleId} className="w-5 h-5" />
            </div>
            <div className="min-w-0 space-y-0.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className="px-2 py-0.5 rounded-lg bg-[#162033] border text-[9.5px] font-black uppercase tracking-wide"
                  style={{ borderColor: tpl.accentHex, color: tpl.accentHex }}
                >
                  {tpl.deptName}
                </span>
                <span className="px-1.5 py-0.5 rounded bg-[#0E2A2F] border border-[#10B981] text-emerald-300 text-[9px] font-extrabold">
                  ● Aktiv Portal
                </span>
                <span className="px-1.5 py-0.5 rounded bg-[#162033] border border-[#334155] font-mono text-[9px] text-slate-300">
                  {staffAccount.login}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <h1 className="font-display text-sm sm:text-base font-black text-white leading-snug">
                  {tpl.title}
                </h1>
                <AdminInfoHelpButton
                  testId="staff-portal-role-help-btn"
                  size="xs"
                  content={roleHelp}
                />
              </div>
              <p className="text-[11px] text-slate-300 truncate">
                Hesab: <strong className="text-white">{staffAccount.fullName}</strong> · Növbə:{' '}
                {staffAccount.shiftLabel || tpl.defaultShift} · İcazə: {countEnabledPerms}/20
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {isPreviewMode && onExitPreview && (
              <button
                type="button"
                data-testid="staff-portal-exit-preview-btn"
                onClick={onExitPreview}
                className="!min-w-0 !min-h-8 px-2.5 py-1 rounded-xl bg-[#10233D] border border-[#38BDF8] text-sky-200 text-[10px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Geri</span>
              </button>
            )}
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                data-testid="staff-portal-refresh-btn"
                aria-label="Yenilə"
                onClick={() => {
                  bump();
                  onShowToast('Şöbə məlumatları yeniləndi');
                }}
                className="!min-w-0 !min-h-8 px-2 py-1 rounded-xl bg-[#0E2A2F] border border-[#10B981] text-emerald-200 text-[10px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
              <AdminInfoHelpButton size="xs" content={ADMIN_ACTION_HELP_META.refresh} />
            </div>
            {onSignOut && !isPreviewMode && (
              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  data-testid="staff-portal-signout-btn"
                  onClick={onSignOut}
                  className="!min-w-0 !min-h-8 px-2.5 py-1 rounded-xl bg-[#2A121B] border border-[#EF4444] text-rose-200 text-[10px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Çıxış</span>
                </button>
                <AdminInfoHelpButton size="xs" content={ADMIN_ACTION_HELP_META.signOut} />
              </div>
            )}
            <SectionCloseButton
              testId="staff-portal-close-x-btn"
              variant="dark"
              label="Portaldan çıx / bağla"
              onClick={handleClosePortal}
            />
          </div>
        </div>

        {perms.viewOverviewKpis && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 pt-2 border-t border-[#1E293B]">
            {roleKpis.map((kpi) => {
              const isErrKpi =
                kpi.label.includes('Xəta') ||
                kpi.label.includes('Risk') ||
                kpi.label.includes('Çatışmayan');
              if (isErrKpi) {
                return (
                  <button
                    key={kpi.label}
                    type="button"
                    onClick={() => {
                      if (unresolvedErrors[0]) {
                        setActiveDiagnostic(
                          buildSystemErrorDiagnostic(unresolvedErrors[0], {
                            actions: [
                              {
                                label: 'Həll edildi',
                                tone: 'emerald',
                                onClick: () => {
                                  resolveSystemError({ errorId: unresolvedErrors[0].id, actorUid });
                                  incrementStaffHandledCount(staffAccount.id);
                                  bump();
                                  onShowToast('Xəta həll edildi');
                                },
                              },
                            ],
                          })
                        );
                      } else if (missingReceipts[0]) {
                        setActiveDiagnostic(
                          buildMissingReceiptDiagnostic(missingReceipts[0], {
                            actions: perms.reissueReceipts
                              ? [
                                  {
                                    label: 'Qaiməni Bərpa Et',
                                    tone: 'amber',
                                    onClick: () => {
                                      adminReissueMissingReceipt({
                                        entityType: missingReceipts[0].entityType,
                                        entityId: missingReceipts[0].entityId,
                                        actorUid,
                                      });
                                      incrementStaffHandledCount(staffAccount.id);
                                      bump();
                                      onShowToast('Qaimə bərpa edildi');
                                    },
                                  },
                                ]
                              : undefined,
                          })
                        );
                      } else {
                        setActiveDiagnostic({
                          id: `kpi_clean_${kpi.label}`,
                          title: `${kpi.label}: ${kpi.value}`,
                          source: tpl.shortTitle,
                          severity: 'info',
                          whatHappened: 'Hazırda heç bir açıq sistem xətası və ya çatışmayan qaimə yoxdur.',
                          rootCause: 'Bütün əməliyyatlar və sənədlər sinxrondur.',
                          remediationSteps: ['Əlavə tədbir tələb olunmur.'],
                        });
                      }
                    }}
                    className="text-left rounded-xl bg-[#111B2E] border px-2.5 py-2 cursor-pointer hover:brightness-110 transition-all"
                    style={{ borderColor: kpi.borderHex }}
                  >
                    <p className="text-[9.5px] text-slate-400 truncate">{kpi.label}</p>
                    <p className={`font-mono text-sm font-black ${kpi.textClass}`}>{kpi.value}</p>
                  </button>
                );
              }
              return (
                <div
                  key={kpi.label}
                  className="rounded-xl bg-[#111B2E] border px-2.5 py-2"
                  style={{ borderColor: kpi.borderHex }}
                >
                  <p className="text-[9.5px] text-slate-400 truncate">{kpi.label}</p>
                  <p className={`font-mono text-sm font-black ${kpi.textClass}`}>{kpi.value}</p>
                </div>
              );
            })}
          </div>
        )}
      </header>

      {/* Main Split Body: Vertical Sidebar on Tablet/Desktop + Module Workspace */}
      <div className="flex-1 min-w-0 grid grid-cols-1 md:grid-cols-[220px_minmax(0,1fr)] lg:grid-cols-[248px_minmax(0,1fr)] gap-3 items-start">
        <nav
          data-testid="staff-portal-tabs"
          aria-label="Şöbə bölmələri"
          className="flex md:flex-col items-stretch gap-1.5 overflow-x-auto md:overflow-visible wl-hide-scrollbar pb-0.5 touch-pan-x md:rounded-2xl md:bg-[#0B1220] md:border md:border-[#26354F] md:p-2"
        >
          {authorizedModules.map((mod) => {
            const isActive = activeTab === mod.id;
            const badgeCount = getModuleBadgeCount(mod.id);
            return (
              <div
                key={mod.id}
                style={{
                  borderColor: isActive ? mod.accentHex : '#293A57',
                  backgroundColor: isActive ? '#162033' : '#0E1729',
                }}
                className="shrink-0 rounded-xl border-2 px-2 py-1.5 flex items-center gap-1.5"
              >
                <button
                  type="button"
                  data-testid={`staff-tab-${mod.id}`}
                  onClick={() => setSelectedTab(mod.id)}
                  className={`!min-w-0 flex-1 inline-flex items-center gap-2 text-left text-[11px] font-extrabold cursor-pointer ${
                    isActive ? 'text-white' : 'text-slate-300'
                  }`}
                >
                  <span style={{ color: mod.accentHex }} className="shrink-0">
                    <StaffModuleIcon moduleId={mod.id} className="w-4 h-4" />
                  </span>
                  <span className="truncate whitespace-nowrap">{mod.label}</span>
                  {badgeCount !== null && (
                    <span className="ml-auto px-1.5 py-0.5 rounded-md bg-slate-900 border border-slate-700 font-mono text-[9.5px] text-slate-200 shrink-0">
                      {badgeCount}
                    </span>
                  )}
                </button>
                {STAFF_MODULE_HELP_META[mod.id] && (
                  <AdminInfoHelpButton
                    testId={`staff-tab-help-${mod.id}`}
                    size="xs"
                    content={STAFF_MODULE_HELP_META[mod.id]}
                  />
                )}
              </div>
            );
          })}

          <div
            className={`shrink-0 rounded-xl border-2 px-2 py-1.5 flex items-center gap-1.5 ${
              activeTab === 'exchange'
                ? 'bg-[#162033] border-[#D4AF37]'
                : 'bg-[#0E1729] border-[#293A57]'
            }`}
          >
            <button
              type="button"
              data-testid="staff-tab-exchange"
              onClick={() => setSelectedTab('exchange')}
              className={`!min-w-0 flex-1 inline-flex items-center justify-between gap-2 text-left text-[11px] font-extrabold cursor-pointer ${
                activeTab === 'exchange' ? 'text-amber-200' : 'text-slate-300'
              }`}
            >
              <span className="inline-flex items-center gap-2 min-w-0">
                <ArrowLeftRight className="w-4 h-4 text-amber-300 shrink-0" />
                <span className="truncate whitespace-nowrap">Mübadilə</span>
              </span>
              {exchangeInboxCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-amber-500/25 text-amber-200 text-[9px] font-black shrink-0">
                  {exchangeInboxCount}
                </span>
              )}
            </button>
          </div>

          <div
            className={`shrink-0 rounded-xl border-2 px-2 py-1.5 flex items-center gap-1.5 ${
              activeTab === 'profile'
                ? 'bg-[#162033] border-[#FACC15]'
                : 'bg-[#0E1729] border-[#293A57]'
            }`}
          >
            <button
              type="button"
              data-testid="staff-tab-profile"
              onClick={() => setSelectedTab('profile')}
              className={`!min-w-0 flex-1 inline-flex items-center gap-2 text-left text-[11px] font-extrabold cursor-pointer ${
                activeTab === 'profile' ? 'text-amber-200' : 'text-slate-300'
              }`}
            >
              <Sliders className="w-4 h-4 text-amber-300 shrink-0" />
              <span className="truncate whitespace-nowrap">Profil &amp; İcazələrim</span>
            </button>
            <AdminInfoHelpButton size="xs" content={roleHelp} />
          </div>
        </nav>

        {/* Active Module Content */}
        <main className="min-w-0 space-y-2.5 pb-4">
          {authorizedModules.length === 0 && activeTab !== 'profile' && activeTab !== 'exchange' && (
            <div className="rounded-2xl bg-[#111B2E] border-2 border-[#EF4444] p-4 text-center space-y-1.5">
              <ShieldAlert className="w-6 h-6 text-rose-400 mx-auto" />
              <p className="text-xs font-extrabold text-rose-200">
                Hazırda bu hesab üçün aktiv bölmə açılmayıb
              </p>
              <p className="text-[11px] text-slate-400">
                Admin və ya Super Admin &quot;Yetkiləndir&quot; panelindən icazələri aktiv etdikdə bölmələr dərhal görünəcək.
              </p>
            </div>
          )}

          {/* 1. LIVE SUPPORT CHATS */}
          {activeTab === 'support_chats' && perms.viewLiveSupportChats && (
            <section
              data-testid="staff-module-support_chats"
              className="rounded-2xl bg-[#111B2E] border-2 border-[#38BDF8] p-3 lg:p-4 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xs sm:text-sm font-black text-sky-300 inline-flex items-center gap-1.5">
                  <Headphones className="w-4 h-4" />
                  <span>Canlı Dəstək Növbəsi ({supportMsgs.length})</span>
                </h2>
                <AdminInfoHelpButton size="xs" content={STAFF_MODULE_HELP_META.support_chats} />
              </div>

              <div className="space-y-1.5 max-h-72 overflow-y-auto pr-1">
                {supportMsgs.map((msg) => (
                  <div
                    key={msg.id}
                    className={`p-2.5 rounded-xl border text-xs ${
                      msg.from === 'user'
                        ? 'bg-[#0E1729] border-[#38BDF8]/50 text-slate-100'
                        : 'bg-[#0E2A2F] border-[#10B981]/50 text-emerald-100'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[9.5px] opacity-80">
                      <span className="font-black">
                        {msg.from === 'user' ? 'İstifadəçi' : 'WorkLife Operator'}
                      </span>
                      <span className="font-mono">{msg.time}</span>
                    </div>
                    <p className="mt-0.5 leading-snug">{msg.text}</p>
                  </div>
                ))}
              </div>

              {perms.replySupportChats && (
                <div className="space-y-2 pt-2 border-t border-[#293A57]">
                  <div className="flex flex-wrap gap-1.5">
                    {QUICK_SUPPORT_REPLIES.map((tplText, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setSupportReply(tplText)}
                        className="!min-w-0 !min-h-7 px-2 py-1 rounded-lg bg-[#0E1729] border border-sky-500/40 text-sky-200 text-[10px] font-bold cursor-pointer"
                      >
                        {tplText}
                      </button>
                    ))}
                  </div>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      data-testid="staff-support-reply-input"
                      value={supportReply}
                      onChange={(e) => setSupportReply(e.target.value)}
                      placeholder="İstifadəçiyə dəstək cavabını yazın..."
                      className="flex-1 min-w-0 h-9 px-2.5 rounded-xl bg-[#081121] border border-[#38BDF8]/40 text-xs text-slate-100"
                    />
                    <button
                      type="button"
                      data-testid="staff-support-reply-btn"
                      onClick={() => {
                        if (!supportReply.trim()) return;
                        appendSupportMessage(
                          'agent',
                          `[${staffAccount.fullName}] ${supportReply.trim()}`
                        );
                        incrementStaffHandledCount(staffAccount.id);
                        setSupportReply('');
                        bump();
                        onShowToast('Dəstək cavabı göndərildi');
                      }}
                      className="!min-w-0 min-h-9 px-3 rounded-xl bg-[#0E7490] border border-[#38BDF8] text-white text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Göndər</span>
                    </button>
                  </div>
                </div>
              )}
            </section>
          )}

          {/* 2. DISPATCH & LOGISTICS */}
          {activeTab === 'dispatch' && perms.dispatchCouriersWorkers && (
            <section
              data-testid="staff-module-dispatch"
              className="rounded-2xl bg-[#111B2E] border-2 border-[#06B6D4] p-3 lg:p-4 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-xs sm:text-sm font-black text-cyan-300 inline-flex items-center gap-1.5">
                  <Truck className="w-4 h-4" />
                  <span>
                    Dispetçer &amp; Kuryer / İş Axını ({callouts.length} çağırış · {openJobsCount} açıq elan)
                  </span>
                </h2>
                <AdminInfoHelpButton size="xs" content={STAFF_MODULE_HELP_META.dispatch} />
              </div>

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={dispatchQuery}
                  onChange={(e) => setDispatchQuery(e.target.value)}
                  placeholder="Kuryer, dövlət nişanı və ya market axtar..."
                  className="w-full h-8 pl-8 pr-2.5 rounded-xl bg-[#081121] border border-[#334155] text-xs text-slate-100"
                />
              </div>

              {filteredCallouts.length === 0 ? (
                <p className="text-xs text-slate-400">Uyğun aktiv kuryer çağırışı yoxdur.</p>
              ) : (
                <div className="space-y-2">
                  {filteredCallouts.map((c) => (
                    <div
                      key={c.id}
                      className="p-2.5 rounded-xl bg-[#0E1729] border border-[#06B6D4]/50 flex flex-wrap items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-extrabold text-white truncate">
                          {c.courierName} · {c.courierPlate}
                        </p>
                        <p className="text-[10.5px] text-cyan-300 truncate">
                          {c.storeName} · {formatCalloutStatusAz(c.status)}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            adminUpdateCourierCalloutStatus(c.id, 'stop', actorUid);
                            incrementStaffHandledCount(staffAccount.id);
                            bump();
                            onShowToast('Çağırış statusu tamamlandı/saxlandı');
                          }}
                          className="!min-w-0 !min-h-7 px-2 py-1 rounded-lg bg-[#2A220B] border border-[#FACC15] text-amber-200 text-[10px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          Tamamla / Saxla
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            adminUpdateCourierCalloutStatus(c.id, 'delete', actorUid);
                            incrementStaffHandledCount(staffAccount.id);
                            bump();
                            onShowToast('Çağırış silindi');
                          }}
                          className="!min-w-0 !min-h-7 px-2 py-1 rounded-lg bg-[#2A121B] border border-[#EF4444] text-rose-200 text-[10px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                          Sil
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="pt-2 border-t border-[#26354F] space-y-1.5">
                <p className="text-[11px] font-black text-sky-300">
                  Açıq &amp; İcrada Olan Elanlar ({openJobsCount + assignedJobsCount})
                </p>
                {jobs
                  .filter((j) => j.status === 'open' || j.status === 'assigned')
                  .slice(0, 6)
                  .map((j) => (
                    <div
                      key={j.id}
                      className="p-2 rounded-xl bg-[#0E1729] border border-[#293A57] flex items-center justify-between gap-2 text-xs"
                    >
                      <span className="truncate font-bold text-white">
                        #{j.jobNumber} · {j.title}
                      </span>
                      <span className="text-[10px] text-cyan-300 shrink-0">
                        {formatJobStatusAz(j.status)}
                      </span>
                    </div>
                  ))}
              </div>
            </section>
          )}

          {/* 3. SYSTEM TELEMETRY & ERRORS */}
          {activeTab === 'telemetry' && perms.viewSystemTelemetryErrors && (
            <section
              data-testid="staff-module-telemetry"
              className="rounded-2xl bg-[#111B2E] border-2 border-[#0EA5E9] p-3 lg:p-4 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xs sm:text-sm font-black text-sky-300 inline-flex items-center gap-1.5">
                  <Wrench className="w-4 h-4" />
                  <span>Sistem Sürəti &amp; Texniki Nəzarət (Ping: {telemetry.pingMs} ms)</span>
                </h2>
                <div className="flex items-center gap-1.5">
                  {systemErrors.some((e) => e.resolved) && (
                    <button
                      type="button"
                      onClick={() => {
                        clearResolvedSystemErrors(actorUid);
                        bump();
                        onShowToast('Həll edilmiş xətalar təmizləndi');
                      }}
                      className="!min-w-0 !min-h-7 px-2 py-1 rounded-lg bg-[#0E2A2F] border border-[#10B981] text-emerald-200 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                      Təmizlə
                    </button>
                  )}
                  <AdminInfoHelpButton size="xs" content={STAFF_MODULE_HELP_META.telemetry} />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="p-2.5 rounded-xl bg-[#0E1729] border border-[#38BDF8]/40">
                  <p className="text-[9.5px] text-slate-400">CPU Yükü</p>
                  <p className="font-mono text-sm font-black text-sky-300">{telemetry.cpuPercent}%</p>
                </div>
                <div className="p-2.5 rounded-xl bg-[#0E1729] border border-[#10B981]/40">
                  <p className="text-[9.5px] text-slate-400">RAM</p>
                  <p className="font-mono text-sm font-black text-emerald-300">{telemetry.ramPercent}%</p>
                </div>
                <div className="p-2.5 rounded-xl bg-[#0E1729] border border-[#EF4444]/40">
                  <p className="text-[9.5px] text-slate-400">Açıq Xəta</p>
                  <p className="font-mono text-sm font-black text-rose-300">{unresolvedErrors.length}</p>
                </div>
              </div>

              {perms.toggleMaintenanceMode && (
                <div className="p-3 rounded-xl bg-[#0E1729] border border-[#FACC15]/50 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-extrabold text-amber-300">
                      Texniki Baxım Rejimi: {isMaintOn ? 'Açıq' : 'Bağlı'}
                    </span>
                    <button
                      type="button"
                      data-testid="staff-maint-toggle-btn"
                      onClick={() => {
                        toggleMaintenanceBanner({
                          enabled: !isMaintOn,
                          message: maintDraft,
                          actorUid,
                        });
                        bump();
                        onShowToast(isMaintOn ? 'Texniki baxım söndürüldü' : 'Texniki baxım açıldı');
                      }}
                      className="!min-w-0 !min-h-7 px-2.5 py-1 rounded-lg bg-[#162033] border border-[#FACC15] text-amber-200 text-[10px] font-extrabold cursor-pointer"
                    >
                      {isMaintOn ? 'Söndür' : 'Aktiv Et'}
                    </button>
                  </div>
                  <input
                    type="text"
                    value={maintDraft}
                    onChange={(e) => setMaintDraft(e.target.value)}
                    className="w-full h-8 px-2.5 rounded-lg bg-[#081121] border border-[#334155] text-xs text-slate-100"
                  />
                </div>
              )}

              {unresolvedErrors.length === 0 ? (
                <p className="text-xs text-emerald-300 inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" /> Həll edilməmiş sistem xətası yoxdur.
                </p>
              ) : (
                unresolvedErrors.map((err) => (
                  <div
                    key={err.id}
                    className="p-2.5 rounded-xl bg-[#2A121B] border border-[#EF4444]/50 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-extrabold text-white truncate">{err.title}</p>
                      <p className="text-[10.5px] text-rose-200 truncate">{err.details}</p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          setActiveDiagnostic(
                            buildSystemErrorDiagnostic(err, {
                              actions: [
                                {
                                  label: 'Həll et',
                                  tone: 'emerald',
                                  onClick: () => {
                                    resolveSystemError({ errorId: err.id, actorUid });
                                    incrementStaffHandledCount(staffAccount.id);
                                    bump();
                                    onShowToast('Xəta həll edildi');
                                  },
                                },
                              ],
                            })
                          )
                        }
                        className="!min-w-0 !min-h-7 px-2 py-1 rounded-lg bg-slate-800 border border-slate-600 text-rose-200 text-[10px] font-bold cursor-pointer"
                      >
                        Səbəb?
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          resolveSystemError({ errorId: err.id, actorUid });
                          incrementStaffHandledCount(staffAccount.id);
                          bump();
                          onShowToast('Xəta həll edildi');
                        }}
                        className="!min-w-0 !min-h-7 px-2 py-1 rounded-lg bg-[#0E2A2F] border border-[#10B981] text-emerald-200 text-[10px] font-extrabold shrink-0 cursor-pointer"
                      >
                        Həll et
                      </button>
                    </div>
                  </div>
                ))
              )}
            </section>
          )}

          {/* 4. KYC DOCUMENT VERIFICATION */}
          {activeTab === 'kyc' && perms.verifyKycDocuments && (
            <section
              data-testid="staff-module-kyc"
              className="rounded-2xl bg-[#111B2E] border-2 border-[#F97316] p-3 lg:p-4 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-xs sm:text-sm font-black text-orange-300 inline-flex items-center gap-1.5">
                  <UserCheck className="w-4 h-4" />
                  <span>KYC Sənəd &amp; Profil Verifikasiyası ({filteredKycUsers.length})</span>
                </h2>
                <AdminInfoHelpButton size="xs" content={STAFF_MODULE_HELP_META.kyc} />
              </div>

              <PartnerKycProHelper
                users={users}
                companies={companies}
                stores={stores}
                kycMap={kycMap}
                sanctions={sanctions}
                orders={orders}
                marketPromos={marketPromos}
              />

              <div className="flex flex-wrap gap-1.5">
                {(['all', 'pending', 'approved', 'rejected'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setKycFilter(f)}
                    className={`!min-w-0 !min-h-7 px-2.5 rounded-lg border text-[10px] font-bold cursor-pointer ${
                      kycFilter === f
                        ? 'bg-orange-500/25 border-orange-400 text-orange-200'
                        : 'bg-[#0E1729] border-slate-700 text-slate-300'
                    }`}
                  >
                    {f === 'all'
                      ? 'Hamısı'
                      : f === 'pending'
                        ? 'Gözləyir'
                        : f === 'approved'
                          ? 'Təsdiqli ✓'
                          : 'Rədd edilib'}
                  </button>
                ))}
              </div>

              <input
                type="text"
                value={kycNote}
                onChange={(e) => setKycNote(e.target.value)}
                placeholder="Yoxlama qeydi (istəyə bağlı)..."
                className="w-full h-8 px-2.5 rounded-xl bg-[#081121] border border-[#334155] text-xs text-slate-100"
              />

              {filteredKycUsers.length === 0 ? (
                <p className="text-xs text-slate-400">Bu filtrə uyğun istifadəçi tapılmadı.</p>
              ) : (
                <div className="space-y-1.5">
                  {filteredKycUsers.slice(0, 20).map((u) => {
                    const rec = kycMap[u.uid];
                    return (
                      <div
                        key={u.uid}
                        className="p-2.5 rounded-xl bg-[#0E1729] border border-[#293A57] flex flex-wrap items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-extrabold text-white truncate">
                            {u.displayName} (ID: {u.userIdCode})
                          </p>
                          <p className="text-[10.5px] text-slate-400 truncate">
                            {formatPortalLabelAz(u.activePortal)} · VÖEN: {u.voen || '—'} · Status:{' '}
                            <span className="font-bold text-amber-300">
                              {rec?.status === 'approved'
                                ? 'Təsdiqli ✓'
                                : rec?.status === 'rejected'
                                  ? 'Rədd edilib'
                                  : 'Gözləyir'}
                            </span>
                          </p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              updateKycRecord({
                                targetUid: u.uid,
                                targetName: u.displayName,
                                status: 'approved',
                                note: kycNote,
                                actorUid,
                              });
                              incrementStaffHandledCount(staffAccount.id);
                              bump();
                              onShowToast(`${u.displayName} KYC təsdiqləndi ✓`);
                            }}
                            className="!min-w-0 !min-h-7 px-2 py-1 rounded-lg bg-[#0E2A2F] border border-[#10B981] text-emerald-200 text-[10px] font-extrabold cursor-pointer"
                          >
                            Təsdiqli ✓
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              updateKycRecord({
                                targetUid: u.uid,
                                targetName: u.displayName,
                                status: 'pending',
                                note: kycNote,
                                actorUid,
                              });
                              bump();
                              onShowToast(`${u.displayName} gözləməyə qaytarıldı`);
                            }}
                            className="!min-w-0 !min-h-7 px-2 py-1 rounded-lg bg-[#162033] border border-[#FACC15] text-amber-200 text-[10px] font-bold cursor-pointer"
                          >
                            Gözləmə
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              updateKycRecord({
                                targetUid: u.uid,
                                targetName: u.displayName,
                                status: 'rejected',
                                note: kycNote || 'Natamam sənəd',
                                actorUid,
                              });
                              bump();
                              onShowToast(`${u.displayName} üçün əlavə sənəd istənildi`);
                            }}
                            className="!min-w-0 !min-h-7 px-2 py-1 rounded-lg bg-[#2A121B] border border-[#EF4444] text-rose-200 text-[10px] font-extrabold cursor-pointer"
                          >
                            Rədd et
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {/* 5. PARTNERS (MARKETS & COMPANIES) */}
          {activeTab === 'partners' && perms.manageMarketsCompanies && (
            <section
              data-testid="staff-module-partners"
              className="rounded-2xl bg-[#111B2E] border-2 border-[#F59E0B] p-3 lg:p-4 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xs sm:text-sm font-black text-amber-300 inline-flex items-center gap-1.5">
                  <Building2 className="w-4 h-4" />
                  <span>
                    Market ({stores.length}), Şirkət ({companies.length}) &amp; Sifarişlər ({orders.length})
                  </span>
                </h2>
                <AdminInfoHelpButton size="xs" content={STAFF_MODULE_HELP_META.partners} />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-1.5">
                <input
                  type="text"
                  value={partnerName}
                  onChange={(e) => setPartnerName(e.target.value)}
                  placeholder="Şirkət / obyekt adı..."
                  className="h-8 px-2.5 rounded-xl bg-[#081121] border border-[#334155] text-xs text-slate-100"
                />
                <input
                  type="text"
                  value={partnerVoen}
                  onChange={(e) => setPartnerVoen(e.target.value)}
                  placeholder="VÖEN (10 rəqəm)..."
                  className="h-8 px-2.5 rounded-xl bg-[#081121] border border-[#334155] text-xs text-slate-100 font-mono"
                />
                <input
                  type="text"
                  value={partnerAddress}
                  onChange={(e) => setPartnerAddress(e.target.value)}
                  placeholder="Ünvan..."
                  className="h-8 px-2.5 rounded-xl bg-[#081121] border border-[#334155] text-xs text-slate-100"
                />
                <input
                  type="text"
                  value={partnerPhone}
                  onChange={(e) => setPartnerPhone(e.target.value)}
                  placeholder="+994 XX XXX XX XX"
                  className="h-8 px-2.5 rounded-xl bg-[#081121] border border-[#334155] text-xs text-slate-100"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!partnerName.trim()) return;
                    upsertCompanyEntity(
                      {
                        category: 'objects',
                        name: partnerName.trim(),
                        voen: partnerVoen.trim() || '0000000000',
                        address: partnerAddress.trim() || 'Bakı, Azərbaycan',
                        leaderOrManager: staffAccount.fullName,
                        phone: partnerPhone.trim(),
                      },
                      actorUid
                    );
                    incrementStaffHandledCount(staffAccount.id);
                    setPartnerName('');
                    setPartnerVoen('');
                    setPartnerAddress('');
                    setPartnerPhone('');
                    bump();
                    onShowToast('Yeni tərəfdaş obyekti əlavə edildi');
                  }}
                  className="!min-w-0 min-h-8 px-3 rounded-xl bg-[#2A220B] border border-[#FACC15] text-amber-200 text-xs font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Obyekt Əlavə Et
                </button>
              </div>

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={partnerQuery}
                  onChange={(e) => setPartnerQuery(e.target.value)}
                  placeholder="Market və ya obyekt axtar..."
                  className="w-full h-8 pl-8 pr-2.5 rounded-xl bg-[#081121] border border-[#334155] text-xs text-slate-100"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                <div className="space-y-1.5">
                  <p className="text-[10.5px] font-black text-amber-300">Marketlər</p>
                  {stores
                    .filter((st) => st.name.toLowerCase().includes(partnerQuery.trim().toLowerCase()))
                    .slice(0, 6)
                    .map((st) => (
                      <div
                        key={st.id}
                        className="p-2 rounded-xl bg-[#0E1729] border border-[#293A57] text-xs flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="font-bold text-white truncate">{st.name}</p>
                          <p className="text-[10.5px] text-slate-400 truncate">{st.address}</p>
                        </div>
                        <span className="text-[10px] font-mono text-amber-300 shrink-0">
                          {st.deliveryMinutes} dəq
                        </span>
                      </div>
                    ))}
                </div>
                <div className="space-y-1.5">
                  <p className="text-[10.5px] font-black text-sky-300">Obyekt &amp; Şirkətlər</p>
                  {companies
                    .filter((c) => c.name.toLowerCase().includes(partnerQuery.trim().toLowerCase()))
                    .slice(0, 6)
                    .map((c) => (
                      <div
                        key={c.id}
                        className="p-2 rounded-xl bg-[#0E1729] border border-[#293A57] text-xs flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="font-bold text-white truncate">{c.name}</p>
                          <p className="text-[10.5px] text-slate-400 truncate">
                            {c.address} · VÖEN: {c.voen || '—'}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            deleteCompanyEntity(c.id);
                            bump();
                            onShowToast('Obyekt silindi');
                          }}
                          className="!min-w-0 p-1 rounded-lg bg-[#2A121B] border border-[#EF4444]/60 text-rose-300 cursor-pointer shrink-0"
                          title="Obyekti sil"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                </div>
              </div>
            </section>
          )}

          {/* 6. ANALYTICS & PDF/JSON EXPORTS */}
          {activeTab === 'analytics' && perms.viewAnalyticsReports && (
            <section
              data-testid="staff-module-analytics"
              className="rounded-2xl bg-[#111B2E] border-2 border-[#EC4899] p-3 lg:p-4 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-xs sm:text-sm font-black text-pink-300 inline-flex items-center gap-1.5">
                  <BarChart3 className="w-4 h-4" />
                  <span>Tələb &amp; Performans Analitikası</span>
                </h2>
                <div className="flex flex-wrap items-center gap-1.5">
                  {perms.exportPdfReports && (
                    <>
                      <button
                        type="button"
                        data-testid="staff-export-pdf-btn"
                        onClick={handleDownloadPdf}
                        className="!min-w-0 !min-h-7 px-2.5 py-1 rounded-lg bg-[#0E2A2F] border border-[#10B981] text-emerald-200 text-[10px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Download className="w-3 h-3" />
                        <span>PDF İxrac</span>
                      </button>
                      <button
                        type="button"
                        data-testid="staff-export-json-btn"
                        onClick={handleDownloadJson}
                        className="!min-w-0 !min-h-7 px-2.5 py-1 rounded-lg bg-[#10233D] border border-[#38BDF8] text-sky-200 text-[10px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <FileText className="w-3 h-3" />
                        <span>JSON İxrac</span>
                      </button>
                    </>
                  )}
                  <AdminInfoHelpButton size="xs" content={STAFF_MODULE_HELP_META.analytics} />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                <div className="p-2.5 rounded-xl bg-[#0E1729] border border-[#293A57]">
                  <p className="text-[9.5px] text-slate-400">Tamamlanmış Elan</p>
                  <p className="font-mono text-sm font-black text-emerald-300">{completedJobsCount}</p>
                </div>
                <div className="p-2.5 rounded-xl bg-[#0E1729] border border-[#293A57]">
                  <p className="text-[9.5px] text-slate-400">Ləğv Edilən</p>
                  <p className="font-mono text-sm font-black text-rose-300">{cancelledJobsCount}</p>
                </div>
                <div className="p-2.5 rounded-xl bg-[#0E1729] border border-[#293A57]">
                  <p className="text-[9.5px] text-slate-400">Orta Reytinq</p>
                  <p className="font-mono text-sm font-black text-amber-300">{avgRating} ★</p>
                </div>
                <div className="p-2.5 rounded-xl bg-[#0E1729] border border-[#293A57]">
                  <p className="text-[9.5px] text-slate-400">Kampaniyalar</p>
                  <p className="font-mono text-sm font-black text-pink-300">{campaigns.length}</p>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-[#0E1729] border border-[#293A57] space-y-2">
                <p className="text-[11px] font-black text-slate-200">Portallar üzrə Üzv Paylanması</p>
                {Object.entries(portalCounts).map(([portal, count]) => {
                  const pct = users.length > 0 ? Math.round((count / users.length) * 100) : 0;
                  return (
                    <div key={portal} className="space-y-1">
                      <div className="flex justify-between text-[10.5px]">
                        <span className="font-bold text-slate-200">{formatPortalLabelAz(portal)}</span>
                        <span className="font-mono text-pink-300">
                          {count} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-pink-500"
                          style={{ width: `${Math.max(4, pct)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* 7. MARKETING CAMPAIGNS */}
          {activeTab === 'campaigns' && perms.sendMarketingCampaigns && (
            <section
              data-testid="staff-module-campaigns"
              className="rounded-2xl bg-[#111B2E] border-2 border-[#D946EF] p-3 lg:p-4 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xs sm:text-sm font-black text-fuchsia-300 inline-flex items-center gap-1.5">
                  <Megaphone className="w-4 h-4" />
                  <span>Hədəfli Kampaniya &amp; Bildiriş Göndər</span>
                </h2>
                <AdminInfoHelpButton size="xs" content={STAFF_MODULE_HELP_META.campaigns} />
              </div>

              <div className="space-y-2">
                <input
                  type="text"
                  data-testid="staff-campaign-title-input"
                  value={campaignTitle}
                  onChange={(e) => setCampaignTitle(e.target.value)}
                  placeholder="Kampaniya başlığı..."
                  className="w-full h-9 px-2.5 rounded-xl bg-[#081121] border border-[#334155] text-xs text-slate-100"
                />
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={campaignTargetRole}
                    onChange={(e) => setCampaignTargetRole(e.target.value)}
                    className="h-9 px-2 rounded-xl bg-[#081121] border border-[#334155] text-xs text-slate-100"
                  >
                    <option value="all">Bütün İstifadəçilər</option>
                    <option value="worker">Yalnız Ustalar</option>
                    <option value="employer">Yalnız İşsahibləri</option>
                    <option value="delivery">Yalnız Kuryerlər</option>
                    <option value="market">Marketlər</option>
                  </select>
                  <input
                    type="text"
                    value={campaignCity}
                    onChange={(e) => setCampaignCity(e.target.value)}
                    placeholder="Şəhər..."
                    className="h-9 px-2.5 rounded-xl bg-[#081121] border border-[#334155] text-xs text-slate-100"
                  />
                </div>
                <textarea
                  rows={2}
                  value={campaignBody}
                  onChange={(e) => setCampaignBody(e.target.value)}
                  placeholder="Bildiriş mətni..."
                  className="w-full p-2.5 rounded-xl bg-[#081121] border border-[#334155] text-xs text-slate-100"
                />
                <button
                  type="button"
                  data-testid="staff-campaign-send-btn"
                  onClick={() => {
                    if (!campaignTitle.trim() || !campaignBody.trim()) return;
                    createMarketingCampaign({
                      title: campaignTitle,
                      body: campaignBody,
                      targetRole: campaignTargetRole,
                      city: campaignCity,
                      actorUid,
                    });
                    incrementStaffHandledCount(staffAccount.id);
                    setCampaignTitle('');
                    setCampaignBody('');
                    bump();
                    onShowToast('Kampaniya bildirişi yayımlandı');
                  }}
                  className="!min-w-0 min-h-9 px-3 rounded-xl bg-[#24143A] border-2 border-[#D946EF] text-fuchsia-200 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Kampaniyanı Göndər</span>
                </button>
              </div>
              {campaigns.slice(0, 6).map((c) => (
                <div
                  key={c.id}
                  className="p-2.5 rounded-xl bg-[#0E1729] border border-[#293A57] text-xs"
                >
                  <p className="font-extrabold text-white">{c.title}</p>
                  <p className="text-[10.5px] text-slate-300">
                    {c.city} · {c.targetRole} · {c.body}
                  </p>
                </div>
              ))}
            </section>
          )}

          {/* 8. FINANCE & RECEIPTS (NO DEMO BALANCES) */}
          {activeTab === 'finance' && perms.viewFinanceTransfers && (
            <section
              data-testid="staff-module-finance"
              className="rounded-2xl bg-[#111B2E] border-2 border-[#10B981] p-3 lg:p-4 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-xs sm:text-sm font-black text-emerald-300 inline-flex items-center gap-1.5">
                  <Landmark className="w-4 h-4" />
                  <span>
                    Əməliyyat Reyestri ({wallet.transactions.length}) &amp; Çatışmayan Qaimə ({missingReceipts.length})
                  </span>
                </h2>
                <AdminInfoHelpButton size="xs" content={STAFF_MODULE_HELP_META.finance} />
              </div>

              <FinanceAccountingProHelper
                wallet={wallet}
                receipts={receipts}
                orders={orders}
                missingReceipts={missingReceipts}
                canReissue={perms.reissueReceipts}
                onReissueMissing={(m) => {
                  adminReissueMissingReceipt({
                    entityType: m.entityType,
                    entityId: m.entityId,
                    actorUid,
                  });
                  incrementStaffHandledCount(staffAccount.id);
                  bump();
                  onShowToast('Qaimə bərpa edildi');
                }}
                onInspectError={(rep) => setActiveDiagnostic(rep)}
                onShowToast={onShowToast}
              />

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={financeQuery}
                  onChange={(e) => setFinanceQuery(e.target.value)}
                  placeholder="Əməliyyat və ya qaimə nömrəsi axtar..."
                  className="w-full h-8 pl-8 pr-2.5 rounded-xl bg-[#081121] border border-[#334155] text-xs text-slate-100"
                />
              </div>

              {missingReceipts.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-[10.5px] font-black text-rose-300">
                    Çatışmayan Qaimələr ({missingReceipts.length})
                  </p>
                  {missingReceipts.map((m) => (
                    <div
                      key={m.id}
                      className="p-2.5 rounded-xl bg-[#2A121B] border border-[#EF4444]/60 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-rose-200 truncate">{m.title}</p>
                        <p className="text-[10px] text-rose-300 truncate">{m.reason}</p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            setActiveDiagnostic(
                              buildMissingReceiptDiagnostic(m, {
                                actions: perms.reissueReceipts
                                  ? [
                                      {
                                        label: 'Qaiməni Bərpa Et',
                                        tone: 'amber',
                                        onClick: () => {
                                          adminReissueMissingReceipt({
                                            entityType: m.entityType,
                                            entityId: m.entityId,
                                            actorUid,
                                          });
                                          incrementStaffHandledCount(staffAccount.id);
                                          bump();
                                          onShowToast('Qaimə bərpa edildi');
                                        },
                                      },
                                    ]
                                  : undefined,
                              })
                            )
                          }
                          className="!min-w-0 px-2 py-1 rounded bg-slate-800 border border-slate-600 text-rose-200 text-[9.5px] font-bold cursor-pointer"
                        >
                          Səbəb?
                        </button>
                      {perms.reissueReceipts && (
                        <button
                          type="button"
                          onClick={() => {
                            adminReissueMissingReceipt({
                              entityType: m.entityType,
                              entityId: m.entityId,
                              actorUid,
                            });
                            incrementStaffHandledCount(staffAccount.id);
                            bump();
                            onShowToast('Qaimə bərpa edildi');
                          }}
                          className="!min-w-0 !min-h-7 px-2.5 py-1 rounded-lg bg-[#0E2A2F] border border-[#10B981] text-emerald-200 text-[10px] font-extrabold shrink-0 cursor-pointer"
                        >
                          Qaimə Yarat
                        </button>
                      )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="space-y-1.5">
                {receipts.slice(0, 6).map((doc) => (
                  <div
                    key={doc.id}
                    className="p-2.5 rounded-xl bg-[#0E1729] border border-[#293A57] flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-white truncate">
                        {doc.docNumber} · {doc.title}
                      </p>
                      <p className="text-[10px] text-emerald-300 truncate">
                        {new Date(doc.createdAtIso).toLocaleString('az-AZ')}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => downloadReceiptAsPdf(doc)}
                      className="!min-w-0 !min-h-7 px-2 py-1 rounded-lg bg-[#0E2A2F] border border-[#10B981] text-emerald-200 text-[10px] font-extrabold inline-flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      <Download className="w-3 h-3" />
                      PDF
                    </button>
                  </div>
                ))}
              </div>

              {filteredTransactions.length === 0 ? (
                <p className="text-xs text-slate-400">
                  Pilot rejimdə ödəniş şlüzləri bağlıdır — əməliyyat qeydi tapılmadı.
                </p>
              ) : (
                <div className="space-y-1.5">
                  {filteredTransactions.slice(0, 8).map((tx) => (
                    <div
                      key={tx.id}
                      className="p-2.5 rounded-xl bg-[#0E1729] border border-[#293A57] flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-white truncate">{tx.title}</p>
                        <p className="text-[10px] text-slate-400 truncate">
                          {tx.bankName || tx.method} ·{' '}
                          {tx.receiptStatus === 'issued' ? 'Çek var ✓' : 'Çeksiz'}
                        </p>
                      </div>
                      <span className="font-mono font-black text-emerald-300 shrink-0">
                        {tx.amount} AZN
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* 9. MODERATION & SAFETY */}
          {activeTab === 'moderation' && perms.moderateJobsReviews && (
            <section
              data-testid="staff-module-moderation"
              className="rounded-2xl bg-[#111B2E] border-2 border-[#EF4444] p-3 lg:p-4 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xs sm:text-sm font-black text-rose-300 inline-flex items-center gap-1.5">
                  <BriefcaseBusiness className="w-4 h-4" />
                  <span>Elan &amp; Rəy Moderasiyası ({filteredModerationJobs.length} elan)</span>
                </h2>
                <AdminInfoHelpButton size="xs" content={STAFF_MODULE_HELP_META.moderation} />
              </div>

              <ModerationTrustProHelper
                users={users}
                jobs={jobs}
                reviews={reviews}
                sanctions={sanctions}
                kycMap={kycMap}
              />

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={moderationQuery}
                  onChange={(e) => setModerationQuery(e.target.value)}
                  placeholder="Elan adı, nömrə və ya müəllif axtar..."
                  className="w-full h-8 pl-8 pr-2.5 rounded-xl bg-[#081121] border border-[#334155] text-xs text-slate-100"
                />
              </div>

              {filteredModerationJobs.length === 0 ? (
                <p className="text-xs text-slate-400">Moderasiya üçün uyğun elan yoxdur.</p>
              ) : (
                <div className="space-y-1.5">
                  {filteredModerationJobs.slice(0, 10).map((j) => (
                    <div
                      key={j.id}
                      className="p-2.5 rounded-xl bg-[#0E1729] border border-[#293A57] flex flex-wrap items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-extrabold text-white truncate">
                          #{j.jobNumber} · {j.title}
                        </p>
                        <p className="text-[10px] text-slate-400 truncate">
                          {j.employerName} · {formatJobStatusAz(j.status)} · {j.price}{' '}
                          {j.currencySymbol}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-1 shrink-0">
                        {perms.applyUserSanctions && (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                adminApplyUserSanction({
                                  targetUid: j.employerId,
                                  targetName: j.employerName,
                                  kind: 'warning',
                                  durationLabel: 'Xəbərdarlıq',
                                  reason: `Elan moderasiyası (#${j.jobNumber})`,
                                  actorUid,
                                });
                                bump();
                                onShowToast('Müəllifə xəbərdarlıq göndərildi');
                              }}
                              className="!min-w-0 !min-h-7 px-2 py-1 rounded-lg bg-[#2A220B] border border-[#FACC15] text-amber-200 text-[10px] font-bold cursor-pointer"
                            >
                              Xəbərdarlıq
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                adminApplyUserSanction({
                                  targetUid: j.employerId,
                                  targetName: j.employerName,
                                  kind: 'ban_timed',
                                  durationLabel: '24 saat',
                                  reason: `Təkrar qayda pozuntusu (#${j.jobNumber})`,
                                  actorUid,
                                });
                                bump();
                                onShowToast('Müəllif 24 saatlıq bloklandı');
                              }}
                              className="!min-w-0 !min-h-7 px-2 py-1 rounded-lg bg-[#2A121B] border border-orange-500 text-orange-200 text-[10px] font-bold cursor-pointer"
                            >
                              24s Ban
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            adminDeleteJobListing(j.id, actorUid);
                            incrementStaffHandledCount(staffAccount.id);
                            bump();
                            onShowToast('Elan moderasiya ilə silindi');
                          }}
                          className="!min-w-0 !min-h-7 px-2 py-1 rounded-lg bg-[#2A121B] border border-[#EF4444] text-rose-200 text-[10px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Ban className="w-3 h-3" /> Sil
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {activeSanctions.length > 0 && (
                <div className="pt-2 border-t border-[#26354F] space-y-1.5">
                  <p className="text-[11px] font-black text-amber-300">
                    Aktiv Sanksiyalar ({activeSanctions.length})
                  </p>
                  {activeSanctions.slice(0, 6).map((s) => (
                    <div
                      key={s.id}
                      className="p-2 rounded-xl bg-[#0E1729] border border-rose-500/40 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-white truncate">
                          {s.targetName} · {s.durationLabel}
                        </p>
                        <p className="text-[10px] text-slate-400 truncate">{s.reason}</p>
                      </div>
                      {perms.applyUserSanctions && (
                        <button
                          type="button"
                          onClick={() => {
                            adminLiftUserSanction(s.id, actorUid);
                            bump();
                            onShowToast('Sanksiya qaldırıldı');
                          }}
                          className="!min-w-0 !min-h-7 px-2 py-1 rounded-lg bg-[#0E2A2F] border border-[#10B981] text-emerald-200 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
                        >
                          <ShieldCheck className="w-3 h-3" />
                          Qaldır
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* 10. DISPUTES & ARBITRATION */}
          {activeTab === 'disputes' && perms.resolveDisputesArbitration && (
            <section
              data-testid="staff-module-disputes"
              className="rounded-2xl bg-[#111B2E] border-2 border-[#A855F7] p-3 lg:p-4 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xs sm:text-sm font-black text-purple-300 inline-flex items-center gap-1.5">
                  <Gavel className="w-4 h-4" />
                  <span>
                    Mübahisə &amp; Arbitraj Qərarları ({lowStarReviews.length} aşağı rəy · {disputes.length} qərar)
                  </span>
                </h2>
                <AdminInfoHelpButton size="xs" content={STAFF_MODULE_HELP_META.disputes} />
              </div>

              <DisputeEvidenceProHelper
                jobs={jobs}
                orders={orders}
                reviews={reviews}
                receipts={receipts}
                audits={audits}
                onRouteToArbitration={(targetId, summary) => {
                  setDisputeTargetId(targetId);
                  setDisputeNote(summary);
                  onShowToast(`Arbitraj formasına ötürüldü: ${targetId}`);
                }}
                onShowToast={onShowToast}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  value={disputeTargetId}
                  onChange={(e) => setDisputeTargetId(e.target.value)}
                  placeholder="İş və ya şikayət ID (istəyə bağlı)..."
                  className="h-9 px-2.5 rounded-xl bg-[#081121] border border-[#334155] text-xs text-slate-100"
                />
                <select
                  value={disputeDecision}
                  onChange={(e) =>
                    setDisputeDecision(e.target.value as DisputeResolutionRecord['decision'])
                  }
                  className="h-9 px-2 rounded-xl bg-[#081121] border border-[#334155] text-xs text-slate-100 font-bold"
                >
                  {DISPUTE_DECISIONS.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={disputeNote}
                  onChange={(e) => setDisputeNote(e.target.value)}
                  placeholder="Arbitraj qərarının rəsmi əsaslandırmasını yazın..."
                  className="flex-1 min-w-0 h-9 px-2.5 rounded-xl bg-[#081121] border border-[#334155] text-xs text-slate-100"
                />
                <button
                  type="button"
                  data-testid="staff-dispute-submit-btn"
                  onClick={() => {
                    if (!disputeNote.trim()) return;
                    const resolvedTarget = disputeTargetId.trim() || `case_${Date.now().toString(36)}`;
                    recordDisputeResolution({
                      targetId: resolvedTarget,
                      summary: disputeNote.trim(),
                      decision: disputeDecision,
                      actorUid,
                    });
                    const decLabel =
                      DISPUTE_DECISIONS.find((x) => x.id === disputeDecision)?.label || disputeDecision;
                    sendExecutiveLetter({
                      title: `Arbitraj Qərarı (${resolvedTarget})`,
                      body: `Qərar: ${decLabel}. Əsaslandırma: ${disputeNote.trim()}`,
                      kind: 'letter',
                      targetScope: 'all',
                      senderName: `${staffAccount.fullName} (Arbitraj)`,
                      senderRole: 'admin',
                      actorUid,
                    });
                    incrementStaffHandledCount(staffAccount.id);
                    setDisputeNote('');
                    setDisputeTargetId('');
                    bump();
                    onShowToast('Arbitraj qərarı qeydə alındı və tərəflərə rəsmi bildiriş göndərildi');
                  }}
                  className="!min-w-0 min-h-9 px-3 rounded-xl bg-[#24143A] border border-[#A855F7] text-purple-200 text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <Gavel className="w-3.5 h-3.5" />
                  Qərar Ver
                </button>
              </div>

              {lowStarReviews.length > 0 && (
                <div className="space-y-1.5 pt-1 border-t border-[#26354F]">
                  <p className="text-[10.5px] font-black text-orange-300">
                    Araşdırılmalı Aşağı Rəylər (1–2 ★)
                  </p>
                  {lowStarReviews.slice(0, 5).map((r) => (
                    <div
                      key={r.id}
                      className="p-2 rounded-xl bg-[#0E1729] border border-orange-500/40 text-xs"
                    >
                      <p className="font-bold text-white">
                        {r.employerName} → {r.workerName} ({r.stars} ★)
                      </p>
                      <p className="text-[10.5px] text-slate-300">{r.comment || 'Şərh yoxdur'}</p>
                    </div>
                  ))}
                </div>
              )}

              {disputes.slice(0, 6).map((d) => (
                <div
                  key={d.id}
                  className="p-2.5 rounded-xl bg-[#0E1729] border border-[#A855F7]/40 text-xs"
                >
                  <p className="font-bold text-white">{d.summary}</p>
                  <p className="text-[10px] text-purple-300">
                    Qərar: {DISPUTE_DECISIONS.find((x) => x.id === d.decision)?.label || d.decision} ·{' '}
                    {new Date(d.createdAtIso).toLocaleDateString('az-AZ')}
                  </p>
                </div>
              ))}
            </section>
          )}

          {/* 11. HR & SHIFTS */}
          {activeTab === 'hr' && perms.manageStaffShiftsHr && (
            <section
              data-testid="staff-module-hr"
              className="rounded-2xl bg-[#111B2E] border-2 border-[#14B8A6] p-3 lg:p-4 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-xs sm:text-sm font-black text-teal-300 inline-flex items-center gap-1.5">
                  <Users className="w-4 h-4" />
                  <span>HR Heyət &amp; Növbə Cədvəli ({filteredStaffHr.length} əməkdaş)</span>
                </h2>
                <div className="flex items-center gap-1.5">
                  <select
                    value={hrRoleFilter}
                    onChange={(e) => setHrRoleFilter(e.target.value as 'all' | StaffRoleId)}
                    className="h-8 px-2 rounded-lg bg-[#081121] border border-[#334155] text-[10.5px] font-bold text-slate-100"
                  >
                    <option value="all">Bütün Vəzifələr</option>
                    {(Object.keys(STAFF_ROLE_TEMPLATES) as StaffRoleId[]).map((rid) => (
                      <option key={rid} value={rid}>
                        {STAFF_ROLE_TEMPLATES[rid].shortTitle}
                      </option>
                    ))}
                  </select>
                  <AdminInfoHelpButton size="xs" content={STAFF_MODULE_HELP_META.hr} />
                </div>
              </div>

              <HrSuitePanel
                staffAccount={staffAccount}
                onRefreshStaff={bump}
                onShowToast={onShowToast}
              />

              <HrWorkforceProHelper
                allStaff={allStaff}
                onSendReminder={(targetStaffId) => {
                  const target =
                    targetStaffId === 'all'
                      ? null
                      : allStaff.find((s) => s.id === targetStaffId) ?? null;
                  sendExecutiveLetter({
                    title: target
                      ? `HR Xatırlatma: ${target.fullName}`
                      : 'HR Növbə & SLA Xatırlatması (Bütün Heyət)',
                    body: target
                      ? `${target.fullName} (${target.shiftLabel}) — növbə və SLA icra göstəricilərinin yoxlanılması xahiş olunur.`
                      : 'Bütün aktiv əməkdaşlardan növbə qrafikinə və SLA cavab müddətinə riayət etmələri xahiş olunur.',
                    kind: 'warning',
                    targetScope: 'all',
                    senderName: `${staffAccount.fullName} (HR)`,
                    senderRole: 'admin',
                    actorUid,
                  });
                  incrementStaffHandledCount(staffAccount.id);
                  bump();
                  onShowToast(
                    target
                      ? `${target.fullName} üçün rəsmi HR xatırlatması göndərildi`
                      : 'Bütün heyətə rəsmi HR xatırlatması göndərildi'
                  );
                }}
                onShowToast={onShowToast}
              />

              <div className="space-y-2">
                {filteredStaffHr.map((s) => {
                  const roleTpl = STAFF_ROLE_TEMPLATES[s.roleId];
                  const noteDraft = hrNoteDrafts[s.id] ?? s.notes ?? '';
                  return (
                    <div
                      key={s.id}
                      className="p-2.5 rounded-xl bg-[#0E1729] border border-[#293A57] space-y-2 text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="min-w-0 flex items-center gap-2">
                          <span
                            className="w-7 h-7 rounded-lg flex items-center justify-center border shrink-0"
                            style={{ borderColor: roleTpl.accentHex, color: roleTpl.accentHex }}
                          >
                            <StaffRoleIcon roleId={s.roleId} className="w-3.5 h-3.5" />
                          </span>
                          <div className="min-w-0">
                            <p className="font-extrabold text-white truncate">
                              {s.fullName}{' '}
                              <span className="font-mono text-[10px] text-slate-400">({s.login})</span>
                            </p>
                            <p className="text-[10px]" style={{ color: roleTpl.accentHex }}>
                              {roleTpl.shortTitle} · İcra: {s.handledCount}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                          <select
                            aria-label={`${s.fullName} növbə seçimi`}
                            value={s.shiftLabel || roleTpl.defaultShift}
                            onChange={(e) => {
                              upsertStaffAccount(
                                {
                                  id: s.id,
                                  fullName: s.fullName,
                                  roleId: s.roleId,
                                  login: s.login,
                                  password: s.password,
                                  status: s.status,
                                  permissions: s.permissions,
                                  moduleOrder: s.moduleOrder,
                                  hiddenModules: s.hiddenModules,
                                  shiftLabel: e.target.value,
                                  notes: s.notes,
                                },
                                actorUid
                              );
                              bump();
                              onShowToast(`${s.fullName} növbəsi: ${e.target.value}`);
                            }}
                            className="h-7 px-2 rounded-lg bg-[#081121] border border-[#14B8A6]/60 text-[10px] font-bold text-teal-200"
                          >
                            {SHIFT_OPTIONS.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() => {
                              const nextStatus = s.status === 'active' ? 'suspended' : 'active';
                              upsertStaffAccount(
                                {
                                  id: s.id,
                                  fullName: s.fullName,
                                  roleId: s.roleId,
                                  login: s.login,
                                  password: s.password,
                                  status: nextStatus,
                                  permissions: s.permissions,
                                  moduleOrder: s.moduleOrder,
                                  hiddenModules: s.hiddenModules,
                                  shiftLabel: s.shiftLabel,
                                  notes: s.notes,
                                },
                                actorUid
                              );
                              bump();
                              onShowToast(
                                `${s.fullName} statusu: ${nextStatus === 'active' ? 'Aktiv' : 'Dayandırılıb'}`
                              );
                            }}
                            className={`!min-w-0 !min-h-7 px-2 py-0.5 rounded-lg border text-[10px] font-extrabold cursor-pointer ${
                              s.status === 'active'
                                ? 'bg-[#0E2A2F] border-[#10B981] text-emerald-200'
                                : 'bg-[#2A121B] border-[#EF4444] text-rose-200'
                            }`}
                          >
                            {s.status === 'active' ? 'Aktiv' : 'Dayandırılıb'}
                          </button>
                        </div>
                      </div>

                      <div className="flex gap-1.5">
                        <input
                          type="text"
                          value={noteDraft}
                          onChange={(e) =>
                            setHrNoteDrafts((prev) => ({ ...prev, [s.id]: e.target.value }))
                          }
                          placeholder="Daxili HR qeydi..."
                          className="flex-1 min-w-0 h-7 px-2 rounded-lg bg-[#081121] border border-[#334155] text-[10.5px] text-slate-100"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            upsertStaffAccount(
                              {
                                id: s.id,
                                fullName: s.fullName,
                                roleId: s.roleId,
                                login: s.login,
                                password: s.password,
                                status: s.status,
                                permissions: s.permissions,
                                moduleOrder: s.moduleOrder,
                                hiddenModules: s.hiddenModules,
                                shiftLabel: s.shiftLabel,
                                notes: noteDraft,
                              },
                              actorUid
                            );
                            bump();
                            onShowToast(`${s.fullName} üçün HR qeydi saxlanıldı`);
                          }}
                          className="!min-w-0 !min-h-7 px-2.5 rounded-lg bg-[#162033] border border-[#14B8A6] text-teal-200 text-[10px] font-bold cursor-pointer shrink-0"
                        >
                          Qeydi Saxla
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* 12. DIRECTOR EXECUTIVE SUMMARY */}
          {activeTab === 'executive' && perms.viewExecutiveSummary && (
            <section
              data-testid="staff-module-executive"
              className="rounded-2xl bg-[#111B2E] border-2 border-[#FACC15] p-3 lg:p-4 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-xs sm:text-sm font-black text-amber-300 inline-flex items-center gap-1.5">
                  <ClipboardCheck className="w-4 h-4" />
                  <span>Direktor · Strateji İcra Xülasəsi</span>
                </h2>
                <div className="flex items-center gap-1.5">
                  {perms.exportPdfReports && (
                    <button
                      type="button"
                      onClick={handleDownloadPdf}
                      className="!min-w-0 !min-h-7 px-2.5 py-1 rounded-lg bg-[#0E2A2F] border border-[#10B981] text-emerald-200 text-[10px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Download className="w-3 h-3" />
                      İcra PDF
                    </button>
                  )}
                  <AdminInfoHelpButton size="xs" content={STAFF_MODULE_HELP_META.executive} />
                </div>
              </div>

              <DirectorExecutiveProHelper
                users={users}
                jobs={jobs}
                stores={stores}
                allStaff={allStaff}
                unresolvedErrorsCount={unresolvedErrors.length}
                auditChainValid={verifyAuditChain(readAuditEvents()).valid}
                onInspectError={(rep) => setActiveDiagnostic(rep)}
              />

              <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
                <div className="p-2.5 rounded-xl bg-[#0E1729] border border-[#10B981]/60">
                  <p className="text-[10px] text-slate-400">Komissiya Dərəcəsi</p>
                  <p className="font-mono text-base font-black text-emerald-300">
                    {adminCfg.featureControls.commissionPercent}%
                  </p>
                </div>
                <div className="p-2.5 rounded-xl bg-[#0E1729] border border-[#38BDF8]/60">
                  <p className="text-[10px] text-slate-400">Ümumi Elan</p>
                  <p className="font-mono text-base font-black text-sky-300">{jobs.length}</p>
                </div>
                <div className="p-2.5 rounded-xl bg-[#0E1729] border border-[#F97316]/60">
                  <p className="text-[10px] text-slate-400">Aktiv Heyət</p>
                  <p className="font-mono text-base font-black text-orange-300">
                    {allStaff.filter((s) => s.status === 'active').length} / {allStaff.length}
                  </p>
                </div>
                <div className="p-2.5 rounded-xl bg-[#0E1729] border border-[#EF4444]/60">
                  <p className="text-[10px] text-slate-400">Açıq Risk / Xəta</p>
                  <p className="font-mono text-base font-black text-rose-300">
                    {unresolvedErrors.length + missingReceipts.length}
                  </p>
                </div>
              </div>

              {/* 8-Department Performance Matrix */}
              <div className="space-y-1.5">
                <p className="text-[11px] font-black text-slate-200">
                  8 Şöbə üzrə Heyət və İcra Matrisi
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                  {(Object.keys(STAFF_ROLE_TEMPLATES) as StaffRoleId[]).map((rid) => {
                    const rt = STAFF_ROLE_TEMPLATES[rid];
                    const deptStaff = allStaff.filter((s) => s.roleId === rid);
                    const activeCount = deptStaff.filter((s) => s.status === 'active').length;
                    const handled = deptStaff.reduce((sum, x) => sum + x.handledCount, 0);
                    return (
                      <div
                        key={rid}
                        className="p-2 rounded-xl bg-[#0E1729] border text-xs space-y-1"
                        style={{ borderColor: `${rt.accentHex}70` }}
                      >
                        <div className="flex items-center gap-1.5">
                          <span style={{ color: rt.accentHex }}>
                            <StaffRoleIcon roleId={rid} className="w-3.5 h-3.5" />
                          </span>
                          <span className="font-extrabold text-white truncate">{rt.shortTitle}</span>
                        </div>
                        <p className="text-[10px] font-mono text-slate-300">
                          Aktiv: {activeCount}/{deptStaff.length} · İcra: {handled}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Executive Directive Form (Strictly Management Board Only) */}
              <div className="p-3 rounded-xl bg-[#0E1729] border border-[#FACC15]/50 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <p className="text-[11px] font-black text-amber-300">
                      Direktor Göstərişi / İdarə Heyəti Məktubu
                    </p>
                    <AdminInfoHelpButton
                      size="xs"
                      content={ADMIN_ACTION_HELP_META.executiveDirective}
                    />
                  </div>
                  <span
                    data-testid="director-directive-board-only-badge"
                    className="px-2 py-0.5 rounded-full bg-[#2A220B] border border-[#FACC15]/70 text-amber-200 text-[9px] font-extrabold shrink-0"
                  >
                    Yalnız İdarə Heyəti
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    type="text"
                    data-testid="director-directive-title-input"
                    value={directiveTitle}
                    onChange={(e) => setDirectiveTitle(e.target.value)}
                    placeholder="Göstəriş başlığı..."
                    className="sm:col-span-2 h-8 px-2.5 rounded-lg bg-[#081121] border border-[#334155] text-xs text-slate-100"
                  />
                  <select
                    data-testid="director-directive-target-select"
                    value={directiveScope}
                    onChange={(e) => setDirectiveScope(e.target.value)}
                    className="h-8 px-2 rounded-lg bg-[#081121] border border-[#334155] text-xs text-slate-100"
                  >
                    <option value="all_board">Bütün İdarə Heyəti</option>
                    <option value="super_admin">Super Admin</option>
                    <option value="admin">Admin</option>
                    {(Object.keys(STAFF_ROLE_TEMPLATES) as StaffRoleId[]).map((rid) => (
                      <option key={rid} value={rid}>
                        {STAFF_ROLE_TEMPLATES[rid].shortTitle}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    data-testid="director-directive-body-input"
                    value={directiveBody}
                    onChange={(e) => setDirectiveBody(e.target.value)}
                    placeholder="Mətn (yalnız İdarə Heyəti görəcək)..."
                    className="flex-1 min-w-0 h-8 px-2.5 rounded-lg bg-[#081121] border border-[#334155] text-xs text-slate-100"
                  />
                  <button
                    type="button"
                    data-testid="director-directive-send-btn"
                    onClick={() => {
                      if (!directiveTitle.trim() || !directiveBody.trim()) return;
                      sendExecutiveLetter({
                        title: directiveTitle.trim(),
                        body: directiveBody.trim(),
                        kind: 'letter',
                        targetScope: 'board',
                        boardOnly: true,
                        targetBoardRole: directiveScope || 'all_board',
                        senderName: 'WorkLife Direktor',
                        senderRole: 'admin',
                        actorUid,
                      });
                      incrementStaffHandledCount(staffAccount.id);
                      setDirectiveTitle('');
                      setDirectiveBody('');
                      bump();
                      onShowToast('Direktor göstərişi yalnız İdarə Heyətinə göndərildi');
                    }}
                    className="!min-w-0 !min-h-8 px-3 rounded-lg bg-[#2A220B] border border-[#FACC15] text-amber-200 text-[10.5px] font-extrabold inline-flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <Send className="w-3 h-3" />
                    Göndər
                  </button>
                </div>
                {(() => {
                  const boardLetters = getBoardExecutiveLetters(staffAccount.roleId);
                  if (boardLetters.length === 0) return null;
                  const formatBoardTarget = (target?: string) => {
                    if (!target || target === 'all_board') return 'Bütün İdarə Heyəti';
                    if (target === 'super_admin') return 'Super Admin';
                    if (target === 'admin') return 'Admin';
                    const roleTpl = STAFF_ROLE_TEMPLATES[target as StaffRoleId];
                    return roleTpl ? roleTpl.shortTitle : target;
                  };
                  return (
                    <div
                      data-testid="director-board-letters-list"
                      className="pt-2 mt-1 border-t border-[#FACC15]/25 space-y-1.5 max-h-48 overflow-y-auto"
                    >
                      <p className="text-[10px] font-black text-amber-200">
                        İdarə Heyəti Daxili Məktubları ({boardLetters.length})
                      </p>
                      {boardLetters.slice(0, 8).map((ltr) => (
                        <div
                          key={ltr.id}
                          className="p-2 rounded-lg bg-[#081121] border border-[#334155] space-y-0.5 text-[10.5px]"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-slate-100 truncate">{ltr.title}</span>
                            <span className="px-1.5 py-0.5 rounded bg-[#2A220B] text-amber-200 text-[8.5px] font-bold shrink-0">
                              {formatBoardTarget(ltr.targetBoardRole)}
                            </span>
                          </div>
                          <p className="text-slate-300 leading-snug">{ltr.body}</p>
                          <p className="text-[9px] text-slate-500">
                            {ltr.senderName} · {new Date(ltr.createdAtIso).toLocaleString('az-AZ')}
                          </p>
                        </div>
                      ))}
                    </div>
                  );
                })()}
              </div>

              {perms.viewAuditLogs && audits.length > 0 && (
                <div className="p-2.5 rounded-xl bg-[#0E1729] border border-[#334155] space-y-1">
                  <p className="text-[10.5px] font-black text-slate-200">Son Audit Hərəkətləri</p>
                  {audits.slice(0, 6).map((ev) => (
                    <p key={ev.id} className="text-[10px] text-slate-400 truncate">
                      • {ev.summary}
                    </p>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* PROFILE & MY PERMISSIONS SUMMARY */}
          {activeTab === 'profile' && (
            <section
              data-testid="staff-module-profile"
              className="rounded-2xl bg-[#111B2E] border-2 border-[#38BDF8] p-3 lg:p-4 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-xs sm:text-sm font-black text-sky-300 inline-flex items-center gap-1.5">
                  <Sliders className="w-4 h-4" />
                  <span>Mənim Vəzifə Səlahiyyətlərim ({countEnabledPerms}/20)</span>
                </h2>
                <span className="text-[10px] text-slate-400">Admin tərəfindən tənzimlənir</span>
              </div>
              <p className="text-[11px] text-slate-300 leading-relaxed">{tpl.summary}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {STAFF_PERMISSION_META.map((p) => {
                  const enabled = perms[p.key];
                  return (
                    <div
                      key={p.key}
                      className={`p-2 rounded-xl border text-[11px] flex items-center justify-between gap-2 ${
                        enabled
                          ? 'bg-[#0E2A2F] border-[#10B981]/60 text-emerald-100'
                          : 'bg-[#0E1729] border-[#293A57] text-slate-500'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <StaffPermissionIcon permKey={p.key} className="w-3.5 h-3.5 shrink-0" />
                        <span className="font-bold truncate">{p.label}</span>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {enabled ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        ) : (
                          <AlertTriangle className="w-3.5 h-3.5 text-slate-600 shrink-0" />
                        )}
                        <AdminInfoHelpButton
                          size="xs"
                          content={STAFF_PERMISSION_HELP_META[p.key]}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
          {activeTab === 'exchange' && (
            <StaffExchangeHubPanel
              currentRole={staffAccount.roleId}
              currentActorName={staffAccount.fullName}
              actorUid={actorUid}
              onShowToast={onShowToast}
            />
          )}

        </main>
      </div>
      <AdminErrorDiagnosticsModal
        report={activeDiagnostic}
        onClose={() => setActiveDiagnostic(null)}
        onShowToast={onShowToast}
      />
    </div>
  );
}
