import { useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  BookOpen,
  Clock,
  Download,
  Lock,
  MapPin,
  Megaphone,
  MessageSquare,
  PhoneCall,
  RefreshCw,
  Repeat2,
  Send,
  ShieldAlert,
  Sparkles,
  Store,
  Truck,
  Users,
} from 'lucide-react';
import { AZERBAIJAN_REGIONS, type PortalId } from '../../core/countryConfig.ts';
import {
  acknowledgeShiftHandover,
  buildOperatorDailyReportCsv,
  completeOperatorCallback,
  createOperatorEscalation,
  createShiftHandover,
  detectBusyMarkets,
  detectSlaDelays,
  detectSuspiciousActivity,
  detectVehicleMismatches,
  emergencySwapJobWorker,
  loadOperatorCallbacks,
  loadOperatorSosAlerts,
  loadOperatorTeamChat,
  loadRegionalBroadcasts,
  loadShiftHandovers,
  OPERATOR_SOP_PLAYBOOK,
  reportSuspiciousAccountToAdmin,
  requestPinQrOperatorAssist,
  scheduleOperatorCallback,
  sendOperatorTeamMessage,
  sendRegionalBroadcast,
  triggerOperatorSosAlert,
  updateOperatorSosStatus,
  upgradeCourierCalloutVehicle,
  type CourierCallout,
  type JobListing,
  type MarketStoreItem,
  type MaterialOrder,
  type OperatorDailyTask,
  type OperatorEscalationItem,
  type OperatorSipCall,
  type OperatorSupportTicket,
  type OperatorTicketRole,
  type CourierVehicleType,
  type StaffMemberAccount,
  type TeamChatChannel,
} from '../../services/worklifeStore.ts';
import { SectionCloseButton } from '../../shared/components/SectionCloseButton.tsx';
import { AdminInfoHelpButton } from './AdminInfoHelpButton.tsx';
import { OPERATOR_HELP_CATALOG, type OperatorHelpKey } from './operatorHelpCatalog.ts';

export type CommandHubTab = 'crisis' | 'shift' | 'team' | 'safety';

interface OperatorCommandHubViewProps {
  initialTab?: CommandHubTab;
  staffAccount: StaffMemberAccount;
  shiftLabel: string;
  actorUid: string;
  jobs: JobListing[];
  callouts: CourierCallout[];
  orders: MaterialOrder[];
  stores: MarketStoreItem[];
  tickets: OperatorSupportTicket[];
  calls: OperatorSipCall[];
  escalations: OperatorEscalationItem[];
  tasks: OperatorDailyTask[];
  users: Array<{ uid: string; displayName: string; cityAddress?: string }>;
  workers: Array<{ uid: string; displayName: string; cityAddress?: string }>;
  onCopySopTemplate: (title: string, body: string) => void;
  onJumpToMap: () => void;
  onClose: () => void;
  onRefresh: () => void;
  onShowToast: (msg: string) => void;
}

function HubHelp({ k, className = 'top-1 left-1' }: { k: OperatorHelpKey; className?: string }) {
  return (
    <AdminInfoHelpButton
      content={OPERATOR_HELP_CATALOG[k]}
      testId={`operator-help-${k}`}
      size="micro"
      tone="white"
      className={`absolute z-10 ${className}`}
    />
  );
}

