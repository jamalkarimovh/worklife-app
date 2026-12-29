import { useMemo, useState } from 'react';
import {
  Activity,
  Archive,
  ArrowLeft,
  ArrowLeftRight,
  Ban,
  Bot,
  Download,
  FileJson,
  Lock,
  LogOut,
  MapPin,
  Plus,
  RefreshCw,
  ScrollText,
  Search,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Unlock,
} from 'lucide-react';
import {
  readAuditEvents,
  repairAuditChain,
  verifyAuditChain,
} from '../../core/security.ts';
import { getLiveTelemetrySnapshot } from '../../services/liveTelemetry.ts';
import {
  adminApplyUserSanction,
  adminLiftUserSanction,
  loadAdminConfig,
  loadUserSanctions,
  toggleMaintenanceBanner,
} from '../../services/store/adminStore.ts';
import { loadCourierCallouts } from '../../services/store/courierStore.ts';
import { loadJobs } from '../../services/store/jobsStore.ts';
import { loadAllMarketStores } from '../../services/store/marketStore.ts';
import {
  blockIpAddress,
  createSecurityIncident,
  exportSecuritySocReportCsv,
  exportSecuritySocReportJson,
  loadSecuritySocState,
  SECURITY_SEVERITY_LABELS,
  SECURITY_THREAT_LABELS,
  toggleSecurityLockdown,
  unblockIpAddress,
  updateSecurityDefensePolicy,
  updateSecurityIncidentStatus,
  type SecurityIncidentItem,
  type SecuritySeverity,
  type SecurityThreatType,
} from '../../services/store/securitySocStore.ts';
import type { StaffMemberAccount } from '../../services/store/staffRolesStore.ts';
import { SectionCloseButton } from '../../shared/components/SectionCloseButton.tsx';
import { loadOnlinePresenceMap, loadRegisteredUserDirectory } from '../auth/AuthContext.tsx';
import { AdminArchiveSection } from './AdminArchiveSection.tsx';
import { AdminCornerHelp, type AdminCornerHelpKey } from './adminCornerHelp.tsx';
import { AdminLiveMapSection } from './AdminLiveMapSection.tsx';
import { AdminLiveMetricsGrid } from './AdminLiveMetricsGrid.tsx';
import { AdminLiveTopologyCard } from './AdminLiveTopologyCard.tsx';
import { AdminSpeedometerGauge } from './AdminSpeedometerGauge.tsx';
import { SecurityAgentAiView, SecurityDetectiveAiView } from './SecurityAiEnginesPanel.tsx';
import { StaffExchangeHubPanel } from './StaffExchangeHubPanel.tsx';

interface SecurityDefensePortalViewProps {
  staffAccount: StaffMemberAccount;
  isPreviewMode?: boolean;
  onOpenAdminOverview?: () => void;
  onExitPreview?: () => void;
  onClose?: () => void;
  onSignOut?: () => void;
  onShowToast: (msg: string) => void;
}

type SocTabId =
  | 'overview'
  | 'agent_ai'
  | 'detective_ai'
  | 'threats'
  | 'map_devices'
  | 'audit'
  | 'sanctions'
  | 'lockdown'
  | 'exchange'
  | 'archive';

const SOC_NAV_ITEMS: Array<{
  id: SocTabId;
  label: string;
  helpKey: AdminCornerHelpKey;
  icon: typeof Shield;
}> = [
  { id: 'overview', label: 'Admin Əsas & Sistem', helpKey: 'sec_admin_overview', icon: Activity },
  { id: 'agent_ai', label: 'AI AGENT · Müdafiə', helpKey: 'sec_ai_agent', icon: Bot },
  { id: 'detective_ai', label: 'AI DEDEKTİV · Təhqiqat', helpKey: 'sec_ai_detective', icon: ShieldAlert },
  { id: 'threats', label: 'Kiber Hücumlar & Təhdid', helpKey: 'sec_threats', icon: ShieldAlert },
  { id: 'map_devices', label: 'Canlı Xəritə & Cihaz IP', helpKey: 'sec_topology_map', icon: MapPin },
  { id: 'audit', label: 'Audit & Hash Zənciri', helpKey: 'sec_audit_chain', icon: ScrollText },
  { id: 'sanctions', label: 'IP Blok & Sanksiyalar', helpKey: 'sec_ip_sanctions', icon: Ban },
  { id: 'lockdown', label: 'Fövqəladə Kilid & Müdafiə', helpKey: 'sec_lockdown', icon: Lock },
  { id: 'exchange', label: 'Vəzifə Mübadiləsi', helpKey: 'staff_exchange_hub', icon: ArrowLeftRight },
  { id: 'archive', label: 'Təhlükəsizlik Arxivi', helpKey: 'tab_archive', icon: Archive },
];

const SEVERITY_BADGE: Record<SecuritySeverity, string> = {
  critical: 'bg-red-500/20 text-red-300 border-red-500/45',
  high: 'bg-orange-500/20 text-orange-300 border-orange-500/45',
  medium: 'bg-amber-500/20 text-amber-300 border-amber-500/45',
  low: 'bg-sky-500/20 text-sky-300 border-sky-500/45',
};

