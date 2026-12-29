import { useState } from 'react';
import {
  Archive,
  Ban,
  Bot,
  CheckCircle2,
  Download,
  FileJson,
  Globe,
  Play,
  Radar,
  Search,
  Send,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Terminal,
  UserX,
} from 'lucide-react';
import type { ConnectedDeviceInfo } from '../../services/liveTelemetry.ts';
import { adminApplyUserSanction, type UserSanctionRecord } from '../../services/store/adminStore.ts';
import { archiveRecordItem } from '../../services/store/archiveStore.ts';
import {
  blockIpAddress,
  executeAgentCommand,
  exportDetectiveDossierCsv,
  exportDetectiveDossierJson,
  fetchPublicIpOsint,
  investigateWithDetectiveAi,
  runAgentDefenseScan,
  SECURITY_SEVERITY_LABELS,
  updateAgentConfig,
  type AgentScanFinding,
  type AgentSensitivity,
  type DetectiveAttackerDossier,
  type SecuritySeverity,
  type SecuritySocState,
} from '../../services/store/securitySocStore.ts';
import { createStaffExchangeItem } from '../../services/store/staffExchangeStore.ts';
import type { StaffMemberAccount } from '../../services/store/staffRolesStore.ts';
import type { PublicUserDirectoryEntry } from '../auth/AuthContext.tsx';
import { AdminCornerHelp } from './adminCornerHelp.tsx';

