import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Ban,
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
  RefreshCw,
  Send,
  ShieldAlert,
  Sliders,
  Truck,
  UserCheck,
  Users,
  Wrench,
} from 'lucide-react';
import { readAuditEvents } from '../../core/security.ts';
import { getLiveTelemetrySnapshot } from '../../services/liveTelemetry.ts';
import {
  adminApplyUserSanction,
  adminDeleteJobListing,
  adminUpdateCourierCalloutStatus,
  appendSupportMessage,
  createMarketingCampaign,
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
  loadStaffAccounts,
  loadSupportMessages,
  loadSystemErrors,
  loadUserSanctions,
  loadWallet,
  loadWorkLifeDocuments,
  recordDisputeResolution,
  resolveSystemError,
  STAFF_MODULE_DEFS,
  STAFF_PERMISSION_META,
  STAFF_ROLE_TEMPLATES,
  toggleMaintenanceBanner,
  updateKycRecord,
  upsertCompanyEntity,
  upsertStaffAccount,
  adminReissueMissingReceipt,
  type StaffMemberAccount,
} from '../../services/worklifeStore.ts';
import { downloadDailyAdminReportPdf } from '../../shared/utils/pdfExport.ts';
import { loadOnlinePresenceMap, loadRegisteredUserDirectory } from '../auth/AuthContext.tsx';
import { formatCalloutStatusAz, formatJobStatusAz, formatPortalLabelAz } from './adminLabels.ts';

interface StaffRolePortalViewProps {
  staffAccount: StaffMemberAccount;
  isPreviewMode?: boolean;
  onExitPreview?: () => void;
  onSignOut?: () => void;
  onShowToast: (msg: string) => void;
}