export function OperatorCommandHubView({
  initialTab = 'crisis',
  staffAccount,
  shiftLabel,
  actorUid,
  jobs,
  callouts,
  orders,
  stores,
  tickets,
  calls,
  escalations,
  tasks,
  users,
  workers,
  onCopySopTemplate,
  onJumpToMap,
  onClose,
  onRefresh,
  onShowToast,
}: OperatorCommandHubViewProps) {
  const [tab, setTab] = useState<CommandHubTab>(initialTab);

  // Crisis / Swap state
  const activeJobs = jobs.filter((j) => j.status === 'open' || j.status === 'assigned');
  const [swapJobId, setSwapJobId] = useState(activeJobs[0]?.id || '');
  const [swapWorkerUid, setSwapWorkerUid] = useState(workers[0]?.uid || '');
  const [swapReason, setSwapReason] = useState('');

  // Shift handover state
  const [toShiftLabel, setToShiftLabel] = useState('18:00 - 09:00');
  const [handoverNotes, setHandoverNotes] = useState('');

  // Callback state
  const [cbPeerName, setCbPeerName] = useState('');
  const [cbPhone, setCbPhone] = useState('+994 XX XXX XX XX');
  const [cbMinutes, setCbMinutes] = useState('10');

  // Regional broadcast state
  const [brdRegionId, setBrdRegionId] = useState('baku');
  const [brdSeverity, setBrdSeverity] = useState<'info' | 'warning' | 'urgent'>('warning');
  const [brdPortals, setBrdPortals] = useState<PortalId[]>(['worker', 'delivery']);
  const [brdMessage, setBrdMessage] = useState('');

  // QR/PIN assist state
  const [assistType, setAssistType] = useState<'job_pin' | 'courier_qr'>('job_pin');
  const [assistTarget, setAssistTarget] = useState('');
  const [assistReason, setAssistReason] = useState('');

  // Team chat state
  const [teamChannel, setTeamChannel] = useState<TeamChatChannel>('shift');
  const [teamDraft, setTeamDraft] = useState('');
  const [openSopId, setOpenSopId] = useState<string>(OPERATOR_SOP_PLAYBOOK[0].id);

  // SOS state
  const [sosName, setSosName] = useState('');
  const [sosRole, setSosRole] = useState<OperatorTicketRole>('worker');
  const [sosCity, setSosCity] = useState('Bakı');
  const [sosReason, setSosReason] = useState('');

  const slaItems = detectSlaDelays({ jobs, callouts, orders, tickets });
  const marketLoads = detectBusyMarkets({ stores, orders });
  const vehicleMismatches = detectVehicleMismatches({ orders, callouts });
  const suspiciousFlags = detectSuspiciousActivity({ jobs, users, tickets });
  const handovers = loadShiftHandovers();
  const callbacks = loadOperatorCallbacks();
  const broadcasts = loadRegionalBroadcasts();
  const teamMessages = loadOperatorTeamChat().filter((m) => m.channel === teamChannel);
  const sosAlerts = loadOperatorSosAlerts();
  const completedRatedJobs = jobs.filter((j) => j.status === 'completed').slice(0, 6);

  const handleDownloadCsv = () => {
    const csv = buildOperatorDailyReportCsv({
      operatorName: staffAccount.fullName,
      shiftLabel,
      calls,
      tickets,
      escalations,
      tasks,
      handovers,
    });
    try {
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `worklife-operator-hesabat-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch {
      // Safe in jsdom
    }
    onShowToast('Gündəlik CSV hesabatı hazırlandı və yükləndi');
  };

  const handleTogglePortal = (portal: PortalId) => {
    setBrdPortals((prev) =>
      prev.includes(portal) ? prev.filter((p) => p !== portal) : [...prev, portal]
    );
  };

  const tabs: Array<{ id: CommandHubTab; label: string; helpKey: OperatorHelpKey; badge?: number }> = [
    { id: 'crisis', label: 'SLA & Böhran Zənciri', helpKey: 'hub_tab_sla_crisis', badge: slaItems.length + vehicleMismatches.length },
    { id: 'shift', label: 'Növbə, Hesabat & Region', helpKey: 'hub_tab_shift_reports', badge: callbacks.filter((c) => c.status === 'pending').length },
    { id: 'team', label: 'Komanda Çatı & SOP', helpKey: 'hub_tab_team_sop', badge: teamMessages.length },
    { id: 'safety', label: 'Təhlükəsizlik, SOS & Gələcək', helpKey: 'hub_tab_safety_future', badge: sosAlerts.filter((a) => a.status !== 'resolved').length },
  ];

  return (
    <section
      data-testid="operator-command-hub"
      className="relative rounded-2xl bg-[#101E2B] border border-[#1B3548] p-4 pl-5 space-y-3"
    >
      <HubHelp k="nav_command_hub" className="top-1.5 left-1.5" />
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#1B3548]">
        <div>
          <h2 className="text-sm font-extrabold text-white">Əməliyyat Mərkəzi &amp; Növbə İdarəetməsi</h2>
          <p className="text-[10.5px] text-slate-400">
            SLA radarı, yedək əvəzləmə, 40 region bildirişi, CSV hesabatı, komanda çatı, SOP və SOS monitoru
          </p>
        </div>
        <SectionCloseButton variant="dark" onClick={onClose} />
      </div>

      {/* 4 Tabs */}
      <div className="flex flex-wrap items-center gap-1.5">
        {tabs.map((t) => (
          <div key={t.id} className="relative">
            <button
              type="button"
              data-testid={`operator-hub-tab-${t.id}`}
              onClick={() => setTab(t.id)}
              className={`!min-w-0 h-8 pl-4 pr-2.5 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                tab === t.id
                  ? 'bg-[#0E2B33] border-[#14B8A6] text-[#2DD4BF]'
                  : 'bg-[#08121B] border-[#1E3A4E] text-slate-300 hover:text-white'
              }`}
            >
              <span>{t.label}</span>
              {typeof t.badge === 'number' && t.badge > 0 && (
                <span className="px-1.5 rounded-full bg-[#152838] text-[9px] font-black tabular-nums">
                  {t.badge}
                </span>
              )}
            </button>
            <HubHelp k={t.helpKey} className="top-0.5 left-1" />
          </div>
        ))}
      </div>

      {/* TAB 1: SLA & CRISIS CHAIN */}
      {tab === 'crisis' && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
          {/* SLA Radar */}
          <div className="relative rounded-xl bg-[#0D1A26] border border-[#1B3548] p-3 pl-5 space-y-2">
            <HubHelp k="hub_tab_sla_crisis" />
            <h3 className="text-xs font-extrabold text-white inline-flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-[#F59E0B]" /> SLA &amp; Gecikmə Radarı ({slaItems.length})
            </h3>
            {slaItems.length === 0 ? (
              <p className="text-[11px] text-slate-400">Hazırda gecikən sifariş və ya müraciət yoxdur.</p>
            ) : (
              <div className="space-y-1.5 max-h-[240px] overflow-auto wl-desktop-scroll">
                {slaItems.map((item) => (
                  <div
                    key={`${item.kind}-${item.id}`}
                    className={`p-2 rounded-lg border flex items-center justify-between gap-2 ${
                      item.severity === 'critical'
                        ? 'bg-[#2A1519] border-[#EF4444]/60'
                        : 'bg-[#2A200E] border-[#F59E0B]/60'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold text-white truncate">{item.title}</p>
                      <p className="text-[9.5px] text-slate-300">
                        {item.targetLabel} · Gecikmə: {item.delayMinutes} dəq
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        createOperatorEscalation({
                          target: 'shift_lead',
                          summary: `SLA gecikməsi (${item.delayMinutes} dəq): ${item.title}`,
                          createdBy: staffAccount.fullName,
                          operatorId: staffAccount.id,
                          actorUid,
                        });
                        onRefresh();
                        onShowToast('SLA gecikməsi Növbə Rəhbərinə eskalasiya olundu');
                      }}
                      className="!min-w-0 h-7 px-2 rounded-lg bg-[#EF4444] text-white text-[9.5px] font-bold shrink-0 cursor-pointer"
                    >
                      Eskalasiya
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Emergency Worker Swap */}
          <div className="relative rounded-xl bg-[#0D1A26] border border-[#1B3548] p-3 pl-5 space-y-2">
            <HubHelp k="btn_emergency_swap" />
            <h3 className="text-xs font-extrabold text-white inline-flex items-center gap-1.5">
              <Repeat2 className="w-3.5 h-3.5 text-[#14B8A6]" /> Təcili Yedək Usta Əvəzləmə
            </h3>
            <p className="text-[10px] text-slate-400">
              Eyni elan nömrəsini və orderId-ni qoruyaraq gecikən ustanı yeni yedək usta ilə əvəzləyir.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <select
                data-testid="operator-swap-job-select"
                value={swapJobId || activeJobs[0]?.id || ''}
                onChange={(e) => setSwapJobId(e.target.value)}
                className="h-8 px-2 rounded-lg bg-[#08121B] border border-[#1E3A4E] text-[11px] text-slate-100"
              >
                {activeJobs.length === 0 && <option value="">Aktiv elan yoxdur</option>}
                {activeJobs.map((j) => (
                  <option key={j.id} value={j.id}>
                    #{j.jobNumber} · {j.title}
                  </option>
                ))}
              </select>
              <select
                data-testid="operator-swap-worker-select"
                value={swapWorkerUid || workers[0]?.uid || ''}
                onChange={(e) => setSwapWorkerUid(e.target.value)}
                className="h-8 px-2 rounded-lg bg-[#08121B] border border-[#1E3A4E] text-[11px] text-slate-100"
              >
                {workers.length === 0 && <option value="">Qeydiyyatlı usta yoxdur</option>}
                {workers.map((w) => (
                  <option key={w.uid} value={w.uid}>
                    {w.displayName}
                  </option>
                ))}
              </select>
            </div>
            <input
              value={swapReason}
              onChange={(e) => setSwapReason(e.target.value)}
              placeholder="Əvəzləmə səbəbi (məs. Usta 25 dəq gecikir)..."
              className="w-full h-8 px-2.5 rounded-lg bg-[#08121B] border border-[#1E3A4E] text-[11px] text-slate-100"
            />
            <button
              type="button"
              data-testid="operator-swap-submit-btn"
              onClick={() => {
                const jId = swapJobId || activeJobs[0]?.id;
                const w = workers.find((x) => x.uid === (swapWorkerUid || workers[0]?.uid));
                if (!jId || !w) {
                  onShowToast('Aktiv elan və ya yedək usta tapılmadı');
                  return;
                }
                emergencySwapJobWorker({
                  jobId: jId,
                  newWorkerId: w.uid,
                  newWorkerName: w.displayName,
                  reason: swapReason || 'Dispetçer təcili əvəzləməsi',
                  actorUid,
                });
                setSwapReason('');
                onRefresh();
                onShowToast(`Yedək usta təyin edildi: ${w.displayName}`);
              }}
              className="!min-w-0 h-8 px-3 rounded-lg bg-[#10B981] hover:bg-[#059669] text-slate-950 text-[11px] font-black cursor-pointer"
            >
              Yedək Ustanı Təyin Et
            </button>
          </div>

          {/* Market Load & Nearest Alternative */}
          <div className="relative rounded-xl bg-[#0D1A26] border border-[#1B3548] p-3 pl-5 space-y-2">
            <HubHelp k="hub_tab_sla_crisis" />
            <h3 className="text-xs font-extrabold text-white inline-flex items-center gap-1.5">
              <Store className="w-3.5 h-3.5 text-[#10B981]" /> Market Yüklülük &amp; Alternativ Market
            </h3>
            <div className="space-y-1.5 max-h-[220px] overflow-auto wl-desktop-scroll">
              {marketLoads.map((m) => (
                <div
                  key={m.store.id}
                  className="p-2 rounded-lg bg-[#08121B] border border-[#1E3A4E] flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold text-white truncate">{m.store.name}</p>
                    <p className="text-[9.5px] text-slate-400 truncate">
                      {m.nearestAltStore
                        ? `Alternativ: ${m.nearestAltStore.name} (${m.nearestAltStore.distanceKm.toFixed(1)} km)`
                        : m.store.address}
                    </p>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[9px] font-black shrink-0 ${
                      m.loadLevel === 'high'
                        ? 'bg-[#2A1519] text-[#FCA5A5]'
                        : m.loadLevel === 'medium'
                          ? 'bg-[#2A200E] text-[#FCD34D]'
                          : 'bg-[#0B2E26] text-[#34D399]'
                    }`}
                  >
                    {m.activeCount} aktiv
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Vehicle Mismatch */}
          <div className="relative rounded-xl bg-[#0D1A26] border border-[#1B3548] p-3 pl-5 space-y-2">
            <HubHelp k="btn_vehicle_upgrade" />
            <h3 className="text-xs font-extrabold text-white inline-flex items-center gap-1.5">
              <Truck className="w-3.5 h-3.5 text-[#F59E0B]" /> Nəqliyyat Uyğunluğu Xəbərdarlığı
            </h3>
            {vehicleMismatches.length === 0 ? (
              <p className="text-[11px] text-slate-400">
                Aktiv ağır yük / uyğunsuz nəqliyyat (Moto/Sedan) xəbərdarlığı yoxdur.
              </p>
            ) : (
              <div className="space-y-1.5 max-h-[220px] overflow-auto wl-desktop-scroll">
                {vehicleMismatches.map((alert) => (
                  <div
                    key={alert.calloutId}
                    className="p-2 rounded-lg bg-[#2A200E] border border-[#F59E0B]/60 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold text-white truncate">
                        {alert.courierName} ({alert.currentVehicle} → {alert.recommendedVehicle})
                      </p>
                      <p className="text-[9.5px] text-slate-300">{alert.reason}</p>
                    </div>
                    <button
                      type="button"
                      data-testid={`operator-vehicle-upgrade-btn-${alert.calloutId}`}
                      onClick={() => {
                        upgradeCourierCalloutVehicle({
                          calloutId: alert.calloutId,
                          newVehicleType: alert.recommendedVehicle as CourierVehicleType,
                          reason: alert.reason,
                          actorUid,
                        });
                        onRefresh();
                        onShowToast(`Nəqliyyat ${alert.recommendedVehicle} kateqoriyasına yeniləndi`);
                      }}
                      className="!min-w-0 h-7 px-2.5 rounded-lg bg-[#F59E0B] text-slate-950 text-[9.5px] font-black shrink-0 cursor-pointer"
                    >
                      Pikap/Yük et
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: SHIFT, REPORTS & 40-REGION BROADCAST */}
      {tab === 'shift' && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
          {/* Daily CSV Report */}
          <div className="relative rounded-xl bg-[#0D1A26] border border-[#1B3548] p-3 pl-5 space-y-2.5">
            <HubHelp k="btn_csv_export" />
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-extrabold text-white">Gündəlik Operator Hesabatı</h3>
              <button
                type="button"
                data-testid="operator-export-csv-btn"
                onClick={handleDownloadCsv}
                className="!min-w-0 h-8 px-3 rounded-lg bg-[#10B981] text-slate-950 text-[10.5px] font-black inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> CSV Yüklə
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="p-2 rounded-lg bg-[#08121B] border border-[#1E3A4E]">
                <p className="text-base font-black text-[#2DD4BF]">{tickets.length}</p>
                <p className="text-[9.5px] text-slate-400">Ümumi Bilet</p>
              </div>
              <div className="p-2 rounded-lg bg-[#08121B] border border-[#1E3A4E]">
                <p className="text-base font-black text-[#10B981]">{calls.length}</p>
                <p className="text-[9.5px] text-slate-400">SIP Zəng</p>
              </div>
              <div className="p-2 rounded-lg bg-[#08121B] border border-[#1E3A4E]">
                <p className="text-base font-black text-[#F59E0B]">{escalations.length}</p>
                <p className="text-[9.5px] text-slate-400">Eskalasiya</p>
              </div>
            </div>
          </div>

          {/* Callback Queue */}
          <div className="relative rounded-xl bg-[#0D1A26] border border-[#1B3548] p-3 pl-5 space-y-2">
            <HubHelp k="btn_callback_schedule" />
            <h3 className="text-xs font-extrabold text-white inline-flex items-center gap-1.5">
              <PhoneCall className="w-3.5 h-3.5 text-[#14B8A6]" /> Geri Zəng Taymerləri
            </h3>
            <div className="grid grid-cols-3 gap-1.5">
              <input
                value={cbPeerName}
                onChange={(e) => setCbPeerName(e.target.value)}
                placeholder="Şəxsin adı"
                className="h-8 px-2 rounded-lg bg-[#08121B] border border-[#1E3A4E] text-[10.5px] text-slate-100"
              />
              <input
                value={cbPhone}
                onChange={(e) => setCbPhone(e.target.value)}
                placeholder="+994 XX XXX XX XX"
                className="h-8 px-2 rounded-lg bg-[#08121B] border border-[#1E3A4E] text-[10.5px] text-slate-100"
              />
              <div className="flex gap-1">
                <input
                  value={cbMinutes}
                  onChange={(e) => setCbMinutes(e.target.value)}
                  className="w-14 h-8 px-2 rounded-lg bg-[#08121B] border border-[#1E3A4E] text-[10.5px] text-slate-100"
                />
                <button
                  type="button"
                  data-testid="operator-callback-add-btn"
                  onClick={() => {
                    scheduleOperatorCallback({
                      peerName: cbPeerName || 'Müştəri',
                      maskedPhone: cbPhone,
                      delayMinutes: Number(cbMinutes) || 10,
                      actorUid,
                    });
                    setCbPeerName('');
                    onRefresh();
                    onShowToast('Geri zəng taymeri əlavə edildi');
                  }}
                  className="!min-w-0 flex-1 h-8 rounded-lg bg-[#0E2B33] border border-[#14B8A6] text-[#2DD4BF] text-[10px] font-bold cursor-pointer"
                >
                  Əlavə
                </button>
              </div>
            </div>
            <div className="space-y-1 max-h-[120px] overflow-auto wl-desktop-scroll">
              {callbacks.map((c) => (
                <div
                  key={c.id}
                  className="p-1.5 rounded-lg bg-[#08121B] border border-[#1E3A4E] flex items-center justify-between gap-2 text-[10px]"
                >
                  <span className="text-slate-200 truncate">
                    {c.peerName} · {c.maskedPhone}
                  </span>
                  {c.status === 'pending' ? (
                    <button
                      type="button"
                      onClick={() => {
                        completeOperatorCallback(c.id, actorUid);
                        onRefresh();
                      }}
                      className="!min-w-0 px-2 py-0.5 rounded bg-[#10B981] text-slate-950 font-bold cursor-pointer"
                    >
                      Zəng edildi
                    </button>
                  ) : (
                    <span className="text-[#34D399] font-bold">Tamamlandı</span>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Shift Handover Journal */}
          <div className="relative rounded-xl bg-[#0D1A26] border border-[#1B3548] p-3 pl-5 space-y-2">
            <HubHelp k="btn_shift_handover" />
            <h3 className="text-xs font-extrabold text-white">Növbə Təhvil-Təslim Jurnalı</h3>
            <div className="flex gap-2">
              <input
                value={toShiftLabel}
                onChange={(e) => setToShiftLabel(e.target.value)}
                placeholder="Növbəti növbə (18:00 - 09:00)"
                className="w-40 h-8 px-2 rounded-lg bg-[#08121B] border border-[#1E3A4E] text-[10.5px] text-slate-100"
              />
              <input
                data-testid="operator-handover-notes-input"
                value={handoverNotes}
                onChange={(e) => setHandoverNotes(e.target.value)}
                placeholder="Açıq təcili işlər və qeydlər..."
                className="flex-1 h-8 px-2 rounded-lg bg-[#08121B] border border-[#1E3A4E] text-[10.5px] text-slate-100"
              />
              <button
                type="button"
                data-testid="operator-handover-submit-btn"
                onClick={() => {
                  const res = createShiftHandover({
                    fromOperator: staffAccount.fullName,
                    toShiftLabel,
                    notes: handoverNotes,
                    openTicketRefs: tickets
                      .filter((t) => t.status !== 'resolved')
                      .slice(0, 5)
                      .map((t) => t.ticketNumber),
                    openUrgentCount: tickets.filter((t) => t.urgent && t.status !== 'resolved').length,
                    actorUid,
                  });
                  if (!res) {
                    onShowToast('Təhvil-təslim qeydini daxil edin');
                    return;
                  }
                  setHandoverNotes('');
                  onRefresh();
                  onShowToast('Növbə təhvil-təslimi qeydə alındı');
                }}
                className="!min-w-0 h-8 px-3 rounded-lg bg-[#14B8A6] text-slate-950 text-[10.5px] font-black shrink-0 cursor-pointer"
              >
                Təhvil Ver
              </button>
            </div>
            <div className="space-y-1.5 max-h-[150px] overflow-auto wl-desktop-scroll">
              {handovers.map((h) => (
                <div
                  key={h.id}
                  className="p-2 rounded-lg bg-[#08121B] border border-[#1E3A4E] flex items-center justify-between gap-2 text-[10px]"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-white truncate">
                      {h.fromOperator} → {h.toShiftLabel}
                    </p>
                    <p className="text-slate-300 truncate">{h.notes}</p>
                  </div>
                  {h.acknowledgedBy ? (
                    <span className="text-[#34D399] font-bold shrink-0">Qəbul: {h.acknowledgedBy}</span>
                  ) : (
                    <button
                      type="button"
                      data-testid={`operator-handover-ack-${h.id}`}
                      onClick={() => {
                        acknowledgeShiftHandover(h.id, staffAccount.fullName, actorUid);
                        onRefresh();
                        onShowToast('Növbə təhvil-təslimi təsdiqləndi');
                      }}
                      className="!min-w-0 h-7 px-2 rounded-lg bg-[#0B2E26] border border-[#10B981] text-[#34D399] font-bold shrink-0 cursor-pointer"
                    >
                      Qəbul Et
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* 40-Region Broadcast + QR/PIN Assist */}
          <div className="space-y-3">
            <div className="relative rounded-xl bg-[#0D1A26] border border-[#1B3548] p-3 pl-5 space-y-2">
              <HubHelp k="btn_regional_broadcast" />
              <h3 className="text-xs font-extrabold text-white inline-flex items-center gap-1.5">
                <Megaphone className="w-3.5 h-3.5 text-[#F59E0B]" /> 40 Şəhər/Rayon Operativ Bildiriş
              </h3>
              <div className="flex flex-wrap gap-1.5">
                <select
                  data-testid="operator-broadcast-region-select"
                  value={brdRegionId}
                  onChange={(e) => setBrdRegionId(e.target.value)}
                  className="h-8 px-2 rounded-lg bg-[#08121B] border border-[#1E3A4E] text-[10.5px] text-slate-100"
                >
                  {AZERBAIJAN_REGIONS.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.nameAz}
                    </option>
                  ))}
                </select>
                <select
                  value={brdSeverity}
                  onChange={(e) => setBrdSeverity(e.target.value as 'info' | 'warning' | 'urgent')}
                  className="h-8 px-2 rounded-lg bg-[#08121B] border border-[#1E3A4E] text-[10.5px] text-slate-100"
                >
                  <option value="info">Məlumat</option>
                  <option value="warning">Xəbərdarlıq</option>
                  <option value="urgent">Təcili</option>
                </select>
                {(['worker', 'delivery', 'market', 'employer'] as PortalId[]).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => handleTogglePortal(p)}
                    className={`!min-w-0 h-8 px-2 rounded-lg border text-[10px] font-bold cursor-pointer ${
                      brdPortals.includes(p)
                        ? 'bg-[#0E2B33] border-[#14B8A6] text-[#2DD4BF]'
                        : 'bg-[#08121B] border-[#1E3A4E] text-slate-400'
                    }`}
                  >
                    {p === 'worker'
                      ? 'Usta'
                      : p === 'delivery'
                        ? 'Kuryer'
                        : p === 'market'
                          ? 'Market'
                          : 'İşsahibi'}
                  </button>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  data-testid="operator-broadcast-message-input"
                  value={brdMessage}
                  onChange={(e) => setBrdMessage(e.target.value)}
                  placeholder="Məs. Güclü külək səbəbindən çatdırılmada gecikmə ola bilər..."
                  className="flex-1 h-8 px-2 rounded-lg bg-[#08121B] border border-[#1E3A4E] text-[10.5px] text-slate-100"
                />
                <button
                  type="button"
                  data-testid="operator-broadcast-send-btn"
                  onClick={() => {
                    const region = AZERBAIJAN_REGIONS.find((r) => r.id === brdRegionId);
                    const sent = sendRegionalBroadcast({
                      regionId: brdRegionId,
                      regionNameAz: region?.nameAz || 'Bakı',
                      targetPortals: brdPortals,
                      severity: brdSeverity,
                      message: brdMessage,
                      senderName: staffAccount.fullName,
                      actorUid,
                    });
                    if (!sent) {
                      onShowToast('Bildiriş mətni daxil edin');
                      return;
                    }
                    setBrdMessage('');
                    onRefresh();
                    onShowToast(`${sent.regionNameAz} üzrə operativ bildiriş göndərildi`);
                  }}
                  className="!min-w-0 h-8 px-3 rounded-lg bg-[#F59E0B] text-slate-950 text-[10.5px] font-black cursor-pointer"
                >
                  Yayınla
                </button>
              </div>
              {broadcasts.length > 0 && (
                <p className="text-[9.5px] text-slate-400">
                  Son bildiriş: {broadcasts[0].regionNameAz} — {broadcasts[0].message}
                </p>
              )}
            </div>

            {/* QR / PIN Delivery Assist */}
            <div className="relative rounded-xl bg-[#0D1A26] border border-[#1B3548] p-3 pl-5 space-y-2">
              <HubHelp k="btn_pin_qr_assist" />
              <h3 className="text-xs font-extrabold text-white">QR / PIN Təhvil Dəstəyi (Auditli)</h3>
              <div className="flex flex-wrap gap-1.5">
                <select
                  value={assistType}
                  onChange={(e) => setAssistType(e.target.value as 'job_pin' | 'courier_qr')}
                  className="h-8 px-2 rounded-lg bg-[#08121B] border border-[#1E3A4E] text-[10.5px] text-slate-100"
                >
                  <option value="job_pin">İş PIN Kodu</option>
                  <option value="courier_qr">Kuryer QR Kodu</option>
                </select>
                <input
                  value={assistTarget}
                  onChange={(e) => setAssistTarget(e.target.value)}
                  placeholder="Elan / Sifariş № (#5021)"
                  className="w-36 h-8 px-2 rounded-lg bg-[#08121B] border border-[#1E3A4E] text-[10.5px] text-slate-100"
                />
                <input
                  value={assistReason}
                  onChange={(e) => setAssistReason(e.target.value)}
                  placeholder="Qısa səbəb..."
                  className="flex-1 h-8 px-2 rounded-lg bg-[#08121B] border border-[#1E3A4E] text-[10.5px] text-slate-100"
                />
                <button
                  type="button"
                  data-testid="operator-pin-assist-btn"
                  onClick={() => {
                    const res = requestPinQrOperatorAssist({
                      targetType: assistType,
                      targetId: assistTarget || 'manual_assist',
                      targetLabel: assistTarget || '#WL-TƏHVİL',
                      reason: assistReason || 'Kod təsdiqində texniki dəstək',
                      operatorName: staffAccount.fullName,
                      actorUid,
                    });
                    setAssistReason('');
                    onRefresh();
                    onShowToast(`Auditli sorğu yaradıldı: ${res.referenceCode}`);
                  }}
                  className="!min-w-0 h-8 px-3 rounded-lg bg-[#0E2B33] border border-[#14B8A6] text-[#2DD4BF] text-[10.5px] font-bold cursor-pointer"
                >
                  Sorğu Yarat
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: TEAM CHAT & SOP PLAYBOOK */}
      {tab === 'team' && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
          {/* Operator Internal Team Chat */}
          <div className="relative rounded-xl bg-[#0D1A26] border border-[#1B3548] p-3 pl-5 flex flex-col gap-2 min-h-[360px]">
            <HubHelp k="btn_team_chat_send" />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-extrabold text-white inline-flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-[#14B8A6]" /> Operatorlararası Daxili Çat
              </h3>
              <div className="flex gap-1">
                {(['shift', 'dispatch', 'leaders'] as TeamChatChannel[]).map((ch) => (
                  <button
                    key={ch}
                    type="button"
                    onClick={() => setTeamChannel(ch)}
                    className={`!min-w-0 h-6 px-2 rounded-md border text-[9.5px] font-bold cursor-pointer ${
                      teamChannel === ch
                        ? 'bg-[#0E2B33] border-[#14B8A6] text-[#2DD4BF]'
                        : 'bg-[#08121B] border-[#1E3A4E] text-slate-400'
                    }`}
                  >
                    {ch === 'shift' ? 'Növbə' : ch === 'dispatch' ? 'Dispetçer' : 'Rəhbərlik'}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex-1 min-h-[200px] max-h-[260px] overflow-auto wl-desktop-scroll rounded-lg bg-[#08121B] border border-[#1E3A4E] p-2.5 space-y-2">
              {teamMessages.length === 0 ? (
                <p className="text-[10.5px] text-slate-400">
                  Bu kanalda hələ daxili mesaj yoxdur. Həmkarlarınıza qeyd yazın.
                </p>
              ) : (
                teamMessages.map((m) => (
                  <div key={m.id} className="p-2 rounded-lg bg-[#101E2B] border border-[#1B3548]">
                    <p className="text-[9.5px] font-bold text-[#2DD4BF]">
                      {m.senderName} ({m.senderRole}) · {m.timeLabel}
                    </p>
                    <p className="text-[11px] text-slate-100 mt-0.5">{m.text}</p>
                  </div>
                ))
              )}
            </div>
            <div className="flex gap-2">
              <input
                data-testid="operator-team-chat-input"
                value={teamDraft}
                onChange={(e) => setTeamDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && teamDraft.trim()) {
                    sendOperatorTeamMessage({
                      senderName: staffAccount.fullName,
                      senderRole: 'Operator',
                      channel: teamChannel,
                      text: teamDraft,
                      actorUid,
                    });
                    setTeamDraft('');
                    onRefresh();
                  }
                }}
                placeholder="Daxili komanda mesajı yazın..."
                className="flex-1 h-8 px-2.5 rounded-lg bg-[#08121B] border border-[#1E3A4E] text-[11px] text-slate-100"
              />
              <button
                type="button"
                data-testid="operator-team-chat-send-btn"
                onClick={() => {
                  if (!teamDraft.trim()) return;
                  sendOperatorTeamMessage({
                    senderName: staffAccount.fullName,
                    senderRole: 'Operator',
                    channel: teamChannel,
                    text: teamDraft,
                    actorUid,
                  });
                  setTeamDraft('');
                  onRefresh();
                  onShowToast('Daxili komanda mesajı göndərildi');
                }}
                className="!min-w-0 h-8 px-3 rounded-lg bg-[#10B981] text-slate-950 text-[10.5px] font-black inline-flex items-center gap-1 cursor-pointer"
              >
                <Send className="w-3 h-3" /> Göndər
              </button>
            </div>
          </div>

          {/* 6-Scenario SOP Playbook */}
          <div className="relative rounded-xl bg-[#0D1A26] border border-[#1B3548] p-3 pl-5 space-y-2">
            <HubHelp k="hub_tab_team_sop" />
            <h3 className="text-xs font-extrabold text-white inline-flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-[#F59E0B]" /> SOP Ssenari Kitabçası (6 Hərəkət Planı)
            </h3>
            <div className="space-y-1.5 max-h-[300px] overflow-auto wl-desktop-scroll">
              {OPERATOR_SOP_PLAYBOOK.map((sop) => {
                const isOpen = openSopId === sop.id;
                return (
                  <div
                    key={sop.id}
                    className="rounded-lg bg-[#08121B] border border-[#1E3A4E] overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenSopId(isOpen ? '' : sop.id)}
                      className="w-full !min-w-0 px-2.5 py-2 flex items-center justify-between gap-2 text-left cursor-pointer"
                    >
                      <span className="text-[11px] font-bold text-white">{sop.title}</span>
                      <span className="px-1.5 py-0.5 rounded bg-[#152838] text-[9px] font-bold text-[#2DD4BF]">
                        {sop.category}
                      </span>
                    </button>
                    {isOpen && (
                      <div className="px-3 pb-2.5 space-y-1.5 border-t border-[#1B3548]">
                        <ol className="list-decimal list-inside text-[10.5px] text-slate-300 space-y-0.5 pt-1.5">
                          {sop.steps.map((st, idx) => (
                            <li key={idx}>{st}</li>
                          ))}
                        </ol>
                        <button
                          type="button"
                          onClick={() => {
                            onCopySopTemplate(sop.title, sop.replyTemplate);
                            onShowToast(`SOP şablonu köçürüldü: ${sop.title}`);
                          }}
                          className="!min-w-0 h-7 px-2.5 rounded-lg bg-[#0E2B33] border border-[#14B8A6] text-[#2DD4BF] text-[9.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <MessageSquare className="w-3 h-3" /> Çat şablonuna köçür
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: SAFETY, SOS, SPAM RADAR, REVIEW DISPUTES & LOCKED FUTURE */}
      {tab === 'safety' && (
        <div className="space-y-3">
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
            {/* SOS Monitor */}
            <div className="relative rounded-xl bg-[#0D1A26] border border-[#EF4444]/40 p-3 pl-5 space-y-2">
              <HubHelp k="btn_sos_trigger" />
              <h3 className="text-xs font-extrabold text-white inline-flex items-center gap-1.5">
                <AlertOctagon className="w-3.5 h-3.5 text-[#EF4444]" /> SOS / Təcili Yardım Siqnalı Monitoru
              </h3>
              <div className="flex flex-wrap gap-1.5">
                <input
                  data-testid="operator-sos-name-input"
                  value={sosName}
                  onChange={(e) => setSosName(e.target.value)}
                  placeholder="İstifadəçi / Usta adı"
                  className="w-36 h-8 px-2 rounded-lg bg-[#08121B] border border-[#1E3A4E] text-[10.5px] text-slate-100"
                />
                <select
                  value={sosRole}
                  onChange={(e) => setSosRole(e.target.value as OperatorTicketRole)}
                  className="h-8 px-2 rounded-lg bg-[#08121B] border border-[#1E3A4E] text-[10.5px] text-slate-100"
                >
                  <option value="worker">Usta</option>
                  <option value="delivery">Kuryer</option>
                  <option value="employer">İşsahibi</option>
                  <option value="market">Market</option>
                </select>
                <select
                  value={sosCity}
                  onChange={(e) => setSosCity(e.target.value)}
                  className="h-8 px-2 rounded-lg bg-[#08121B] border border-[#1E3A4E] text-[10.5px] text-slate-100"
                >
                  {AZERBAIJAN_REGIONS.map((r) => (
                    <option key={r.id} value={r.nameAz}>
                      {r.nameAz}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex gap-2">
                <input
                  data-testid="operator-sos-reason-input"
                  value={sosReason}
                  onChange={(e) => setSosReason(e.target.value)}
                  placeholder="SOS səbəbi / hadisə təsviri..."
                  className="flex-1 h-8 px-2 rounded-lg bg-[#08121B] border border-[#1E3A4E] text-[10.5px] text-slate-100"
                />
                <button
                  type="button"
                  data-testid="operator-sos-trigger-btn"
                  onClick={() => {
                    const reg = AZERBAIJAN_REGIONS.find((r) => r.nameAz === sosCity);
                    triggerOperatorSosAlert({
                      senderName: sosName || 'Sahə İstifadəçisi',
                      senderRole: sosRole,
                      city: sosCity,
                      coords: reg?.coords,
                      reason: sosReason || 'Təcili yardım siqnalı',
                      actorUid,
                    });
                    setSosName('');
                    setSosReason('');
                    onRefresh();
                    onShowToast(`SOS siqnalı qeydə alındı (${sosCity})`);
                  }}
                  className="!min-w-0 h-8 px-3 rounded-lg bg-[#EF4444] text-white text-[10.5px] font-black cursor-pointer"
                >
                  SOS Qeyd Et
                </button>
              </div>
              <div className="space-y-1.5 max-h-[170px] overflow-auto wl-desktop-scroll">
                {sosAlerts.length === 0 ? (
                  <p className="text-[10.5px] text-slate-400">Aktiv SOS siqnalı yoxdur.</p>
                ) : (
                  sosAlerts.map((a) => (
                    <div
                      key={a.id}
                      className="p-2 rounded-lg bg-[#2A1519] border border-[#EF4444]/60 flex flex-wrap items-center justify-between gap-2 text-[10px]"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-white truncate">
                          {a.senderName} · {a.city} ({a.status})
                        </p>
                        <p className="text-slate-300 truncate">{a.reason}</p>
                      </div>
                      <div className="flex gap-1">
                        <button
                          type="button"
                          onClick={onJumpToMap}
                          className="!min-w-0 h-6 px-2 rounded bg-[#0E2B33] text-[#2DD4BF] font-bold inline-flex items-center gap-0.5 cursor-pointer"
                        >
                          <MapPin className="w-3 h-3" /> Xəritə
                        </button>
                        {a.status !== 'resolved' && (
                          <button
                            type="button"
                            data-testid={`operator-sos-resolve-${a.id}`}
                            onClick={() => {
                              updateOperatorSosStatus(a.id, 'resolved', staffAccount.fullName, actorUid);
                              onRefresh();
                              onShowToast('SOS siqnalı həll edilmiş kimi bağlandı');
                            }}
                            className="!min-w-0 h-6 px-2 rounded bg-[#10B981] text-slate-950 font-bold cursor-pointer"
                          >
                            Həll Et
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Spam Radar & Review Disputes */}
            <div className="space-y-3">
              <div className="relative rounded-xl bg-[#0D1A26] border border-[#1B3548] p-3 pl-5 space-y-2">
                <HubHelp k="btn_spam_report_admin" />
                <h3 className="text-xs font-extrabold text-white inline-flex items-center gap-1.5">
                  <ShieldAlert className="w-3.5 h-3.5 text-[#F59E0B]" /> Şübhəli Aktivlik &amp; Spam Radarı ({suspiciousFlags.length})
                </h3>
                {suspiciousFlags.length === 0 ? (
                  <p className="text-[10.5px] text-slate-400">
                    Ardıcıl ləğv və ya spam riski daşıyan hesab aşkarlanmadı.
                  </p>
                ) : (
                  <div className="space-y-1.5 max-h-[120px] overflow-auto wl-desktop-scroll">
                    {suspiciousFlags.map((flag) => (
                      <div
                        key={flag.uid}
                        className="p-2 rounded-lg bg-[#2A200E] border border-[#F59E0B]/60 flex items-center justify-between gap-2 text-[10px]"
                      >
                        <div className="min-w-0">
                          <p className="font-bold text-white truncate">
                            {flag.displayName} · Risk: {flag.score}/100
                          </p>
                          <p className="text-slate-300 truncate">{flag.reason}</p>
                        </div>
                        <button
                          type="button"
                          data-testid={`operator-spam-report-btn-${flag.uid}`}
                          onClick={() => {
                            reportSuspiciousAccountToAdmin({
                              uid: flag.uid,
                              displayName: flag.displayName,
                              reason: flag.reason,
                              operatorName: staffAccount.fullName,
                              actorUid,
                            });
                            onRefresh();
                            onShowToast(`${flag.displayName} Admin yoxlamasına göndərildi`);
                          }}
                          className="!min-w-0 h-7 px-2 rounded-lg bg-[#F59E0B] text-slate-950 font-black shrink-0 cursor-pointer"
                        >
                          Admin-ə Göndər
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="relative rounded-xl bg-[#0D1A26] border border-[#1B3548] p-3 pl-5 space-y-2">
                <HubHelp k="btn_review_dispute" />
                <h3 className="text-xs font-extrabold text-white inline-flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 text-[#14B8A6]" /> Rəy Mübahisəsi Yoxlayıcısı
                </h3>
                {completedRatedJobs.length === 0 ? (
                  <p className="text-[10.5px] text-slate-400">
                    Mübahisə üçün tamamlanmış sifariş hələ yoxdur.
                  </p>
                ) : (
                  <div className="space-y-1.5 max-h-[120px] overflow-auto wl-desktop-scroll">
                    {completedRatedJobs.map((j) => (
                      <div
                        key={j.id}
                        className="p-2 rounded-lg bg-[#08121B] border border-[#1E3A4E] flex items-center justify-between gap-2 text-[10px]"
                      >
                        <span className="text-slate-200 truncate">
                          #{j.jobNumber} · {j.title} ({j.employerName})
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            createOperatorEscalation({
                              target: 'shift_lead',
                              ticketNumber: `#${j.jobNumber}`,
                              summary: `Rəy mübahisəsi yoxlaması: ${j.title} (${j.employerName})`,
                              createdBy: staffAccount.fullName,
                              operatorId: staffAccount.id,
                              actorUid,
                            });
                            onRefresh();
                            onShowToast(`#${j.jobNumber} rəy mübahisəsi rəhbərliyə göndərildi`);
                          }}
                          className="!min-w-0 h-6 px-2 rounded bg-[#0E2B33] border border-[#14B8A6] text-[#2DD4BF] font-bold shrink-0 cursor-pointer"
                        >
                          Təsdiqə Göndər
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Group 5: Future Locked Modules (Visible, Clearly Marked) */}
          <div
            data-testid="operator-future-locked-section"
            className="relative rounded-xl bg-[#0D1A26] border border-[#1B3548] p-3 pl-5 space-y-2"
          >
            <HubHelp k="btn_future_locked" />
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-extrabold text-white inline-flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-[#F59E0B]" /> Gələcək Mərhələ İnteqrasiyaları (Pilot sonrası)
              </h3>
              <span className="px-2 py-0.5 rounded-full bg-[#2A200E] border border-[#F59E0B]/60 text-[#FCD34D] text-[9px] font-black">
                Gələcəkdə aktiv ediləcək
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              <div className="p-3 rounded-xl bg-[#08121B]/80 border border-dashed border-[#1E3A4E] opacity-85 flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <p className="text-[11.5px] font-extrabold text-slate-200 inline-flex items-center gap-1.5">
                    <PhoneCall className="w-3.5 h-3.5 text-[#14B8A6]" /> Real VoIP / SIP Telefoniya &amp; Səs Yazısı
                  </p>
                  <p className="text-[10px] text-slate-400">
                    Azercell / Bakcell / Nar korporativ nömrələri və Asterisk şlüzü üzərindən canlı zəng və arxiv səs yazısı.
                  </p>
                </div>
                <span className="px-2 py-1 rounded-lg bg-[#152838] text-[#FCD34D] text-[9px] font-black whitespace-nowrap inline-flex items-center gap-1 shrink-0">
                  <Lock className="w-3 h-3" /> Gələcəkdə aktiv ediləcək
                </span>
              </div>

              <div className="p-3 rounded-xl bg-[#08121B]/80 border border-dashed border-[#1E3A4E] opacity-85 flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <p className="text-[11.5px] font-extrabold text-slate-200 inline-flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#A855F7]" /> Süni İntellekt (AI) Cavab Köməkçisi
                  </p>
                  <p className="text-[10px] text-slate-400">
                    Gələn müraciətlərin avtomatik analizi, öncəlik təyini və operatora ən uyğun hazır cavabın təklifi.
                  </p>
                </div>
                <span className="px-2 py-1 rounded-lg bg-[#152838] text-[#FCD34D] text-[9px] font-black whitespace-nowrap inline-flex items-center gap-1 shrink-0">
                  <Lock className="w-3 h-3" /> Gələcəkdə aktiv ediləcək
                </span>
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={onRefresh}
                className="!min-w-0 h-7 px-2.5 rounded-lg bg-[#152838] text-slate-300 text-[9.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" /> Statusu yenilə
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