function triggerDownload(content: string, filename: string, mime: string) {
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

const SEV_BADGE: Record<SecuritySeverity, string> = {
  critical: 'bg-red-500/20 text-red-300 border-red-500/50',
  high: 'bg-orange-500/20 text-orange-300 border-orange-500/50',
  medium: 'bg-amber-500/20 text-amber-300 border-amber-500/50',
  low: 'bg-sky-500/20 text-sky-300 border-sky-500/50',
};

const SENSITIVITY_LABELS: Record<AgentSensitivity, string> = {
  balanced: 'Balans',
  strict: 'Sərt',
  paranoid: 'Paranoid',
};

// =========================================================================
// 1. AI ENGINE: "AGENT" — Autonomous Security & Attack Protection
// =========================================================================
export function SecurityAgentAiView({
  soc,
  staffAccount,
  connectedDevices,
  systemErrorsCount,
  onRefresh,
  onShowToast,
  onInvestigateTarget,
}: {
  soc: SecuritySocState;
  staffAccount: StaffMemberAccount;
  connectedDevices: ConnectedDeviceInfo[];
  systemErrorsCount: number;
  onRefresh: () => void;
  onShowToast: (msg: string) => void;
  onInvestigateTarget?: (target: string) => void;
}) {
  const [lastScore, setLastScore] = useState<number | null>(null);
  const [lastFindings, setLastFindings] = useState<AgentScanFinding[]>([]);
  const [lastSummary, setLastSummary] = useState<string>('');
  const [cmdInput, setCmdInput] = useState('');
  const [cmdReplies, setCmdReplies] = useState<Array<{ id: string; q: string; a: string }>>([]);

  const handleRunScan = (autoMitigate: boolean) => {
    const res = runAgentDefenseScan({
      actorUid: staffAccount.id,
      actorName: staffAccount.fullName,
      autoMitigate,
      connectedDevices,
      systemErrorsCount,
    });
    setLastScore(res.postureScore);
    setLastFindings(res.findings);
    setLastSummary(res.summary);
    onRefresh();
    onShowToast(
      autoMitigate
        ? `AI AGENT zərərsizləşdirməni tamamladı (${res.postureScore}/100).`
        : `AI AGENT skanı tamamlandı (${res.postureScore}/100).`
    );
  };

  const handleRunCommand = (textOverride?: string) => {
    const text = (textOverride ?? cmdInput).trim();
    if (!text) return;
    const res = executeAgentCommand(text, {
      actorUid: staffAccount.id,
      actorName: staffAccount.fullName,
      connectedDevices,
      systemErrorsCount,
    });
    setCmdReplies((prev) => [{ id: `${Date.now()}`, q: text, a: res.reply }, ...prev.slice(0, 8)]);
    if (!textOverride) setCmdInput('');
    onRefresh();
    onShowToast(`AI AGENT: ${res.executedAction}`);
  };

  const effectiveScore =
    lastScore ??
    Math.max(
      20,
      100 -
        soc.incidents.filter((i) => i.status === 'open').length * 15 -
        (soc.firewallStrictMode ? 0 : 12) -
        (soc.xssGuardActive ? 0 : 12)
    );

  return (
    <div data-testid="security-ai-agent-view" className="space-y-4">
      {/* Header Banner */}
      <div className="relative rounded-2xl border border-emerald-500/45 bg-[#0B1726] p-4 pl-6 space-y-3">
        <AdminCornerHelp k="sec_ai_agent" className="top-1.5 left-1.5" />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-400/60 flex items-center justify-center shrink-0">
              <Bot className="w-5 h-5 text-emerald-300" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm sm:text-base font-black text-slate-100">
                  AGENT · AI Avtonom Təhlükəsizlik & Müdafiə Motoru
                </h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-500/20 text-emerald-300 border border-emerald-400/50">
                  {soc.agentAutoProtect ? 'AVTO-MÜDAFİƏ: AKTİV' : 'AVTO-MÜDAFİƏ: PASSİV'}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Hücumlara qarşı canlı skan, SHA-256 audit təmiri, Firewall/XSS məcburiləşdirməsi və şübhəli IP-lərin avtomatik bloklanması.
              </p>
            </div>
          </div>

          <div className="px-3.5 py-2 rounded-xl bg-slate-900 border border-emerald-500/40 text-right shrink-0">
            <div className="text-[9.5px] text-slate-400 font-bold uppercase">Müdafiə Balı</div>
            <div
              data-testid="agent-posture-score"
              className={`text-2xl font-black leading-none ${
                effectiveScore >= 80
                  ? 'text-emerald-300'
                  : effectiveScore >= 55
                    ? 'text-amber-300'
                    : 'text-rose-300'
              }`}
            >
              {effectiveScore}/100
            </div>
          </div>
        </div>

        {/* Controls Bar */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <button
              type="button"
              data-testid="agent-auto-protect-toggle"
              onClick={() => {
                updateAgentConfig({ agentAutoProtect: !soc.agentAutoProtect }, staffAccount.id);
                onRefresh();
                onShowToast(
                  !soc.agentAutoProtect
                    ? 'AI AGENT Avto-Müdafiə aktiv edildi.'
                    : 'AI AGENT Avto-Müdafiə dayandırıldı.'
                );
              }}
              className={`pl-5 pr-3 h-9 rounded-xl text-xs font-black border cursor-pointer inline-flex items-center gap-1.5 ${
                soc.agentAutoProtect
                  ? 'bg-emerald-600/25 border-emerald-400/60 text-emerald-200'
                  : 'bg-slate-800 border-slate-600 text-slate-300'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              Avto-Müdafiə: {soc.agentAutoProtect ? 'Aktiv' : 'Passiv'}
            </button>
            <AdminCornerHelp k="sec_ai_agent_auto" className="top-0.5 left-0.5" />
          </div>

          <div className="relative inline-flex items-center gap-1 pl-5 pr-1.5 py-1 rounded-xl bg-slate-900 border border-slate-700">
            <AdminCornerHelp k="sec_ai_agent_auto" className="top-1 left-1" />
            {(['balanced', 'strict', 'paranoid'] as AgentSensitivity[]).map((sens) => (
              <button
                key={sens}
                type="button"
                data-testid={`agent-sens-${sens}`}
                onClick={() => {
                  updateAgentConfig({ agentSensitivity: sens }, staffAccount.id);
                  onRefresh();
                  onShowToast(`AGENT həssaslığı: ${SENSITIVITY_LABELS[sens]}`);
                }}
                className={`px-2.5 py-1 rounded-lg text-[10.5px] font-bold cursor-pointer ${
                  soc.agentSensitivity === sens
                    ? 'bg-cyan-500 text-slate-950 font-black'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {SENSITIVITY_LABELS[sens]}
              </button>
            ))}
          </div>

          <div className="relative">
            <button
              type="button"
              data-testid="agent-scan-btn"
              onClick={() => handleRunScan(false)}
              className="pl-5 pr-3 h-9 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Radar className="w-3.5 h-3.5" />
              Dərhal Skan Et
            </button>
            <AdminCornerHelp k="sec_ai_agent_scan" className="top-0.5 left-0.5" />
          </div>

          <div className="relative">
            <button
              type="button"
              data-testid="agent-mitigate-btn"
              onClick={() => handleRunScan(true)}
              className="pl-5 pr-3 h-9 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Shield className="w-3.5 h-3.5" />
              Avtomatik Zərərsizləşdir
            </button>
            <AdminCornerHelp k="sec_ai_agent_mitigate" className="top-0.5 left-0.5" />
          </div>

          <div className="relative">
            <button
              type="button"
              data-testid="agent-sim-btn"
              onClick={() => handleRunCommand('təhlükəsiz hücum test simulyasiyası')}
              className="pl-5 pr-3 h-9 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              Təhlükəsiz Hücum Testi
            </button>
            <AdminCornerHelp k="sec_ai_agent_sim" className="top-0.5 left-0.5" />
          </div>
        </div>
      </div>

      {/* Live Scan Findings */}
      {(lastSummary || lastFindings.length > 0) && (
        <div className="relative rounded-2xl border border-cyan-500/35 bg-[#0B1624] p-4 pl-6 space-y-2.5">
          <AdminCornerHelp k="sec_ai_agent_scan" className="top-1.5 left-1.5" />
          <div className="text-xs font-black text-cyan-300 flex items-center gap-1.5">
            <Sparkles className="w-4 h-4" />
            {lastSummary || 'Son Skan Tapıntıları'}
          </div>
          {lastFindings.length === 0 ? (
            <div className="text-xs text-emerald-300 inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              Sistemdə açıq təhlükəsizlik riski aşkarlanmadı.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {lastFindings.map((f) => (
                <div
                  key={f.id}
                  className="rounded-xl border border-slate-700/70 bg-slate-900/70 p-3 flex items-start justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className={`text-[9.5px] font-bold px-2 py-0.5 rounded-full border ${SEV_BADGE[f.severity]}`}>
                        {SECURITY_SEVERITY_LABELS[f.severity]}
                      </span>
                      <span className="text-xs font-bold text-slate-100 truncate">{f.title}</span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1">{f.detail}</p>
                  </div>
                  <span
                    className={`text-[9.5px] font-black px-2 py-0.5 rounded-full shrink-0 border ${
                      f.mitigated
                        ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                        : 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                    }`}
                  >
                    {f.mitigated ? 'Bağlandı ✓' : 'Diqqət'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Command Console */}
      <div className="relative rounded-2xl border border-slate-700/70 bg-[#0B1624] p-4 pl-6 space-y-2.5">
        <AdminCornerHelp k="sec_ai_agent_cmd" className="top-1.5 left-1.5" />
        <div className="text-xs font-black text-sky-300 flex items-center gap-1.5">
          <Terminal className="w-4 h-4" />
          AGENT Komanda Konsolu (Təbii Dil)
        </div>
        <div className="flex flex-wrap gap-1.5">
          {[
            'Skan et',
            'Avtomatik zərərsizləşdir',
            'Audit zəncirini təmir et',
            'Hücum test simulyasiyası',
          ].map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => handleRunCommand(preset)}
              className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600/70 text-[10.5px] font-bold text-slate-200 cursor-pointer"
            >
              {preset}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <input
            type="text"
            data-testid="agent-cmd-input"
            value={cmdInput}
            onChange={(e) => setCmdInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleRunCommand();
            }}
            placeholder="Əmr yazın (məs: skan et, təhlükəni zərərsizləşdir, audit yoxla)..."
            className="flex-1 rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-slate-100"
          />
          <button
            type="button"
            data-testid="agent-cmd-submit"
            onClick={() => handleRunCommand()}
            className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            İcra Et
          </button>
        </div>
        {cmdReplies.length > 0 && (
          <div className="space-y-1.5 max-h-44 overflow-y-auto">
            {cmdReplies.map((r) => (
              <div
                key={r.id}
                className="rounded-xl bg-slate-900/70 border border-slate-700/60 p-2.5 text-[11px] space-y-1"
              >
                <div className="text-slate-400">
                  <b className="text-sky-300">Əmr:</b> {r.q}
                </div>
                <div className="text-emerald-300">
                  <b>AGENT:</b> {r.a}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Action Log */}
      <div className="relative rounded-2xl border border-slate-700/70 bg-[#0B1624] p-4 pl-6 space-y-2">
        <AdminCornerHelp k="sec_ai_agent" className="top-1.5 left-1.5" />
        <div className="flex items-center justify-between gap-2">
          <div className="text-xs font-black text-slate-200">
            AGENT Müdafiə & Qərar Jurnalı ({soc.agentActions.length})
          </div>
          {soc.agentLastScanIso && (
            <span className="text-[10px] text-slate-400 font-mono">
              Son skan: {soc.agentLastScanIso.slice(0, 19).replace('T', ' ')}
            </span>
          )}
        </div>
        {soc.agentActions.length === 0 ? (
          <div className="text-xs text-slate-400 py-3">
            Hələ AGENT əməliyyatı yoxdur. Yuxarıdan “Dərhal Skan Et” və ya “Təhlükəsiz Hücum Testi” basın.
          </div>
        ) : (
          <div className="space-y-1.5 max-h-64 overflow-y-auto">
            {soc.agentActions.map((act) => (
              <div
                key={act.id}
                data-testid={`agent-action-${act.code}`}
                className="rounded-xl bg-slate-900/60 border border-slate-800 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px]"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-mono font-black text-emerald-300">{act.code}</span>
                    <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full border ${SEV_BADGE[act.severity]}`}>
                      {SECURITY_SEVERITY_LABELS[act.severity]}
                    </span>
                    <span className="font-bold text-slate-100">{act.trigger}</span>
                  </div>
                  <div className="text-slate-400 mt-0.5">{act.actionTaken}</div>
                </div>
                {onInvestigateTarget && act.trigger.includes('.') && (
                  <button
                    type="button"
                    onClick={() => {
                      const ipMatch = act.trigger.match(/\d{1,3}(?:\.\d{1,3}){3}/);
                      if (ipMatch) onInvestigateTarget(ipMatch[0]);
                    }}
                    className="px-2 py-1 rounded-lg bg-purple-600/25 border border-purple-500/45 text-[10px] font-bold text-purple-200 cursor-pointer shrink-0"
                  >
                    Dedektivlə Araşdır →
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// =========================================================================
// 2. AI ENGINE: "DEDEKTİV" — Forensic Attacker Intelligence Engine
// =========================================================================
export function SecurityDetectiveAiView({
  soc,
  staffAccount,
  connectedDevices,
  users,
  sanctions,
  initialQuery = '',
  onRefresh,
  onShowToast,
}: {
  soc: SecuritySocState;
  staffAccount: StaffMemberAccount;
  connectedDevices: ConnectedDeviceInfo[];
  users: PublicUserDirectoryEntry[];
  sanctions: UserSanctionRecord[];
  initialQuery?: string;
  onRefresh: () => void;
  onShowToast: (msg: string) => void;
}) {
  const [targetQuery, setTargetQuery] = useState(initialQuery);
  const [useLiveOsint, setUseLiveOsint] = useState(true);
  const [isInvestigating, setIsInvestigating] = useState(false);
  const [activeDossierId, setActiveDossierId] = useState<string | null>(
    soc.detectiveDossiers[0]?.id ?? null
  );

  const activeDossier: DetectiveAttackerDossier | null =
    soc.detectiveDossiers.find((d) => d.id === activeDossierId) ??
    soc.detectiveDossiers[0] ??
    null;

  const handleInvestigate = async (queryOverride?: string) => {
    const q = (queryOverride ?? targetQuery).trim();
    if (!q) {
      onShowToast('Araşdırmaq üçün IP, SOC kodu və ya istifadəçi ID/adı daxil edin.');
      return;
    }
    setIsInvestigating(true);
    try {
      const liveGeo =
        useLiveOsint && /^\d{1,3}(\.\d{1,3}){3}$/.test(q) ? await fetchPublicIpOsint(q) : null;
      const dossier = investigateWithDetectiveAi({
        query: q,
        actorUid: staffAccount.id,
        actorName: staffAccount.fullName,
        connectedDevices,
        users: users.map((u) => ({
          uid: u.uid,
          displayName: u.displayName,
          userIdCode: u.userIdCode,
          accountStatus: u.accountStatus ?? 'active',
          activePortal: u.activePortal,
        })),
        sanctions,
        liveGeoOverride: liveGeo,
      });
      setActiveDossierId(dossier.id);
      if (queryOverride) setTargetQuery(queryOverride);
      onRefresh();
      onShowToast(`AI DEDEKTİV dosyası hazır: ${dossier.dossierCode} (Risk: ${dossier.riskScore}/100)`);
    } finally {
      setIsInvestigating(false);
    }
  };

  const quickTargets = Array.from(
    new Set([
      ...soc.incidents.slice(0, 4).map((i) => i.sourceIp),
      ...connectedDevices.slice(0, 3).map((d) => d.ip),
      ...users.slice(0, 2).map((u) => u.displayName),
    ])
  ).filter(Boolean);

  return (
    <div data-testid="security-ai-detective-view" className="space-y-4">
      {/* Header & Target Input */}
      <div className="relative rounded-2xl border border-purple-500/45 bg-[#0B1726] p-4 pl-6 space-y-3">
        <AdminCornerHelp k="sec_ai_detective" className="top-1.5 left-1.5" />
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-purple-500/20 border border-purple-400/60 flex items-center justify-center shrink-0">
            <ShieldAlert className="w-5 h-5 text-purple-300" />
          </div>
          <div>
            <h2 className="text-sm sm:text-base font-black text-slate-100">
              DEDEKTİV · AI Hücumçu Kəşfiyyat & Təhqiqat Motoru
            </h2>
            <p className="text-[11px] text-slate-400">
              Hücum edən tərəf barədə IP/Subnet, Geo/ISP/ASN, cihaz izi, əlaqəli istifadəçi, sanksiyalar, MITRE taktikaları və sübut xronologiyasını toplayır.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[240px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              data-testid="detective-target-input"
              value={targetQuery}
              onChange={(e) => setTargetQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') void handleInvestigate();
              }}
              placeholder="IP ünvanı, SOC kodu (SOC-2026-101) və ya İstifadəçi adı/ID..."
              className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-slate-100"
            />
          </div>

          <div className="relative">
            <label className="pl-5 pr-3 h-9 rounded-xl bg-slate-900 border border-slate-700 inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={useLiveOsint}
                onChange={(e) => setUseLiveOsint(e.target.checked)}
                className="accent-purple-500"
              />
              <Globe className="w-3.5 h-3.5 text-sky-400" />
              Canlı Geo/ISP (OSINT)
            </label>
            <AdminCornerHelp k="sec_ai_detective_osint" className="top-0.5 left-0.5" />
          </div>

          <div className="relative">
            <button
              type="button"
              data-testid="detective-run-btn"
              disabled={isInvestigating}
              onClick={() => void handleInvestigate()}
              className="pl-5 pr-4 h-9 rounded-xl bg-purple-500 hover:bg-purple-400 text-slate-950 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <Search className="w-3.5 h-3.5" />
              {isInvestigating ? 'Araşdırılır...' : 'Dərin Təhqiqat Başlat'}
            </button>
            <AdminCornerHelp k="sec_ai_detective_run" className="top-0.5 left-0.5" />
          </div>
        </div>

        {quickTargets.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] text-slate-400 font-bold">Sürətli hədəflər:</span>
            {quickTargets.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => void handleInvestigate(t)}
                className="px-2 py-0.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600/70 text-[10px] font-mono text-purple-200 cursor-pointer"
              >
                {t}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Active Attacker Dossier */}
      {activeDossier ? (
        <div
          data-testid="detective-active-dossier"
          className="relative rounded-2xl border border-amber-500/40 bg-[#0B1624] p-4 pl-6 space-y-3"
        >
          <AdminCornerHelp k="sec_ai_detective_dossier" className="top-1.5 left-1.5" />
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs font-black text-amber-300 bg-amber-500/15 px-2 py-0.5 rounded border border-amber-500/40">
                  {activeDossier.dossierCode}
                </span>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${SEV_BADGE[activeDossier.threatLevel]}`}>
                  {SECURITY_SEVERITY_LABELS[activeDossier.threatLevel]} Risk
                </span>
                <span className="font-mono text-xs text-cyan-300 font-bold">
                  IP: {activeDossier.resolvedIp}
                </span>
                <span className="text-[10.5px] text-slate-400">
                  Subnet: {activeDossier.subnetCidr}
                </span>
                {activeDossier.blockedCurrently && (
                  <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/40">
                    BLOKLANIB
                  </span>
                )}
              </div>
              <div className="text-xs font-bold text-slate-100 mt-1">
                Hədəf sorğu: {activeDossier.targetQuery}
              </div>
            </div>

            <div className="w-36 shrink-0">
              <div className="flex justify-between text-[10px] font-bold text-slate-300 mb-1">
                <span>Risk Skoru</span>
                <span className="font-mono">{activeDossier.riskScore}/100</span>
              </div>
              <div className="h-2.5 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className={`h-full ${
                    activeDossier.riskScore >= 80
                      ? 'bg-red-500'
                      : activeDossier.riskScore >= 55
                        ? 'bg-orange-500'
                        : activeDossier.riskScore >= 30
                          ? 'bg-amber-400'
                          : 'bg-emerald-400'
                  }`}
                  style={{ width: `${activeDossier.riskScore}%` }}
                />
              </div>
            </div>
          </div>

          {/* 4 Intelligence Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2.5 text-[11px]">
            <div className="rounded-xl bg-slate-900/70 border border-slate-700/70 p-3 space-y-1">
              <div className="font-black text-sky-300 uppercase text-[10px]">1. Şəbəkə & Geo/ISP</div>
              <div><b>Ölkə:</b> {activeDossier.geo.country}</div>
              <div><b>Şəhər:</b> {activeDossier.geo.city}</div>
              <div><b>ISP:</b> {activeDossier.geo.isp}</div>
              <div><b>ASN / Təşkilat:</b> {activeDossier.geo.asn} · {activeDossier.geo.org}</div>
            </div>

            <div className="rounded-xl bg-slate-900/70 border border-slate-700/70 p-3 space-y-1">
              <div className="font-black text-cyan-300 uppercase text-[10px]">2. Cihaz & Brauzer İzi</div>
              {activeDossier.deviceFingerprint ? (
                <>
                  <div><b>Platforma:</b> {activeDossier.deviceFingerprint.platform}</div>
                  <div><b>Cihaz:</b> {activeDossier.deviceFingerprint.userAgentShort}</div>
                  <div><b>SSE:</b> {activeDossier.deviceFingerprint.connectedViaSse ? 'Canlı Bağlı ✓' : 'Qapalı'}</div>
                </>
              ) : (
                <div className="text-slate-400">Canlı qoşulu cihaz telemetriyası uyğun gəlmədi.</div>
              )}
            </div>

            <div className="rounded-xl bg-slate-900/70 border border-slate-700/70 p-3 space-y-1">
              <div className="font-black text-amber-300 uppercase text-[10px]">3. Əlaqəli Hesab & Sanksiya</div>
              {activeDossier.linkedUser ? (
                <>
                  <div><b>Ad:</b> {activeDossier.linkedUser.displayName}</div>
                  <div><b>Portal:</b> {activeDossier.linkedUser.activePortal}</div>
                  <div><b>Status:</b> {activeDossier.linkedUser.accountStatus}</div>
                  <div><b>Sanksiya:</b> {activeDossier.linkedUser.sanctionsCount}</div>
                </>
              ) : (
                <div className="text-slate-400">Birbaşa uyğun gələn qeydiyyatlı hesab tapılmadı.</div>
              )}
            </div>

            <div className="rounded-xl bg-slate-900/70 border border-slate-700/70 p-3 space-y-1">
              <div className="font-black text-purple-300 uppercase text-[10px]">4. Vektor & MITRE</div>
              <div className="text-slate-200">{activeDossier.attackVectors.join(' · ')}</div>
              <div className="text-[10px] text-purple-200 pt-1">
                {activeDossier.mitreTactics.slice(0, 2).join(' | ')}
              </div>
            </div>
          </div>

          {/* Response Action Bar */}
          <div className="flex flex-wrap gap-2">
            {activeDossier.resolvedIp !== '0.0.0.0' && (
              <div className="relative">
                <button
                  type="button"
                  data-testid="detective-block-ip-btn"
                  onClick={() => {
                    blockIpAddress(
                      activeDossier.resolvedIp,
                      `DEDEKTİV ${activeDossier.dossierCode}: Risk ${activeDossier.riskScore}/100`,
                      staffAccount.id,
                      staffAccount.fullName
                    );
                    onRefresh();
                    onShowToast(`IP bloklandı: ${activeDossier.resolvedIp}`);
                  }}
                  className="pl-5 pr-3 h-8 rounded-xl bg-orange-500 hover:bg-orange-400 text-slate-950 text-[11px] font-black inline-flex items-center gap-1 cursor-pointer"
                >
                  <Ban className="w-3.5 h-3.5" />
                  IP Blokla
                </button>
                <AdminCornerHelp k="sec_ip_block_btn" className="top-0.5 left-0.5" />
              </div>
            )}

            {activeDossier.linkedUser && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    if (!activeDossier.linkedUser) return;
                    adminApplyUserSanction({
                      targetUid: activeDossier.linkedUser.uid,
                      targetName: activeDossier.linkedUser.displayName,
                      kind: 'ban_timed',
                      durationLabel: '24 saat',
                      reason: `DEDEKTİV ${activeDossier.dossierCode} təhqiqat qərarı`,
                      actorUid: staffAccount.id,
                    });
                    onRefresh();
                    onShowToast(`${activeDossier.linkedUser.displayName} üçün 24s blok tətbiq edildi.`);
                  }}
                  className="pl-5 pr-3 h-8 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-black inline-flex items-center gap-1 cursor-pointer"
                >
                  <UserX className="w-3.5 h-3.5" />
                  Hesaba 24s Blok
                </button>
                <AdminCornerHelp k="sec_user_sanction_btn" className="top-0.5 left-0.5" />
              </div>
            )}

            <div className="relative">
              <button
                type="button"
                data-testid="detective-archive-btn"
                onClick={() => {
                  archiveRecordItem(
                    {
                      refCode: activeDossier.dossierCode,
                      category: 'security',
                      title: `DEDEKTİV Dosyesi: ${activeDossier.targetQuery} (${activeDossier.resolvedIp})`,
                      summary: `Risk: ${activeDossier.riskScore}/100 · ${activeDossier.geo.country}/${activeDossier.geo.city} · ${activeDossier.attackVectors.join(', ')}`,
                      sourceRole: 'Təhlükəsizlik (AI DEDEKTİV)',
                      actorName: staffAccount.fullName,
                      tags: ['dedektiv', 'dosye', activeDossier.threatLevel],
                    },
                    staffAccount.id
                  );
                  onShowToast(`${activeDossier.dossierCode} Admin Arxivə göndərildi.`);
                }}
                className="pl-5 pr-3 h-8 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] font-black inline-flex items-center gap-1 cursor-pointer"
              >
                <Archive className="w-3.5 h-3.5" />
                Arxivə Göndər
              </button>
              <AdminCornerHelp k="sec_ai_detective_archive" className="top-0.5 left-0.5" />
            </div>

            <div className="relative">
              <button
                type="button"
                data-testid="detective-escalate-btn"
                onClick={() => {
                  createStaffExchangeItem({
                    fromRole: 'security_cyber',
                    fromName: staffAccount.fullName,
                    toRole: 'director',
                    kind: 'document',
                    priority: activeDossier.riskScore >= 70 ? 'urgent' : 'high',
                    subject: `DEDEKTİV Təhqiqat Dosyesi: ${activeDossier.dossierCode}`,
                    body: `Hədəf: ${activeDossier.targetQuery} | IP: ${activeDossier.resolvedIp} (${activeDossier.subnetCidr}) | Risk: ${activeDossier.riskScore}/100 | Məkan: ${activeDossier.geo.country}, ${activeDossier.geo.city} (${activeDossier.geo.isp}) | Vektorlar: ${activeDossier.attackVectors.join(', ')}`,
                    refCode: activeDossier.dossierCode,
                    actorUid: staffAccount.id,
                  });
                  onShowToast(`${activeDossier.dossierCode} Direktor panelinə (Mübadilə) göndərildi.`);
                }}
                className="pl-5 pr-3 h-8 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-[11px] font-black inline-flex items-center gap-1 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                Direktora Göndər
              </button>
              <AdminCornerHelp k="sec_ai_detective_escalate" className="top-0.5 left-0.5" />
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  triggerDownload(
                    exportDetectiveDossierJson(activeDossier),
                    `${activeDossier.dossierCode}.json`,
                    'application/json;charset=utf-8;'
                  );
                  onShowToast(`${activeDossier.dossierCode}.json endirildi.`);
                }}
                className="pl-5 pr-3 h-8 rounded-xl bg-cyan-600/25 border border-cyan-500/45 text-cyan-200 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <FileJson className="w-3.5 h-3.5" />
                JSON Dosye
              </button>
              <AdminCornerHelp k="sec_ai_detective_export" className="top-0.5 left-0.5" />
            </div>

            <button
              type="button"
              onClick={() => {
                triggerDownload(
                  exportDetectiveDossierCsv(soc.detectiveDossiers),
                  `worklife-detective-dossiers-${new Date().toISOString().slice(0, 10)}.csv`,
                  'text/csv;charset=utf-8;'
                );
                onShowToast('Bütün DEDEKTİV dosyələri CSV kimi endirildi.');
              }}
              className="px-3 h-8 rounded-xl bg-emerald-600/25 border border-emerald-500/45 text-emerald-200 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              CSV
            </button>
          </div>

          {/* Timeline & Recommendations */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 text-[11px]">
            <div className="rounded-xl bg-slate-900/60 border border-slate-800 p-3 space-y-1.5">
              <div className="font-black text-slate-200">
                Sübut Xronologiyası ({activeDossier.timeline.length})
              </div>
              {activeDossier.timeline.length === 0 ? (
                <div className="text-slate-400">Bu hədəf üzrə əvvəlki audit/hadisə izi yoxdur.</div>
              ) : (
                <div className="space-y-1 max-h-40 overflow-y-auto">
                  {activeDossier.timeline.map((t, idx) => (
                    <div key={`${t.tsIso}_${idx}`} className="flex gap-2">
                      <span className="font-mono text-[10px] text-cyan-300 shrink-0">{t.source}</span>
                      <span className="text-slate-300">{t.summary}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="rounded-xl bg-slate-900/60 border border-slate-800 p-3 space-y-1.5">
              <div className="font-black text-emerald-300">Tövsiyə Olunan Müdafiə Tədbirləri</div>
              <ul className="list-disc pl-4 space-y-1 text-slate-300">
                {activeDossier.recommendations.map((rec) => (
                  <li key={rec}>{rec}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-purple-500/40 bg-[#0B1624] p-8 text-center text-xs text-slate-400">
          Hücum edən tərəf haqqında tam dosye toplamaq üçün yuxarıdakı xanaya IP, SOC kodu və ya istifadəçi adını yazıb “Dərin Təhqiqat Başlat” düyməsinə basın.
        </div>
      )}

      {/* History List */}
      {soc.detectiveDossiers.length > 0 && (
        <div className="rounded-2xl border border-slate-700/70 bg-[#0B1624] p-4 space-y-2">
          <div className="text-xs font-black text-purple-300">
            Saxlanılmış DEDEKTİV Dosyeləri ({soc.detectiveDossiers.length})
          </div>
          <div className="flex flex-wrap gap-2">
            {soc.detectiveDossiers.map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => setActiveDossierId(d.id)}
                className={`px-3 py-1.5 rounded-xl border text-[11px] font-bold cursor-pointer ${
                  activeDossier?.id === d.id
                    ? 'bg-purple-500/25 border-purple-400 text-purple-200'
                    : 'bg-slate-900 border-slate-700 text-slate-300'
                }`}
              >
                <span className="font-mono mr-1.5">{d.dossierCode}</span>
                {d.resolvedIp} ({d.riskScore}/100)
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