export function StaffRolePortalView({
  staffAccount,
  isPreviewMode = false,
  onExitPreview,
  onSignOut,
  onShowToast,
}: StaffRolePortalViewProps) {
  const [refreshTick, setRefreshTick] = useState(0);
  const [supportReply, setSupportReply] = useState('');
  const [maintDraft, setMaintDraft] = useState(
    () => loadAdminConfig().systemSettings.maintenanceBanner || 'Sistemdə texniki yoxlama aparılır.'
  );
  const [partnerName, setPartnerName] = useState('');
  const [partnerAddress, setPartnerAddress] = useState('');
  const [campaignTitle, setCampaignTitle] = useState('');
  const [campaignBody, setCampaignBody] = useState('');
  const [campaignTargetRole, setCampaignTargetRole] = useState('all');
  const [campaignCity, setCampaignCity] = useState('Bakı');
  const [disputeNote, setDisputeNote] = useState('');
  const [kycNote, setKycNote] = useState('');

  const bump = () => setRefreshTick((t) => t + 1);
  void refreshTick;

  const tpl = STAFF_ROLE_TEMPLATES[staffAccount.roleId];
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
  const validTabIds = [...authorizedModules.map((m) => m.id), 'profile'];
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
  const kycMap = loadKycRecords();
  const campaigns = loadMarketingCampaigns();
  const disputes = loadDisputeResolutions();
  const allStaff = loadStaffAccounts();
  const onlineUsersCount = users.filter((u) => presenceMap[u.uid]?.online).length;
  const lowStarReviews = reviews.filter((r) => r.stars <= 2);
  const telemetry = getLiveTelemetrySnapshot({
    onlineUsersCount,
    registeredUsersCount: users.length,
    activeOpsCount:
      jobs.filter((j) => j.status === 'open' || j.status === 'assigned').length + callouts.length,
    unresolvedErrorsCount: unresolvedErrors.length,
    missingReceiptsCount: missingReceipts.length,
  });
  const audits = perms.viewAuditLogs ? readAuditEvents().slice(0, 20) : [];
  const adminCfg = loadAdminConfig();
  const isMaintOn = Boolean(adminCfg.systemSettings.maintenanceBanner?.trim());

  const actorUid = `staff_${staffAccount.id}`;

  const countEnabledPerms = STAFF_PERMISSION_META.filter((p) => perms[p.key]).length;

  return (
    <div
      data-testid="staff-role-portal"
      data-staff-role={staffAccount.roleId}
      className="wl-admin-cockpit min-h-full w-full max-w-[1600px] mx-auto overflow-x-hidden flex flex-col bg-[#060B15] text-slate-100 p-2 lg:p-5 space-y-2.5 lg:space-y-4"
    >
      {/* Top Role Header */}
      <header
        className="rounded-2xl bg-[#0B1220] border-2 p-3 space-y-2"
        style={{ borderColor: tpl.accentHex }}
      >
        <div className="flex items-start justify-between gap-2">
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
            <h1 className="font-display text-sm sm:text-base font-black text-white leading-snug">
              {tpl.title}
            </h1>
            <p className="text-[11px] text-slate-300 truncate">
              Əməkdaş: <strong className="text-white">{staffAccount.fullName}</strong> · Növbə:{' '}
              {staffAccount.shiftLabel || tpl.defaultShift}
            </p>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {isPreviewMode && onExitPreview && (
              <button
                type="button"
                data-testid="staff-portal-exit-preview-btn"
                onClick={onExitPreview}
                className="!min-w-0 !min-h-8 px-2 py-1 rounded-xl bg-[#10233D] border border-[#38BDF8] text-sky-200 text-[10px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Geri</span>
              </button>
            )}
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
            {onSignOut && !isPreviewMode && (
              <button
                type="button"
                data-testid="staff-portal-signout-btn"
                onClick={onSignOut}
                className="!min-w-0 !min-h-8 px-2.5 py-1 rounded-xl bg-[#2A121B] border border-[#EF4444] text-rose-200 text-[10px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Çıxış</span>
              </button>
            )}
          </div>
        </div>

        {perms.viewOverviewKpis && (
          <div className="grid grid-cols-3 gap-1.5 pt-1 border-t border-[#1E293B]">
            <div className="rounded-xl bg-[#111B2E] border border-[#38BDF8]/50 px-2 py-1.5">
              <p className="text-[9px] text-slate-400">Üzvlər / Onlayn</p>
              <p className="font-mono text-xs font-black text-sky-300">
                {users.length} / {onlineUsersCount}
              </p>
            </div>
            <div className="rounded-xl bg-[#111B2E] border border-[#10B981]/50 px-2 py-1.5">
              <p className="text-[9px] text-slate-400">Açıq / İcra Elan</p>
              <p className="font-mono text-xs font-black text-emerald-300">
                {jobs.filter((j) => j.status === 'open').length} /{' '}
                {jobs.filter((j) => j.status === 'assigned').length}
              </p>
            </div>
            <div className="rounded-xl bg-[#111B2E] border border-[#FACC15]/50 px-2 py-1.5">
              <p className="text-[9px] text-slate-400">İcralarım / Səlahiyyət</p>
              <p className="font-mono text-xs font-black text-amber-300">
                {staffAccount.handledCount} · {countEnabledPerms}/20
              </p>
            </div>
          </div>
        )}
      </header>

      {/* Role-Scoped Swipeable Navigation */}
      <nav
        data-testid="staff-portal-tabs"
        aria-label="Şöbə bölmələri"
        className="flex items-center gap-1.5 overflow-x-auto wl-hide-scrollbar pb-0.5 touch-pan-x"
      >
        {authorizedModules.map((mod) => {
          const isActive = activeTab === mod.id;
          return (
            <button
              key={mod.id}
              type="button"
              data-testid={`staff-tab-${mod.id}`}
              onClick={() => setSelectedTab(mod.id)}
              style={{
                borderColor: isActive ? mod.accentHex : '#293A57',
                backgroundColor: isActive ? '#162033' : '#0E1729',
              }}
              className={`!min-w-0 !min-h-9 shrink-0 px-3 py-1.5 rounded-xl border-2 text-[11px] font-extrabold cursor-pointer ${
                isActive ? 'text-white' : 'text-slate-300'
              }`}
            >
              {mod.label}
            </button>
          );
        })}
        <button
          type="button"
          data-testid="staff-tab-profile"
          onClick={() => setSelectedTab('profile')}
          className={`!min-w-0 !min-h-9 shrink-0 px-3 py-1.5 rounded-xl border-2 text-[11px] font-extrabold cursor-pointer ${
            activeTab === 'profile'
              ? 'bg-[#162033] border-[#FACC15] text-amber-200'
              : 'bg-[#0E1729] border-[#293A57] text-slate-300'
          }`}
        >
          Profil &amp; İcazələrim
        </button>
      </nav>

      {/* Module Workspace */}
      <main className="flex-1 min-w-0 space-y-2.5 pb-4">
        {authorizedModules.length === 0 && activeTab !== 'profile' && (
          <div className="rounded-2xl bg-[#111B2E] border-2 border-[#EF4444] p-4 text-center space-y-1.5">
            <ShieldAlert className="w-6 h-6 text-rose-400 mx-auto" />
            <p className="text-xs font-extrabold text-rose-200">
              Hazırda bu hesab üçün aktiv bölmə açılmayıb
            </p>
            <p className="text-[11px] text-slate-400">
              Admin və ya Super Admin "Yetkiləndir" panelindən icazələri aktiv etdikdə bölmələr dərhal görünəcək.
            </p>
          </div>
        )}

        {/* 1. LIVE SUPPORT CHATS */}
        {activeTab === 'support_chats' && perms.viewLiveSupportChats && (
          <section
            data-testid="staff-module-support_chats"
            className="rounded-2xl bg-[#111B2E] border-2 border-[#38BDF8] p-3 space-y-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xs font-black text-sky-300 inline-flex items-center gap-1.5">
                <Headphones className="w-4 h-4" />
                <span>Canlı Dəstək Növbəsi ({supportMsgs.length})</span>
              </h2>
              <span className="text-[10px] text-slate-400">Real vaxt mesaj axını</span>
            </div>

            <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
              {supportMsgs.map((msg) => (
                <div
                  key={msg.id}
                  className={`p-2 rounded-xl border text-xs ${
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
              <div className="flex gap-1.5 pt-1 border-t border-[#293A57]">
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
                    appendSupportMessage('agent', `[${staffAccount.fullName}] ${supportReply.trim()}`);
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
            )}
          </section>
        )}

        {/* 2. DISPATCH & LOGISTICS */}
        {activeTab === 'dispatch' && perms.dispatchCouriersWorkers && (
          <section
            data-testid="staff-module-dispatch"
            className="rounded-2xl bg-[#111B2E] border-2 border-[#06B6D4] p-3 space-y-2.5"
          >
            <h2 className="text-xs font-black text-cyan-300 inline-flex items-center gap-1.5">
              <Truck className="w-4 h-4" />
              <span>Dispetçer &amp; Kuryer / İş Axını ({callouts.length} çağırış · {jobs.filter((j) => j.status === 'open').length} açıq elan)</span>
            </h2>
            {callouts.length === 0 ? (
              <p className="text-xs text-slate-400">Hazırda aktiv kuryer çağırışı yoxdur.</p>
            ) : (
              <div className="space-y-2">
                {callouts.map((c) => (
                  <div
                    key={c.id}
                    className="p-2.5 rounded-xl bg-[#0E1729] border border-[#06B6D4]/50 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-extrabold text-white truncate">
                        {c.courierName} · {c.courierPlate}
                      </p>
                      <p className="text-[10.5px] text-cyan-300 truncate">
                        {c.storeName} · {formatCalloutStatusAz(c.status)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        adminUpdateCourierCalloutStatus(c.id, 'stop', actorUid);
                        incrementStaffHandledCount(staffAccount.id);
                        bump();
                        onShowToast('Çağırış statusu çatdı/dayandırıldı kimi yeniləndi');
                      }}
                      className="!min-w-0 !min-h-7 px-2 py-1 rounded-lg bg-[#2A220B] border border-[#FACC15] text-amber-200 text-[10px] font-extrabold shrink-0 cursor-pointer"
                    >
                      Tamamla / Saxla
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* 3. SYSTEM TELEMETRY & ERRORS */}
        {activeTab === 'telemetry' && perms.viewSystemTelemetryErrors && (
          <section
            data-testid="staff-module-telemetry"
            className="rounded-2xl bg-[#111B2E] border-2 border-[#0EA5E9] p-3 space-y-2.5"
          >
            <h2 className="text-xs font-black text-sky-300 inline-flex items-center gap-1.5">
              <Wrench className="w-4 h-4" />
              <span>Sistem Sürəti &amp; Texniki Nəzarət (Ping: {telemetry.pingMs} ms)</span>
            </h2>
            <div className="grid grid-cols-3 gap-1.5 text-center">
              <div className="p-2 rounded-xl bg-[#0E1729] border border-[#38BDF8]/40">
                <p className="text-[9.5px] text-slate-400">CPU Yükü</p>
                <p className="font-mono text-xs font-black text-sky-300">{telemetry.cpuPercent}%</p>
              </div>
              <div className="p-2 rounded-xl bg-[#0E1729] border border-[#10B981]/40">
                <p className="text-[9.5px] text-slate-400">RAM</p>
                <p className="font-mono text-xs font-black text-emerald-300">{telemetry.ramPercent}%</p>
              </div>
              <div className="p-2 rounded-xl bg-[#0E1729] border border-[#EF4444]/40">
                <p className="text-[9.5px] text-slate-400">Açıq Xəta</p>
                <p className="font-mono text-xs font-black text-rose-300">{unresolvedErrors.length}</p>
              </div>
            </div>

            {perms.toggleMaintenanceMode && (
              <div className="p-2.5 rounded-xl bg-[#0E1729] border border-[#FACC15]/50 space-y-1.5">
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
                  className="w-full h-8 px-2 rounded-lg bg-[#081121] border border-[#334155] text-xs text-slate-100"
                />
              </div>
            )}

            {unresolvedErrors.map((err) => (
              <div
                key={err.id}
                className="p-2 rounded-xl bg-[#2A121B] border border-[#EF4444]/50 flex items-center justify-between gap-2 text-xs"
              >
                <div className="min-w-0">
                  <p className="font-extrabold text-white truncate">{err.title}</p>
                  <p className="text-[10.5px] text-rose-200 truncate">{err.details}</p>
                </div>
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
            ))}
          </section>
        )}

        {/* 4. KYC DOCUMENT VERIFICATION */}
        {activeTab === 'kyc' && perms.verifyKycDocuments && (
          <section
            data-testid="staff-module-kyc"
            className="rounded-2xl bg-[#111B2E] border-2 border-[#F97316] p-3 space-y-2.5"
          >
            <h2 className="text-xs font-black text-orange-300 inline-flex items-center gap-1.5">
              <UserCheck className="w-4 h-4" />
              <span>KYC Sənəd &amp; Profil Verifikasiyası ({users.length} üzv)</span>
            </h2>
            <input
              type="text"
              value={kycNote}
              onChange={(e) => setKycNote(e.target.value)}
              placeholder="Yoxlama qeydi (istəyə bağlı)..."
              className="w-full h-8 px-2.5 rounded-xl bg-[#081121] border border-[#334155] text-xs text-slate-100"
            />
            {users.length === 0 ? (
              <p className="text-xs text-slate-400">Hazırda qeydiyyatlı istifadəçi yoxdur.</p>
            ) : (
              <div className="space-y-1.5">
                {users.slice(0, 15).map((u) => {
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
            className="rounded-2xl bg-[#111B2E] border-2 border-[#F59E0B] p-3 space-y-2.5"
          >
            <h2 className="text-xs font-black text-amber-300 inline-flex items-center gap-1.5">
              <Building2 className="w-4 h-4" />
              <span>Market ({stores.length}), Şirkət ({companies.length}) &amp; Sifarişlər ({orders.length})</span>
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
              <input
                type="text"
                value={partnerName}
                onChange={(e) => setPartnerName(e.target.value)}
                placeholder="Yeni şirkət / obyekt adı..."
                className="h-8 px-2.5 rounded-xl bg-[#081121] border border-[#334155] text-xs text-slate-100"
              />
              <input
                type="text"
                value={partnerAddress}
                onChange={(e) => setPartnerAddress(e.target.value)}
                placeholder="Ünvan..."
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
                      voen: '0000000000',
                      address: partnerAddress.trim() || 'Bakı, Azərbaycan',
                      leaderOrManager: staffAccount.fullName,
                      phone: '',
                    },
                    actorUid
                  );
                  incrementStaffHandledCount(staffAccount.id);
                  setPartnerName('');
                  setPartnerAddress('');
                  bump();
                  onShowToast('Yeni tərəfdaş obyekti əlavə edildi');
                }}
                className="!min-w-0 min-h-8 px-3 rounded-xl bg-[#2A220B] border border-[#FACC15] text-amber-200 text-xs font-extrabold cursor-pointer"
              >
                + Obyekt Əlavə Et
              </button>
            </div>
            <div className="space-y-1.5">
              {stores.slice(0, 6).map((st) => (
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
          </section>
        )}

        {/* 6. ANALYTICS & PDF EXPORTS */}
        {activeTab === 'analytics' && perms.viewAnalyticsReports && (
          <section
            data-testid="staff-module-analytics"
            className="rounded-2xl bg-[#111B2E] border-2 border-[#EC4899] p-3 space-y-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xs font-black text-pink-300 inline-flex items-center gap-1.5">
                <FileText className="w-4 h-4" />
                <span>Tələb &amp; Performans Analitikası</span>
              </h2>
              {perms.exportPdfReports && (
                <button
                  type="button"
                  data-testid="staff-export-pdf-btn"
                  onClick={() => {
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
                      openJobsCount: jobs.filter((j) => j.status === 'open').length,
                      assignedJobsCount: jobs.filter((j) => j.status === 'assigned').length,
                      completedJobsCount: jobs.filter((j) => j.status === 'completed').length,
                      ordersCount: orders.length,
                      receiptsCount: receipts.length,
                      missingReceiptsCount: missingReceipts.length,
                      walletTurnoverAzn: Number(
                        wallet.transactions.reduce((s, t) => s + Math.abs(t.amount || 0), 0).toFixed(2)
                      ),
                      activeSanctionsCount: sanctions.filter((s) => s.active).length,
                      systemErrorsCount: unresolvedErrors.length,
                      auditsCount: audits.length,
                    });
                    onShowToast('Analitik PDF hesabat endirildi');
                  }}
                  className="!min-w-0 !min-h-7 px-2.5 py-1 rounded-lg bg-[#0E2A2F] border border-[#10B981] text-emerald-200 text-[10px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Download className="w-3 h-3" />
                  <span>PDF İxrac</span>
                </button>
              )}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-xs">
              <div className="p-2 rounded-xl bg-[#0E1729] border border-[#293A57]">
                <p className="text-[9.5px] text-slate-400">Tamamlanmış Elan</p>
                <p className="font-mono text-sm font-black text-emerald-300">
                  {jobs.filter((j) => j.status === 'completed').length}
                </p>
              </div>
              <div className="p-2 rounded-xl bg-[#0E1729] border border-[#293A57]">
                <p className="text-[9.5px] text-slate-400">Ləğv Edilən</p>
                <p className="font-mono text-sm font-black text-rose-300">
                  {jobs.filter((j) => j.status === 'cancelled').length}
                </p>
              </div>
              <div className="p-2 rounded-xl bg-[#0E1729] border border-[#293A57]">
                <p className="text-[9.5px] text-slate-400">Orta Reytinq</p>
                <p className="font-mono text-sm font-black text-amber-300">
                  {reviews.length > 0
                    ? (reviews.reduce((s, r) => s + r.stars, 0) / reviews.length).toFixed(1)
                    : '5.0'} ★
                </p>
              </div>
              <div className="p-2 rounded-xl bg-[#0E1729] border border-[#293A57]">
                <p className="text-[9.5px] text-slate-400">Kampaniyalar</p>
                <p className="font-mono text-sm font-black text-pink-300">{campaigns.length}</p>
              </div>
            </div>
          </section>
        )}

        {/* 7. MARKETING CAMPAIGNS */}
        {activeTab === 'campaigns' && perms.sendMarketingCampaigns && (
          <section
            data-testid="staff-module-campaigns"
            className="rounded-2xl bg-[#111B2E] border-2 border-[#D946EF] p-3 space-y-2.5"
          >
            <h2 className="text-xs font-black text-fuchsia-300 inline-flex items-center gap-1.5">
              <Megaphone className="w-4 h-4" />
              <span>Hədəfli Kampaniya &amp; Bildiriş Göndər</span>
            </h2>
            <div className="space-y-2">
              <input
                type="text"
                data-testid="staff-campaign-title-input"
                value={campaignTitle}
                onChange={(e) => setCampaignTitle(e.target.value)}
                placeholder="Kampaniya başlığı..."
                className="w-full h-8 px-2.5 rounded-xl bg-[#081121] border border-[#334155] text-xs text-slate-100"
              />
              <div className="grid grid-cols-2 gap-1.5">
                <select
                  value={campaignTargetRole}
                  onChange={(e) => setCampaignTargetRole(e.target.value)}
                  className="h-8 px-2 rounded-xl bg-[#081121] border border-[#334155] text-xs text-slate-100"
                >
                  <option value="all">Bütün İstifadəçilər</option>
                  <option value="worker">Yalnız Ustalar</option>
                  <option value="employer">Yalnız İş Sahibləri</option>
                  <option value="delivery">Yalnız Kuryerlər</option>
                  <option value="market">Marketlər</option>
                </select>
                <input
                  type="text"
                  value={campaignCity}
                  onChange={(e) => setCampaignCity(e.target.value)}
                  placeholder="Şəhər..."
                  className="h-8 px-2 rounded-xl bg-[#081121] border border-[#334155] text-xs text-slate-100"
                />
              </div>
              <textarea
                rows={2}
                value={campaignBody}
                onChange={(e) => setCampaignBody(e.target.value)}
                placeholder="Bildiriş mətni..."
                className="w-full p-2 rounded-xl bg-[#081121] border border-[#334155] text-xs text-slate-100"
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
                className="!min-w-0 min-h-9 px-3 rounded-xl bg-[#24143A] border-2 border-[#D946EF] text-fuchsia-200 text-xs font-extrabold cursor-pointer"
              >
                Kampaniyanı Göndər
              </button>
            </div>
            {campaigns.slice(0, 4).map((c) => (
              <div key={c.id} className="p-2 rounded-xl bg-[#0E1729] border border-[#293A57] text-xs">
                <p className="font-extrabold text-white">{c.title}</p>
                <p className="text-[10.5px] text-slate-300">
                  {c.city} · {c.body}
                </p>
              </div>
            ))}
          </section>
        )}

        {/* 8. FINANCE & RECEIPTS */}
        {activeTab === 'finance' && perms.viewFinanceTransfers && (
          <section
            data-testid="staff-module-finance"
            className="rounded-2xl bg-[#111B2E] border-2 border-[#10B981] p-3 space-y-2.5"
          >
            <h2 className="text-xs font-black text-emerald-300 inline-flex items-center gap-1.5">
              <Landmark className="w-4 h-4" />
              <span>Maliyyə Köçürmələri ({wallet.transactions.length}) &amp; Çatışmayan Qaimə ({missingReceipts.length})</span>
            </h2>
            {missingReceipts.length > 0 && (
              <div className="space-y-1.5">
                {missingReceipts.map((m) => (
                  <div
                    key={m.id}
                    className="p-2 rounded-xl bg-[#2A121B] border border-[#EF4444]/60 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-rose-200 truncate">{m.title}</p>
                      <p className="text-[10px] text-rose-300 truncate">{m.reason}</p>
                    </div>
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
                        className="!min-w-0 !min-h-7 px-2 py-1 rounded-lg bg-[#0E2A2F] border border-[#10B981] text-emerald-200 text-[10px] font-extrabold shrink-0 cursor-pointer"
                      >
                        Qaimə Yarat
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
            <div className="space-y-1.5">
              {wallet.transactions.slice(0, 8).map((tx) => (
                <div
                  key={tx.id}
                  className="p-2 rounded-xl bg-[#0E1729] border border-[#293A57] flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-white truncate">{tx.title}</p>
                    <p className="text-[10px] text-slate-400 truncate">
                      {tx.bankName || tx.method} · {tx.receiptStatus === 'issued' ? 'Çek var ✓' : 'Çeksiz'}
                    </p>
                  </div>
                  <span className="font-mono font-black text-emerald-300 shrink-0">
                    {tx.amount} ₼
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* 9. MODERATION & SAFETY */}
        {activeTab === 'moderation' && perms.moderateJobsReviews && (
          <section
            data-testid="staff-module-moderation"
            className="rounded-2xl bg-[#111B2E] border-2 border-[#EF4444] p-3 space-y-2.5"
          >
            <h2 className="text-xs font-black text-rose-300 inline-flex items-center gap-1.5">
              <BriefcaseBusiness className="w-4 h-4" />
              <span>Elan &amp; Rəy Moderasiyası ({jobs.length} elan)</span>
            </h2>
            {jobs.length === 0 ? (
              <p className="text-xs text-slate-400">Moderasiya üçün aktiv elan yoxdur.</p>
            ) : (
              <div className="space-y-1.5">
                {jobs.slice(0, 8).map((j) => (
                  <div
                    key={j.id}
                    className="p-2 rounded-xl bg-[#0E1729] border border-[#293A57] flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-extrabold text-white truncate">
                        #{j.jobNumber} · {j.title}
                      </p>
                      <p className="text-[10px] text-slate-400 truncate">
                        {j.employerName} · {formatJobStatusAz(j.status)} · {j.price} {j.currencySymbol}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {perms.applyUserSanctions && (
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
          </section>
        )}

        {/* 10. DISPUTES & ARBITRATION */}
        {activeTab === 'disputes' && perms.resolveDisputesArbitration && (
          <section
            data-testid="staff-module-disputes"
            className="rounded-2xl bg-[#111B2E] border-2 border-[#A855F7] p-3 space-y-2.5"
          >
            <h2 className="text-xs font-black text-purple-300 inline-flex items-center gap-1.5">
              <Gavel className="w-4 h-4" />
              <span>Mübahisə &amp; Arbitraj Qərarları ({lowStarReviews.length} aşağı rəy · {disputes.length} qərar)</span>
            </h2>
            <div className="flex gap-1.5">
              <input
                type="text"
                value={disputeNote}
                onChange={(e) => setDisputeNote(e.target.value)}
                placeholder="Arbitraj qərar qeydini yazın..."
                className="flex-1 min-w-0 h-8 px-2.5 rounded-xl bg-[#081121] border border-[#334155] text-xs text-slate-100"
              />
              <button
                type="button"
                onClick={() => {
                  if (!disputeNote.trim()) return;
                  recordDisputeResolution({
                    targetId: `case_${Date.now().toString(36)}`,
                    summary: disputeNote.trim(),
                    decision: 'settled',
                    actorUid,
                  });
                  incrementStaffHandledCount(staffAccount.id);
                  setDisputeNote('');
                  bump();
                  onShowToast('Arbitraj qərarı qeydə alındı');
                }}
                className="!min-w-0 min-h-8 px-3 rounded-xl bg-[#24143A] border border-[#A855F7] text-purple-200 text-xs font-extrabold cursor-pointer shrink-0"
              >
                Qərar Ver
              </button>
            </div>
            {disputes.slice(0, 6).map((d) => (
              <div key={d.id} className="p-2 rounded-xl bg-[#0E1729] border border-[#A855F7]/40 text-xs">
                <p className="font-bold text-white">{d.summary}</p>
                <p className="text-[10px] text-purple-300">Qərar: {d.decision} · {new Date(d.createdAtIso).toLocaleDateString('az-AZ')}</p>
              </div>
            ))}
          </section>
        )}

        {/* 11. HR & SHIFTS */}
        {activeTab === 'hr' && perms.manageStaffShiftsHr && (
          <section
            data-testid="staff-module-hr"
            className="rounded-2xl bg-[#111B2E] border-2 border-[#14B8A6] p-3 space-y-2.5"
          >
            <h2 className="text-xs font-black text-teal-300 inline-flex items-center gap-1.5">
              <Users className="w-4 h-4" />
              <span>HR Heyət &amp; Növbə Cədvəli ({allStaff.length} əməkdaş)</span>
            </h2>
            <div className="space-y-1.5">
              {allStaff.map((s) => {
                const roleTpl = STAFF_ROLE_TEMPLATES[s.roleId];
                return (
                  <div
                    key={s.id}
                    className="p-2.5 rounded-xl bg-[#0E1729] border border-[#293A57] flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-extrabold text-white truncate">
                        {s.fullName}{' '}
                        <span className="font-mono text-[10px] text-slate-400">({s.login})</span>
                      </p>
                      <p className="text-[10px]" style={{ color: roleTpl.accentHex }}>
                        {roleTpl.shortTitle} · Növbə: {s.shiftLabel || roleTpl.defaultShift} · İcra: {s.handledCount}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const nextShift = s.shiftLabel === '21:00–06:00' ? '09:00–18:00' : '21:00–06:00';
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
                            shiftLabel: nextShift,
                          },
                          actorUid
                        );
                        bump();
                        onShowToast(`${s.fullName} növbəsi yeniləndi: ${nextShift}`);
                      }}
                      className="!min-w-0 !min-h-7 px-2 py-1 rounded-lg bg-[#0E2A2F] border border-[#14B8A6] text-teal-200 text-[10px] font-extrabold shrink-0 cursor-pointer"
                    >
                      Növbə Dəyiş
                    </button>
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
            className="rounded-2xl bg-[#111B2E] border-2 border-[#FACC15] p-3 space-y-2.5"
          >
            <h2 className="text-xs font-black text-amber-300 inline-flex items-center gap-1.5">
              <ClipboardCheck className="w-4 h-4" />
              <span>Direktor · Strateji İcra Xülasəsi</span>
            </h2>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="p-2.5 rounded-xl bg-[#0E1729] border border-[#10B981]/60">
                <p className="text-[10px] text-slate-400">Ümumi Dövriyyə</p>
                <p className="font-mono text-base font-black text-emerald-300">
                  {wallet.transactions.reduce((s, t) => s + Math.abs(t.amount || 0), 0).toFixed(2)} ₼
                </p>
              </div>
              <div className="p-2.5 rounded-xl bg-[#0E1729] border border-[#38BDF8]/60">
                <p className="text-[10px] text-slate-400">Komissiya Dərəcəsi</p>
                <p className="font-mono text-base font-black text-sky-300">
                  {adminCfg.featureControls.commissionPercent}%
                </p>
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
            {perms.viewAuditLogs && audits.length > 0 && (
              <div className="p-2.5 rounded-xl bg-[#0E1729] border border-[#334155] space-y-1">
                <p className="text-[10.5px] font-black text-slate-200">Son Audit Hərəkətləri</p>
                {audits.slice(0, 5).map((ev) => (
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
            className="rounded-2xl bg-[#111B2E] border-2 border-[#38BDF8] p-3 space-y-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xs font-black text-sky-300 inline-flex items-center gap-1.5">
                <Sliders className="w-4 h-4" />
                <span>Mənim Vəzifə Səlahiyyətlərim ({countEnabledPerms}/20)</span>
              </h2>
              <span className="text-[10px] text-slate-400">
                Admin tərəfindən tənzimlənir
              </span>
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
                    <span className="font-bold truncate">{p.label}</span>
                    {enabled ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    ) : (
                      <AlertTriangle className="w-3.5 h-3.5 text-slate-600 shrink-0" />
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