function triggerBlobDownload(content: string, filename: string, mime: string) {
  if (typeof document === 'undefined') return;
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function SecurityDefensePortalView({
  staffAccount,
  isPreviewMode,
  onOpenAdminOverview,
  onExitPreview,
  onClose,
  onSignOut,
  onShowToast,
}: SecurityDefensePortalViewProps) {
  const [activeTab, setActiveTab] = useState<SocTabId>('overview');
  const [tick, setTick] = useState(0);
  const [focusedDeviceId, setFocusedDeviceId] = useState<string | null>(null);
  const [auditQuery, setAuditQuery] = useState('');

  // New Incident form
  const [incType, setIncType] = useState<SecurityThreatType>('brute_force');
  const [incSeverity, setIncSeverity] = useState<SecuritySeverity>('high');
  const [incTitle, setIncTitle] = useState('');
  const [incIp, setIncIp] = useState('');
  const [incDetails, setIncDetails] = useState('');

  // IP block form
  const [blockIp, setBlockIp] = useState('');
  const [blockReason, setBlockReason] = useState('');

  // Lockdown reason
  const [lockReason, setLockReason] = useState('Kritik kiber təhdid / sistem müdafiəsi');
  const [detectivePrefill, setDetectivePrefill] = useState('');
  const [rateLimitDraft, setRateLimitDraft] = useState(() => String(loadSecuritySocState().rateLimitRpm));

  const refresh = () => setTick((t) => t + 1);

  const soc = useMemo(() => {
    void tick;
    return loadSecuritySocState();
  }, [tick]);

  const users = useMemo(() => {
    void tick;
    return loadRegisteredUserDirectory();
  }, [tick]);

  const onlineMap = useMemo(() => {
    void tick;
    return loadOnlinePresenceMap();
  }, [tick]);

  const onlineUidSet = useMemo(
    () => new Set(users.filter((u) => Boolean(onlineMap[u.uid]?.online)).map((u) => u.uid)),
    [onlineMap, users]
  );

  const jobs = useMemo(() => {
    void tick;
    return loadJobs();
  }, [tick]);

  const callouts = useMemo(() => {
    void tick;
    return loadCourierCallouts();
  }, [tick]);

  const stores = useMemo(() => {
    void tick;
    return loadAllMarketStores();
  }, [tick]);

  const telemetry = useMemo(() => {
    void tick;
    return getLiveTelemetrySnapshot({
      onlineUsersCount: onlineUidSet.size,
      registeredUsersCount: users.length,
      activeOpsCount: jobs.filter((j) => j.status === 'open' || j.status === 'assigned').length + callouts.length,
      unresolvedErrorsCount: soc.incidents.filter((i) => i.status !== 'closed').length,
      missingReceiptsCount: 0,
    });
  }, [callouts.length, jobs, onlineUidSet.size, soc.incidents, tick, users.length]);

  const auditEvents = useMemo(() => {
    void tick;
    return readAuditEvents();
  }, [tick]);

  const chainCheck = useMemo(() => {
    void tick;
    return verifyAuditChain();
  }, [tick]);

  const sanctions = useMemo(() => {
    void tick;
    return loadUserSanctions();
  }, [tick]);

  const adminConfig = useMemo(() => {
    void tick;
    return loadAdminConfig();
  }, [tick]);

  const filteredAudit = useMemo(() => {
    const q = auditQuery.trim().toLowerCase();
    if (!q) return auditEvents.slice(0, 60);
    return auditEvents
      .filter(
        (ev) =>
          (ev.summary || '').toLowerCase().includes(q) ||
          (ev.action || '').toLowerCase().includes(q) ||
          (ev.targetId || '').toLowerCase().includes(q) ||
          (ev.actorUid || '').toLowerCase().includes(q)
      )
      .slice(0, 60);
  }, [auditEvents, auditQuery]);

  const openIncidentsCount = soc.incidents.filter((i) => i.status !== 'closed').length;
  const activeBlockedIpsCount = soc.blockedIps.filter((b) => b.active).length;
  const activeSanctionsCount = sanctions.filter((s) => s.active).length;
  const maintenanceOn = Boolean(adminConfig.systemSettings.maintenanceBanner?.trim());

  const securityScore = Math.max(
    1,
    Math.min(
      10,
      Math.round(
        10 -
          (chainCheck.valid ? 0 : 3) -
          Math.min(4, soc.incidents.filter((i) => i.severity === 'critical' && i.status !== 'closed').length * 2) -
          (soc.firewallStrictMode ? 0 : 1) -
          (soc.xssGuardActive ? 0 : 1)
      )
    )
  );

  const handleCreateIncident = () => {
    if (!incTitle.trim() && !incIp.trim()) {
      onShowToast('Hadisə başlığı və ya IP ünvanı daxil edin.');
      return;
    }
    const created = createSecurityIncident(
      {
        type: incType,
        severity: incSeverity,
        title: incTitle.trim() || SECURITY_THREAT_LABELS[incType],
        details: incDetails.trim() || 'SOC monitorinqi tərəfindən aşkarlandı.',
        sourceIp: incIp.trim() || '185.0.0.0',
      },
      staffAccount.id
    );
    setIncTitle('');
    setIncIp('');
    setIncDetails('');
    refresh();
    onShowToast(`SOC hadisəsi yaradıldı: ${created.code}`);
  };

  const handleBlockIp = (ipToBlock: string, reasonText: string) => {
    const entry = blockIpAddress(ipToBlock, reasonText, staffAccount.id, staffAccount.fullName);
    if (entry) {
      setBlockIp('');
      setBlockReason('');
      refresh();
      onShowToast(`IP bloklandı: ${entry.ip}`);
    } else {
      onShowToast('Düzgün IP ünvanı daxil edin.');
    }
  };

  const handleRepairChain = () => {
    repairAuditChain();
    refresh();
    onShowToast('SHA-256 Audit zənciri yoxlanıldı və təmir edildi.');
  };

  const handleJumpAdminOverview = () => {
    if (onOpenAdminOverview) {
      onOpenAdminOverview();
    } else {
      setActiveTab('overview');
      onShowToast('Admin Əsas canlı sistem göstəriciləri açıldı.');
    }
  };

  const handleExportJson = () => {
    const json = exportSecuritySocReportJson(soc, chainCheck.valid, auditEvents.length);
    triggerBlobDownload(json, `worklife-soc-report-${new Date().toISOString().slice(0, 10)}.json`, 'application/json;charset=utf-8;');
    onShowToast('SOC JSON hesabatı endirildi.');
  };

  const handleExportCsv = () => {
    const csv = exportSecuritySocReportCsv(soc.incidents);
    triggerBlobDownload(csv, `worklife-soc-incidents-${new Date().toISOString().slice(0, 10)}.csv`, 'text/csv;charset=utf-8;');
    onShowToast('SOC CSV hesabatı endirildi.');
  };

  return (
    <div
      data-testid="security-defense-portal"
      data-staff-role="security_cyber"
      className={`fixed inset-0 z-[65] bg-[#060C16] text-slate-100 flex flex-col overflow-hidden ${
        isPreviewMode ? 'pt-7' : ''
      }`}
    >
      {/* Top Header */}
      <header className="shrink-0 bg-[#081220] border-b border-cyan-500/30 px-3 py-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-cyan-500/20 border border-cyan-400/50 flex items-center justify-center shrink-0">
            <Shield className="w-4 h-4 text-cyan-300" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xs sm:text-sm font-black text-slate-100 truncate">
                TƏHLÜKƏSİZLİK & KİBER MÜDAFİƏ PANELİ (SOC)
              </h1>
              <span
                data-testid="security-status-badge"
                className={`px-2 py-0.5 rounded-full text-[9.5px] font-black border ${
                  soc.lockdownEnabled
                    ? 'bg-red-500/20 text-red-300 border-red-500/60'
                    : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                }`}
              >
                {soc.lockdownEnabled ? 'FÖVQƏLADƏ KİLİD AKTİV' : 'SOC MÜDAFİƏ · AKTİV'}
              </span>
            </div>
            <div className="text-[10px] text-slate-400 truncate">
              {staffAccount.fullName} ({staffAccount.login}) · {staffAccount.shiftLabel || '24/7 SOC'}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <div className="relative">
            <button
              type="button"
              data-testid="security-jump-admin-overview"
              onClick={handleJumpAdminOverview}
              className="pl-5 pr-2.5 h-8 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] font-black inline-flex items-center gap-1 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Admin Əsas Bölməsinə Keç
            </button>
            <AdminCornerHelp k="sec_admin_overview" className="top-0.5 left-0.5" />
          </div>
          <div className="relative">
            <button
              type="button"
              onClick={refresh}
              className="pl-5 pr-2.5 h-8 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600/70 text-[11px] font-bold text-slate-200 inline-flex items-center gap-1 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Yenilə
            </button>
            <AdminCornerHelp k="admin_top_sync_btn" className="top-0.5 left-0.5" />
          </div>
          <div className="relative">
            <button
              type="button"
              data-testid="security-export-json-btn"
              onClick={handleExportJson}
              className="pl-5 pr-2.5 h-8 rounded-xl bg-cyan-600/20 hover:bg-cyan-600/35 border border-cyan-500/40 text-[11px] font-bold text-cyan-200 inline-flex items-center gap-1 cursor-pointer"
            >
              <FileJson className="w-3.5 h-3.5" />
              JSON
            </button>
            <AdminCornerHelp k="sec_export" className="top-0.5 left-0.5" />
          </div>
          <div className="relative">
            <button
              type="button"
              onClick={handleExportCsv}
              className="pl-5 pr-2.5 h-8 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/35 border border-emerald-500/40 text-[11px] font-bold text-emerald-200 inline-flex items-center gap-1 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              CSV
            </button>
            <AdminCornerHelp k="sec_export" className="top-0.5 left-0.5" />
          </div>
          {(onClose || onExitPreview) && (
            <SectionCloseButton
              testId="security-portal-close-btn"
              variant="dark"
              label="SOC Panelini bağla"
              onClick={() => {
                if (onExitPreview) onExitPreview();
                else if (onClose) onClose();
              }}
            />
          )}
        </div>
      </header>

      {/* Body Layout: Sidebar + Content */}
      <div className="flex-1 min-h-0 flex flex-row overflow-hidden">
        {/* Sidebar */}
        <aside className="w-[180px] sm:w-[225px] shrink-0 bg-[#08111E] border-r border-cyan-500/20 flex flex-col overflow-y-auto p-2 gap-1">
          {SOC_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <div key={item.id} className="relative">
                <button
                  type="button"
                  data-testid={`security-nav-${item.id}`}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full pl-5 pr-2.5 py-2.5 rounded-xl border text-left text-[11px] font-bold flex items-center gap-2 cursor-pointer transition ${
                    active
                      ? 'bg-cyan-500/20 border-cyan-400/60 text-cyan-200'
                      : 'bg-transparent border-transparent text-slate-400 hover:bg-slate-800/50 hover:text-slate-100'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
                <AdminCornerHelp k={item.helpKey} className="top-1 left-1" />
              </div>
            );
          })}

          {onSignOut && (
            <div className="mt-auto pt-3 border-t border-slate-800">
              <button
                type="button"
                data-testid="security-signout-btn"
                onClick={onSignOut}
                className="w-full px-3 py-2 rounded-xl bg-rose-600/15 hover:bg-rose-600/30 border border-rose-500/35 text-xs font-bold text-rose-300 inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Çıxış
              </button>
            </div>
          )}
        </aside>

        {/* Main Workspace */}
        <main className="flex-1 min-w-0 overflow-y-auto p-3 sm:p-4 space-y-4">
          {/* Top KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-2.5">
            {[
              { label: 'Müdafiə Skoru', value: `${securityScore}/10`, color: securityScore >= 8 ? 'text-emerald-300' : 'text-amber-300' },
              { label: 'Açıq Kiber Təhdid', value: String(openIncidentsCount), color: openIncidentsCount > 0 ? 'text-rose-300' : 'text-emerald-300' },
              { label: 'Bloklu IP Ünvan', value: String(activeBlockedIpsCount), color: 'text-orange-300' },
              { label: 'Audit Zənciri', value: chainCheck.valid ? 'Təsdiqli ✓' : 'Pozuntu!', color: chainCheck.valid ? 'text-emerald-300' : 'text-rose-400' },
              { label: 'Qoşulu Cihazlar', value: String(telemetry.connectedDevices.length), color: 'text-cyan-300' },
            ].map((kpi) => (
              <div key={kpi.label} className="rounded-xl border border-slate-700/70 bg-[#0B1726] p-3">
                <div className="text-[10px] font-semibold text-slate-400">{kpi.label}</div>
                <div className={`text-xl font-black mt-0.5 ${kpi.color}`}>{kpi.value}</div>
              </div>
            ))}
          </div>

          {/* TAB 1: ADMIN OVERVIEW & LIVE SYSTEM TELEMETRY */}
          {activeTab === 'overview' && (
            <div data-testid="security-tab-overview" className="space-y-4">
              <AdminSpeedometerGauge
                score={securityScore}
                activeUsersCount={onlineUidSet.size}
                newUsers24hCount={users.length}
                systemErrorsCount={openIncidentsCount + (chainCheck.valid ? 0 : 1)}
                missingReceiptsCount={0}
                latencyMs={telemetry.apiAvgMs}
                telemetry={telemetry}
                onOpenSystemErrors={() => setActiveTab('threats')}
                onSelectMetric={() => setActiveTab('threats')}
              />
              <AdminLiveMetricsGrid telemetry={telemetry} />
              <AdminLiveTopologyCard
                telemetry={telemetry}
                registeredUsersCount={users.length}
                onlineUsersCount={onlineUidSet.size}
                unresolvedErrorsCount={openIncidentsCount}
                onShowDeviceOnMap={(dev) => {
                  setFocusedDeviceId(dev.clientId);
                  setActiveTab('map_devices');
                }}
                onFindInAudit={(code) => {
                  setAuditQuery(code);
                  setActiveTab('audit');
                }}
                onTriggerSync={refresh}
              />
            </div>
          )}

          {/* TAB 1B: AI ENGINE "AGENT" (AUTONOMOUS DEFENSE) */}
          {activeTab === 'agent_ai' && (
            <SecurityAgentAiView
              soc={soc}
              staffAccount={staffAccount}
              connectedDevices={telemetry.connectedDevices}
              systemErrorsCount={openIncidentsCount}
              onRefresh={refresh}
              onShowToast={onShowToast}
              onInvestigateTarget={(target) => {
                setDetectivePrefill(target);
                setActiveTab('detective_ai');
              }}
            />
          )}

          {/* TAB 1C: AI ENGINE "DEDEKTİV" (ATTACKER INTELLIGENCE) */}
          {activeTab === 'detective_ai' && (
            <SecurityDetectiveAiView
              key={detectivePrefill || 'det_default'}
              soc={soc}
              staffAccount={staffAccount}
              connectedDevices={telemetry.connectedDevices}
              users={users}
              sanctions={sanctions}
              initialQuery={detectivePrefill}
              onRefresh={refresh}
              onShowToast={onShowToast}
            />
          )}

          {/* TAB 2: CYBER ATTACKS & THREAT MONITOR (SIEM) */}
          {activeTab === 'threats' && (
            <div data-testid="security-tab-threats" className="space-y-3">
              <div className="relative rounded-2xl border border-rose-500/35 bg-[#0B1624] p-4 space-y-2.5">
                <AdminCornerHelp k="sec_new_incident" className="top-1.5 left-1.5" />
                <div className="pl-5 text-xs font-black text-rose-300 uppercase">
                  + Yeni Kiber Hücum / Təhlükəsizlik Hadisəsi Yarat (SIEM)
                </div>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
                  <select
                    data-testid="soc-inc-type"
                    value={incType}
                    onChange={(e) => setIncType(e.target.value as SecurityThreatType)}
                    className="rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-slate-100"
                  >
                    {(Object.keys(SECURITY_THREAT_LABELS) as SecurityThreatType[]).map((t) => (
                      <option key={t} value={t}>
                        {SECURITY_THREAT_LABELS[t]}
                      </option>
                    ))}
                  </select>
                  <select
                    data-testid="soc-inc-severity"
                    value={incSeverity}
                    onChange={(e) => setIncSeverity(e.target.value as SecuritySeverity)}
                    className="rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-slate-100"
                  >
                    {(Object.keys(SECURITY_SEVERITY_LABELS) as SecuritySeverity[]).map((s) => (
                      <option key={s} value={s}>
                        {SECURITY_SEVERITY_LABELS[s]}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    data-testid="soc-inc-ip"
                    value={incIp}
                    onChange={(e) => setIncIp(e.target.value)}
                    placeholder="Mənbə IP (məs: 185.44.12.9)"
                    className="rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-slate-100 font-mono"
                  />
                  <button
                    type="button"
                    data-testid="soc-create-incident-btn"
                    onClick={handleCreateIncident}
                    className="rounded-xl bg-rose-500 hover:bg-rose-400 text-white text-xs font-black inline-flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Hadisəni Qeydə Al
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  <input
                    type="text"
                    data-testid="soc-inc-title"
                    value={incTitle}
                    onChange={(e) => setIncTitle(e.target.value)}
                    placeholder="Hadisə başlığı..."
                    className="rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-slate-100"
                  />
                  <input
                    type="text"
                    value={incDetails}
                    onChange={(e) => setIncDetails(e.target.value)}
                    placeholder="Texniki detal / təhlil..."
                    className="rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-slate-100"
                  />
                </div>
              </div>

              <div className="rounded-2xl border border-slate-700/70 bg-[#0B1624] p-4 space-y-2">
                <div className="text-xs font-black text-slate-200">
                  Kiber Hadisələr Jurnalı ({soc.incidents.length})
                </div>
                {soc.incidents.length === 0 ? (
                  <div className="text-xs text-emerald-300/90 py-4 text-center">
                    Aktiv kiber hücum və ya açıq SOC hadisəsi qeydə alınmayıb. Sistem qorunur.
                  </div>
                ) : (
                  soc.incidents.map((inc) => (
                    <div
                      key={inc.id}
                      data-testid={`soc-incident-${inc.code}`}
                      className="rounded-xl border border-slate-700/70 bg-slate-900/60 p-3 flex flex-wrap items-center justify-between gap-2"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-[11px] font-black text-cyan-300">{inc.code}</span>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${SEVERITY_BADGE[inc.severity]}`}>
                            {SECURITY_SEVERITY_LABELS[inc.severity]}
                          </span>
                          <span className="font-mono text-[10.5px] text-amber-300">IP: {inc.sourceIp}</span>
                          <span className="text-[10px] text-slate-400">{inc.status}</span>
                        </div>
                        <div className="text-xs font-bold text-slate-100 mt-1">{inc.title}</div>
                        <div className="text-[11px] text-slate-400">{inc.details}</div>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <div className="relative">
                          <button
                            type="button"
                            data-testid={`soc-detective-${inc.code}`}
                            onClick={() => {
                              setDetectivePrefill(inc.sourceIp);
                              setActiveTab('detective_ai');
                            }}
                            className="pl-5 pr-2.5 py-1 rounded-lg bg-purple-600/25 hover:bg-purple-600/40 border border-purple-500/45 text-[10.5px] font-bold text-purple-200 cursor-pointer"
                          >
                            Dedektivlə Araşdır
                          </button>
                          <AdminCornerHelp k="sec_ai_detective" className="top-0.5 left-0.5" />
                        </div>
                        <div className="relative">
                          <button
                            type="button"
                            onClick={() => handleBlockIp(inc.sourceIp, inc.title)}
                            className="pl-5 pr-2.5 py-1 rounded-lg bg-orange-600/20 hover:bg-orange-600/35 border border-orange-500/40 text-[10.5px] font-bold text-orange-200 cursor-pointer"
                          >
                            IP Blokla
                          </button>
                          <AdminCornerHelp k="sec_ip_block_btn" className="top-0.5 left-0.5" />
                        </div>
                        {(['investigating', 'mitigated', 'closed'] as SecurityIncidentItem['status'][]).map((st) => (
                          <button
                            key={st}
                            type="button"
                            data-testid={`soc-status-${inc.code}-${st}`}
                            onClick={() => {
                              updateSecurityIncidentStatus(inc.id, st, staffAccount.id, staffAccount.fullName);
                              refresh();
                              if (st === 'closed') {
                                onShowToast(`${inc.code} bağlandı və Təhlükəsizlik Arxivinə göndərildi.`);
                              }
                            }}
                            className={`px-2 py-1 rounded-lg text-[10px] font-bold border cursor-pointer ${
                              inc.status === st
                                ? 'bg-cyan-500/25 text-cyan-200 border-cyan-400/60'
                                : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-slate-100'
                            }`}
                          >
                            {st === 'investigating' ? 'Araşdır' : st === 'mitigated' ? 'Zərərsiz' : 'Bağla'}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* TAB 3: LIVE MAP & CONNECTED DEVICES */}
          {activeTab === 'map_devices' && (
            <div data-testid="security-tab-map" className="space-y-3">
              <AdminLiveMapSection
                devices={telemetry.connectedDevices}
                focusedDeviceId={focusedDeviceId}
                onFocusDevice={setFocusedDeviceId}
                users={users}
                onlineUidSet={onlineUidSet}
                jobs={jobs}
                callouts={callouts}
                stores={stores}
                onShowToast={onShowToast}
              />
              {telemetry.connectedDevices.length > 0 && (
                <div className="rounded-2xl border border-slate-700/70 bg-[#0B1624] p-4 space-y-2">
                  <div className="text-xs font-black text-cyan-300">Qoşulu Cihazlar & Sürətli IP Bloku</div>
                  {telemetry.connectedDevices.map((d) => (
                    <div
                      key={d.clientId}
                      className="rounded-xl bg-slate-900/60 border border-slate-700/60 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs"
                    >
                      <div>
                        <span className="font-bold text-slate-100">{d.userAgentShort}</span>
                        <span className="font-mono text-amber-300 ml-2">{d.ip}</span>
                        <span className="text-slate-400 ml-2">({d.cityLabel || 'Azərbaycan'})</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setDetectivePrefill(d.ip);
                            setActiveTab('detective_ai');
                          }}
                          className="px-2.5 py-1 rounded-lg bg-purple-600/25 hover:bg-purple-600/40 border border-purple-500/45 text-[10.5px] font-bold text-purple-200 cursor-pointer"
                        >
                          Dedektiv
                        </button>
                        <button
                          type="button"
                          onClick={() => handleBlockIp(d.ip, `Cihaz bloku: ${d.userAgentShort}`)}
                          className="px-2.5 py-1 rounded-lg bg-rose-600/20 hover:bg-rose-600/35 border border-rose-500/40 text-[10.5px] font-bold text-rose-200 cursor-pointer"
                        >
                          IP-ni Blokla
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 4: CRYPTOGRAPHIC AUDIT CHAIN */}
          {activeTab === 'audit' && (
            <div data-testid="security-tab-audit" className="space-y-3">
              <div className="rounded-2xl border border-emerald-500/35 bg-[#0B1624] p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <ShieldCheck className={`w-6 h-6 ${chainCheck.valid ? 'text-emerald-400' : 'text-rose-400'}`} />
                  <div>
                    <div className="text-sm font-black text-slate-100">
                      SHA-256 Kriptoqrafik Audit Zənciri:{' '}
                      <span className={chainCheck.valid ? 'text-emerald-300' : 'text-rose-400'}>
                        {chainCheck.valid ? 'BÜTÖVDÜR ✓' : `POZUNTU (#${chainCheck.brokenSequence ?? 0})`}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Ümumi qeyd: {auditEvents.length} · Bütün əməliyyatlar vaxt möhürü və hash ilə qorunur.
                    </div>
                  </div>
                </div>
                <div className="relative">
                  <button
                    type="button"
                    data-testid="soc-repair-audit-btn"
                    onClick={handleRepairChain}
                    className="pl-5 pr-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black cursor-pointer"
                  >
                    Zənciri Yoxla & Təmir Et
                  </button>
                  <AdminCornerHelp k="sec_audit_repair" className="top-1 left-1" />
                </div>
              </div>

              <div className="rounded-2xl border border-slate-700/70 bg-[#0B1624] p-4 space-y-2.5">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={auditQuery}
                    onChange={(e) => setAuditQuery(e.target.value)}
                    placeholder="Audit qeydlərində kod, akt, IP və ya istifadəçi axtar..."
                    className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-slate-100"
                  />
                </div>
                <div className="space-y-1.5 max-h-[420px] overflow-y-auto">
                  {filteredAudit.map((ev) => (
                    <div
                      key={ev.id}
                      className="rounded-lg bg-slate-900/60 border border-slate-800 px-3 py-2 text-[11px] flex flex-wrap items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <span className="font-mono text-cyan-300 font-bold mr-2">{ev.action}</span>
                        <span className="text-slate-200">{ev.summary}</span>
                      </div>
                      <span className="text-[10px] text-slate-500 font-mono">
                        {ev.timestampIso.slice(0, 19).replace('T', ' ')}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: IP BLOCKLIST & USER SANCTIONS */}
          {activeTab === 'sanctions' && (
            <div data-testid="security-tab-sanctions" className="space-y-3">
              <div className="rounded-2xl border border-orange-500/35 bg-[#0B1624] p-4 space-y-2.5">
                <div className="text-xs font-black text-orange-300 uppercase">IP Ünvan Bloklama</div>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    data-testid="soc-block-ip-input"
                    value={blockIp}
                    onChange={(e) => setBlockIp(e.target.value)}
                    placeholder="IP ünvanı (məs: 192.168.1.99)"
                    className="w-64 rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-slate-100 font-mono"
                  />
                  <input
                    type="text"
                    value={blockReason}
                    onChange={(e) => setBlockReason(e.target.value)}
                    placeholder="Bloklama səbəbi..."
                    className="flex-1 min-w-[200px] rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-slate-100"
                  />
                  <div className="relative">
                    <button
                      type="button"
                      data-testid="soc-block-ip-btn"
                      onClick={() => handleBlockIp(blockIp, blockReason)}
                      className="pl-5 pr-4 py-2 rounded-xl bg-orange-500 hover:bg-orange-400 text-slate-950 text-xs font-black cursor-pointer"
                    >
                      IP Blokla
                    </button>
                    <AdminCornerHelp k="sec_ip_block_btn" className="top-1 left-1" />
                  </div>
                </div>
                <div className="space-y-1.5">
                  {soc.blockedIps.map((b) => (
                    <div
                      key={b.id}
                      data-testid={`soc-blocked-ip-${b.ip}`}
                      className="rounded-xl bg-slate-900/60 border border-slate-700/60 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs"
                    >
                      <div>
                        <span className="font-mono font-black text-orange-300 mr-2">{b.ip}</span>
                        <span className="text-slate-300">{b.reason}</span>
                        <span className={`ml-2 text-[10px] font-bold ${b.active ? 'text-rose-300' : 'text-slate-500'}`}>
                          {b.active ? '(Aktiv blok)' : '(Qaldırılıb)'}
                        </span>
                      </div>
                      {b.active && (
                        <button
                          type="button"
                          onClick={() => {
                            unblockIpAddress(b.id, staffAccount.id);
                            refresh();
                            onShowToast(`IP bloku qaldırıldı: ${b.ip}`);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/35 border border-emerald-500/40 text-[10.5px] font-bold text-emerald-200 cursor-pointer"
                        >
                          Bloku Qaldır
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-700/70 bg-[#0B1624] p-4 space-y-2">
                <div className="text-xs font-black text-slate-200">
                  İstifadəçi Sanksiyaları (Aktiv: {activeSanctionsCount})
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {users.slice(0, 12).map((u) => (
                    <div
                      key={u.uid}
                      className="rounded-xl bg-slate-900/60 border border-slate-700/60 p-2.5 flex items-center justify-between gap-2 text-xs"
                    >
                      <span className="font-bold text-slate-100 truncate">{u.displayName}</span>
                      <button
                        type="button"
                        onClick={() => {
                          adminApplyUserSanction({
                            targetUid: u.uid,
                            targetName: u.displayName,
                            kind: 'ban_timed',
                            durationLabel: '24 saat',
                            reason: 'SOC təhlükəsizlik tədbiri',
                            actorUid: staffAccount.id,
                          });
                          refresh();
                          onShowToast(`${u.displayName} üçün 24s blok tətbiq edildi.`);
                        }}
                        className="px-2 py-1 rounded-lg bg-rose-600/20 hover:bg-rose-600/35 border border-rose-500/40 text-[10px] font-bold text-rose-200 cursor-pointer shrink-0"
                      >
                        24s Blok
                      </button>
                    </div>
                  ))}
                </div>
                {sanctions.filter((s) => s.active).length > 0 && (
                  <div className="pt-2 space-y-1.5 border-t border-slate-800">
                    {sanctions
                      .filter((s) => s.active)
                      .map((s) => (
                        <div
                          key={s.id}
                          className="rounded-lg bg-rose-950/30 border border-rose-500/30 px-3 py-1.5 flex items-center justify-between text-xs"
                        >
                          <span>
                            <b className="text-rose-200">{s.targetName}</b> — {s.reason}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              adminLiftUserSanction(s.id, staffAccount.id);
                              refresh();
                              onShowToast('Sanksiya qaldırıldı.');
                            }}
                            className="px-2 py-0.5 rounded bg-emerald-600/25 border border-emerald-500/40 text-[10px] font-bold text-emerald-200 cursor-pointer"
                          >
                            Qaldır
                          </button>
                        </div>
                      ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 6: EMERGENCY LOCKDOWN & DEFENSE POLICY */}
          {activeTab === 'lockdown' && (
            <div data-testid="security-tab-lockdown" className="space-y-3">
              <div
                className={`rounded-2xl border p-4 space-y-3 ${
                  soc.lockdownEnabled
                    ? 'border-red-500 bg-red-950/30'
                    : 'border-amber-500/40 bg-[#0B1624]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {soc.lockdownEnabled ? (
                      <Lock className="w-5 h-5 text-red-400" />
                    ) : (
                      <Unlock className="w-5 h-5 text-emerald-400" />
                    )}
                    <h3 className="text-sm font-black text-slate-100">
                      Fövqəladə Kilid Rejimi (Emergency Lockdown)
                    </h3>
                  </div>
                  <button
                    type="button"
                    data-testid="soc-toggle-lockdown-btn"
                    onClick={() => {
                      const next = !soc.lockdownEnabled;
                      toggleSecurityLockdown(next, lockReason, staffAccount.id);
                      refresh();
                      onShowToast(
                        next
                          ? 'FÖVQƏLADƏ KİLİD AKTİVLƏŞDİRİLDİ!'
                          : 'Fövqəladə kilid rejimi söndürüldü.'
                      );
                    }}
                    className={`px-4 py-2 rounded-xl text-xs font-black cursor-pointer ${
                      soc.lockdownEnabled
                        ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                        : 'bg-red-600 hover:bg-red-500 text-white'
                    }`}
                  >
                    {soc.lockdownEnabled ? 'Kilidi Söndür' : 'Fövqəladə Kilidi Aktiv Et'}
                  </button>
                </div>
                <input
                  type="text"
                  value={lockReason}
                  onChange={(e) => setLockReason(e.target.value)}
                  className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-slate-100"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => {
                      updateSecurityDefensePolicy(
                        { firewallStrictMode: !soc.firewallStrictMode },
                        staffAccount.id
                      );
                      refresh();
                    }}
                    className={`w-full rounded-2xl border p-4 pl-6 text-left cursor-pointer ${
                      soc.firewallStrictMode
                        ? 'bg-emerald-500/10 border-emerald-500/45 text-emerald-200'
                        : 'bg-slate-900 border-slate-700 text-slate-300'
                    }`}
                  >
                    <div className="text-xs font-black">Firewall Sərt Rejim</div>
                    <div className="text-lg font-black mt-1">
                      {soc.firewallStrictMode ? 'AKTİV ✓' : 'Normal'}
                    </div>
                  </button>
                  <AdminCornerHelp k="sec_firewall_toggle" className="top-1.5 left-1.5" />
                </div>
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => {
                      updateSecurityDefensePolicy(
                        { xssGuardActive: !soc.xssGuardActive },
                        staffAccount.id
                      );
                      refresh();
                    }}
                    className={`w-full rounded-2xl border p-4 pl-6 text-left cursor-pointer ${
                      soc.xssGuardActive
                        ? 'bg-cyan-500/10 border-cyan-500/45 text-cyan-200'
                        : 'bg-slate-900 border-slate-700 text-slate-300'
                    }`}
                  >
                    <div className="text-xs font-black">XSS & Link Qoruması</div>
                    <div className="text-lg font-black mt-1">
                      {soc.xssGuardActive ? 'AKTİV ✓' : 'Passiv'}
                    </div>
                  </button>
                  <AdminCornerHelp k="sec_xss_toggle" className="top-1.5 left-1.5" />
                </div>
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => {
                      toggleMaintenanceBanner({
                        enabled: !maintenanceOn,
                        message: 'SOC təhlükəsizlik yoxlaması aparılır.',
                        actorUid: staffAccount.id,
                      });
                      refresh();
                      onShowToast(maintenanceOn ? 'Texniki baxım söndürüldü.' : 'Texniki baxım aktiv edildi.');
                    }}
                    className={`w-full rounded-2xl border p-4 pl-6 text-left cursor-pointer ${
                      maintenanceOn
                        ? 'bg-amber-500/15 border-amber-500/45 text-amber-200'
                        : 'bg-slate-900 border-slate-700 text-slate-300'
                    }`}
                  >
                    <div className="text-xs font-black">Texniki Baxım Elanı</div>
                    <div className="text-lg font-black mt-1">{maintenanceOn ? 'AKTİV' : 'Sönülü'}</div>
                  </button>
                  <AdminCornerHelp k="sec_maint_toggle" className="top-1.5 left-1.5" />
                </div>
              </div>

              <div className="relative rounded-2xl border border-cyan-500/35 bg-[#0B1624] p-4 pl-6 flex flex-wrap items-center justify-between gap-3">
                <AdminCornerHelp k="sec_rate_limit" className="top-1.5 left-1.5" />
                <div>
                  <div className="text-xs font-black text-cyan-300">Rate-Limit (Dəqiqədə Maks. Sorğu / IP)</div>
                  <div className="text-[11px] text-slate-400">Cari hədd: {soc.rateLimitRpm} rpm (tövsiyə: 60–240 rpm)</div>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={20}
                    max={2000}
                    data-testid="soc-rate-limit-input"
                    value={rateLimitDraft}
                    onChange={(e) => setRateLimitDraft(e.target.value)}
                    className="w-28 rounded-xl bg-slate-900 border border-slate-700 px-3 py-1.5 text-xs text-slate-100 font-mono"
                  />
                  <button
                    type="button"
                    data-testid="soc-rate-limit-save-btn"
                    onClick={() => {
                      updateSecurityDefensePolicy(
                        { rateLimitRpm: Number(rateLimitDraft) || 120 },
                        staffAccount.id
                      );
                      refresh();
                      onShowToast(`Rate-Limit yeniləndi: ${rateLimitDraft} rpm`);
                    }}
                    className="px-3.5 py-1.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-black cursor-pointer"
                  >
                    Tətbiq Et
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 7: STAFF EXCHANGE */}
          {activeTab === 'exchange' && (
            <StaffExchangeHubPanel
              currentRole="security_cyber"
              currentActorName={staffAccount.fullName}
              actorUid={staffAccount.id}
              onShowToast={onShowToast}
            />
          )}

          {/* TAB 8: SECURITY ARCHIVE */}
          {activeTab === 'archive' && (
            <AdminArchiveSection
              actorUid={staffAccount.id}
              actorName={staffAccount.fullName}
              isSuperAdmin={false}
              initialCategory="security"
              onShowToast={onShowToast}
              onJumpToAudit={(q) => {
                setAuditQuery(q);
                setActiveTab('audit');
              }}
            />
          )}
        </main>
      </div>
    </div>
  );
}
