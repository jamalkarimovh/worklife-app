import { useMemo, useState } from 'react';
import {
  Award,
  BriefcaseBusiness,
  Calculator,
  CalendarClock,
  CheckCircle2,
  Clock,
  Download,
  FileSignature,
  Plus,
  Send,
  ShieldAlert,
  ShieldCheck,
  UserMinus,
  UserPlus,
  Users,
  XCircle,
} from 'lucide-react';
import { calculateAzPayroll2026 } from '../../core/azTaxEngine.ts';
import {
  addHrTrainingRecord,
  advanceHrCandidateStage,
  calculateVacationPayEstimate2026,
  createHrCandidate,
  createHrLeaveRequest,
  decideHrLeaveRequest,
  exportHrPayrollCsv,
  HR_LEAVE_TYPE_LABELS,
  HR_ORDER_KIND_LABELS,
  HR_WORK_MODE_LABELS,
  issueHrOrderDocument,
  loadHrSuiteState,
  offboardHrEmployee,
  recordHrAttendanceClock,
  toggleHrCandidateOnboarding,
  toggleHrEmployeeNda,
  toggleHrEmployeeSafety,
  updateHrEmployeeKpi,
  upsertHrEmployeeProfile,
  type HrCandidateItem,
  type HrEmployeeProfile,
  type HrLeaveType,
  type HrOrderKind,
  type HrTrainingRecord,
  type HrWorkMode,
} from '../../services/store/hrSuiteStore.ts';
import { createStaffExchangeItem } from '../../services/store/staffExchangeStore.ts';
import type { StaffMemberAccount } from '../../services/store/staffRolesStore.ts';
import { AdminCornerHelp, type AdminCornerHelpKey } from './adminCornerHelp.tsx';

interface HrSuitePanelProps {
  staffAccount: StaffMemberAccount;
  onRefreshStaff: () => void;
  onShowToast: (msg: string) => void;
}

type HrTabId =
  | 'core'
  | 'contracts'
  | 'payroll'
  | 'attendance'
  | 'leave'
  | 'ats'
  | 'compliance'
  | 'analytics';

const HR_TABS: Array<{ id: HrTabId; label: string; helpKey: AdminCornerHelpKey; icon: typeof Users }> = [
  { id: 'core', label: 'Ştat & Dosye', helpKey: 'hr_tab_core', icon: Users },
  { id: 'contracts', label: 'ƏMAS & Əmrlər', helpKey: 'hr_tab_contracts', icon: FileSignature },
  { id: 'payroll', label: 'Əməkhaqqı 2026', helpKey: 'hr_tab_payroll', icon: Calculator },
  { id: 'attendance', label: 'Davamiyyət', helpKey: 'hr_tab_attendance', icon: Clock },
  { id: 'leave', label: 'Məzuniyyət', helpKey: 'hr_tab_leave', icon: CalendarClock },
  { id: 'ats', label: 'ATS & Offboard', helpKey: 'hr_tab_ats', icon: UserPlus },
  { id: 'compliance', label: 'NDA & SƏTƏM', helpKey: 'hr_tab_compliance', icon: ShieldCheck },
  { id: 'analytics', label: 'KPI & Analitika', helpKey: 'hr_tab_analytics', icon: Award },
];

const SHIFT_OPTIONS = ['09:00–18:00', '10:00–19:00', '12:00–21:00', '21:00–06:00', '24/7 SOC Növbə', 'Tam Nəzarət'];

function triggerCsvDownload(csv: string, filename: string) {
  if (typeof document === 'undefined') return;
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function HrSuitePanel({ staffAccount, onRefreshStaff, onShowToast }: HrSuitePanelProps) {
  const [activeTab, setActiveTab] = useState<HrTabId>('core');
  const [tick, setTick] = useState(0);

  // Orders form
  const [orderStaffId, setOrderStaffId] = useState('');
  const [orderKind, setOrderKind] = useState<HrOrderKind>('hiring');
  const [orderTitle, setOrderTitle] = useState('');
  const [orderDate, setOrderDate] = useState(() => new Date().toISOString().slice(0, 10));

  // Leave form
  const [leaveStaffId, setLeaveStaffId] = useState('');
  const [leaveType, setLeaveType] = useState<HrLeaveType>('annual_21');
  const [leaveStart, setLeaveStart] = useState(() => new Date().toISOString().slice(0, 10));
  const [leaveEnd, setLeaveEnd] = useState(() => new Date().toISOString().slice(0, 10));
  const [leaveDays, setLeaveDays] = useState(7);
  const [leaveReason, setLeaveReason] = useState('');

  // ATS Candidate form
  const [candName, setCandName] = useState('');
  const [candRole, setCandRole] = useState('Operator & Dispetçer');
  const [candPhone, setCandPhone] = useState('');
  const [candSalary, setCandSalary] = useState(1400);

  // Offboard
  const [offboardReason, setOffboardReason] = useState('');

  // Training form
  const [trainStaffId, setTrainStaffId] = useState('');
  const [trainTitle, setTrainTitle] = useState('');
  const [trainCategory, setTrainCategory] = useState<HrTrainingRecord['category']>('setem');
  const [trainScore, setTrainScore] = useState('95');

  const hrState = useMemo(() => {
    void tick;
    return loadHrSuiteState();
  }, [tick]);

  const activeProfiles = hrState.profiles.filter((p) => p.status !== 'offboarded');
  const defaultStaffId = hrState.profiles[0]?.staffId ?? '';

  const payrollSummary = useMemo(() => {
    let totalGross = 0;
    let totalNet = 0;
    let totalCompanyCost = 0;
    for (const p of activeProfiles) {
      const grossTotal = p.grossSalaryAzn + p.bonusAzn;
      const calc = calculateAzPayroll2026(grossTotal, 'non_oil_private', true);
      totalGross += grossTotal;
      totalNet += Math.max(0, calc.netSalary - p.deductionAzn);
      totalCompanyCost += calc.totalEmployerCost;
    }
    return {
      totalGross: Math.round(totalGross * 100) / 100,
      totalNet: Math.round(totalNet * 100) / 100,
      totalCompanyCost: Math.round(totalCompanyCost * 100) / 100,
    };
  }, [activeProfiles]);

  const avgKpi =
    activeProfiles.length > 0
      ? Math.round(activeProfiles.reduce((acc, p) => acc + p.kpiScore, 0) / activeProfiles.length)
      : 0;
  const ndaPct =
    activeProfiles.length > 0
      ? Math.round((activeProfiles.filter((p) => p.ndaSigned).length / activeProfiles.length) * 100)
      : 0;
  const setemPct =
    activeProfiles.length > 0
      ? Math.round(
          (activeProfiles.filter((p) => p.safetyTrainingValid).length / activeProfiles.length) * 100
        )
      : 0;
  const remoteCount = activeProfiles.filter((p) => p.workMode === 'remote' || p.workMode === 'hybrid').length;

  const updateProfileField = (
    profile: HrEmployeeProfile,
    patch: Partial<HrEmployeeProfile>
  ) => {
    upsertHrEmployeeProfile({ ...profile, ...patch }, staffAccount.id);
    setTick((t) => t + 1);
  };

  const handleIssueOrder = () => {
    const sid = orderStaffId || defaultStaffId;
    if (!sid) return;
    const order = issueHrOrderDocument(
      {
        staffId: sid,
        kind: orderKind,
        title: orderTitle.trim() || HR_ORDER_KIND_LABELS[orderKind],
        effectiveDateIso: orderDate,
        createdBy: staffAccount.fullName,
      },
      staffAccount.id
    );
    if (order) {
      setOrderTitle('');
      setTick((t) => t + 1);
      onShowToast(`HR Əmri (${order.orderNo}) verildi və Arxivə göndərildi.`);
    }
  };

  const handleSendPayrollToFinance = () => {
    createStaffExchangeItem({
      fromRole: 'hr_manager',
      fromName: staffAccount.fullName,
      toRole: 'finance_accounting',
      kind: 'approval',
      priority: 'high',
      subject: `Aylıq Əməkhaqqı Cədvəli — ${new Date().toISOString().slice(0, 7)}`,
      body: `Aktiv heyət: ${activeProfiles.length} nəfər · Ümumi Brutto: ${payrollSummary.totalGross.toFixed(2)} AZN · Ümumi Net: ${payrollSummary.totalNet.toFixed(2)} AZN · Şirkət Ümumi Xərci: ${payrollSummary.totalCompanyCost.toFixed(2)} AZN (2026 AR Vergi / DSMF).`,
      refCode: `PAY-${new Date().toISOString().slice(0, 7)}`,
      actorUid: staffAccount.id,
    });
    onShowToast('Əməkhaqqı xülasəsi Maliyyə şöbəsinə (Mübadilə) göndərildi.');
  };

  const handleCreateLeave = () => {
    const sid = leaveStaffId || defaultStaffId;
    if (!sid) return;
    const req = createHrLeaveRequest(
      {
        staffId: sid,
        type: leaveType,
        startDateIso: leaveStart,
        endDateIso: leaveEnd,
        daysCount: leaveType === 'paternity_14' ? 14 : leaveDays,
        reason: leaveReason,
      },
      staffAccount.id
    );
    if (req) {
      setLeaveReason('');
      setTick((t) => t + 1);
      onShowToast(`Sorğu yaradıldı (${req.daysCount} gün · ~${req.estimatedPayAzn} AZN).`);
    }
  };

  const handleAddCandidate = () => {
    if (!candName.trim()) {
      onShowToast('Namizədin adını daxil edin.');
      return;
    }
    createHrCandidate(
      {
        fullName: candName.trim(),
        targetRole: candRole,
        phone: candPhone.trim() || '+994 50 000 00 00',
        expectedSalaryAzn: candSalary,
      },
      staffAccount.id
    );
    setCandName('');
    setCandPhone('');
    setTick((t) => t + 1);
    onShowToast('Namizəd ATS axınına əlavə edildi.');
  };

  const handleOffboard = (p: HrEmployeeProfile) => {
    const res = offboardHrEmployee(
      p.staffId,
      offboardReason.trim() || 'Qarşılıqlı razılaşma ilə xitam',
      staffAccount.id,
      staffAccount.fullName
    );
    if (res.ok) {
      setOffboardReason('');
      setTick((t) => t + 1);
      onRefreshStaff();
      onShowToast(`${p.fullName} üzrə Offboarding tamamlandı və Arxivə göndərildi.`);
    }
  };

  const handleAddTraining = () => {
    const sid = trainStaffId || defaultStaffId;
    if (!sid || !trainTitle.trim()) {
      onShowToast('Əməkdaş və təlim adını seçin.');
      return;
    }
    addHrTrainingRecord(
      {
        staffId: sid,
        courseTitle: trainTitle.trim(),
        category: trainCategory,
        score: trainScore ? Number(trainScore) : undefined,
      },
      staffAccount.id
    );
    setTrainTitle('');
    setTick((t) => t + 1);
    onShowToast('Təlim / sertifikat qeyd edildi.');
  };

  const leavePreviewProfile = hrState.profiles.find((p) => p.staffId === (leaveStaffId || defaultStaffId));
  const leavePayPreview = leavePreviewProfile
    ? calculateVacationPayEstimate2026(leavePreviewProfile.grossSalaryAzn, leaveDays, leaveType)
    : 0;

  return (
    <div data-testid="hr-suite-panel" className="space-y-4">
      {/* Header Banner */}
      <div className="rounded-2xl border border-teal-500/35 bg-[#0A1822] p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <BriefcaseBusiness className="w-5 h-5 text-teal-400" />
            <h2 className="text-base font-black text-slate-100">
              Enterprise HR & Kadr İdarəetmə Mərkəzi (HRIS)
            </h2>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-teal-500/15 text-teal-300 border border-teal-500/35">
              2025–2026 AR ƏM & ƏMAS
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mt-0.5">
            9 vəzifə rolu üzrə ştat, ƏMAS müqavilələri, 2026 vergi/DSMF əməkhaqqı, davamiyyət, məzuniyyət, ATS/Offboarding, NDA/SƏTƏM və KPI.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <div className="px-3 py-1.5 rounded-xl bg-slate-900/90 border border-slate-700 text-slate-200 font-bold">
            Aktiv: <span className="text-teal-300">{activeProfiles.length}</span>
          </div>
          <div className="px-3 py-1.5 rounded-xl bg-slate-900/90 border border-slate-700 text-slate-200 font-bold">
            Net Fond: <span className="text-emerald-300">{payrollSummary.totalNet.toFixed(0)} ₼</span>
          </div>
        </div>
      </div>

      {/* 8 Sub-Tab Navigation */}
      <div className="flex flex-wrap gap-1.5">
        {HR_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <div key={tab.id} className="relative">
              <button
                type="button"
                data-testid={`hr-tab-${tab.id}`}
                onClick={() => setActiveTab(tab.id)}
                className={`pl-5 pr-3 py-2 rounded-xl text-[11px] font-bold border inline-flex items-center gap-1.5 cursor-pointer transition ${
                  active
                    ? 'bg-teal-500/20 border-teal-400/60 text-teal-200'
                    : 'bg-[#0C1725] border-slate-700/70 text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
              <AdminCornerHelp k={tab.helpKey} className="top-0.5 left-0.5" />
            </div>
          );
        })}
      </div>

      {/* 1. CORE HR / ŞTAT CƏDVƏLİ */}
      {activeTab === 'core' && (
        <div data-testid="hr-section-core" className="rounded-2xl border border-slate-700/70 bg-[#0B1624] p-4 space-y-3 overflow-x-auto">
          <div className="text-xs font-black text-teal-300 uppercase tracking-wide">
            Ştat Cədvəli & İşçi Dosyeləri (Bütün 9 Şöbə Rolu)
          </div>
          <div className="space-y-2 min-w-[680px]">
            {hrState.profiles.map((p) => (
              <div
                key={p.staffId}
                data-testid={`hr-employee-row-${p.roleId}`}
                className="rounded-xl border border-slate-700/70 bg-slate-900/60 p-3 grid grid-cols-1 md:grid-cols-6 gap-2.5 items-center"
              >
                <div className="md:col-span-2">
                  <div className="text-xs font-bold text-slate-100">{p.fullName}</div>
                  <div className="text-[10.5px] text-slate-400">
                    {p.department} · {p.positionTitle} · Status:{' '}
                    <span className={p.status === 'active' ? 'text-emerald-300' : p.status === 'on_leave' ? 'text-amber-300' : 'text-rose-300'}>
                      {p.status === 'active'
                        ? 'Aktiv'
                        : p.status === 'on_leave'
                          ? 'Məzuniyyətdə'
                          : p.status === 'offboarded'
                            ? 'Offboarded'
                            : 'Dayandırılıb'}
                    </span>
                  </div>
                </div>
                <div>
                  <label className="text-[9.5px] text-slate-400 block mb-0.5">FİN Kod</label>
                  <input
                    type="text"
                    value={p.finCode}
                    onChange={(e) => updateProfileField(p, { finCode: e.target.value })}
                    className="w-full rounded-lg bg-slate-950 border border-slate-700 px-2 py-1 text-[11px] text-slate-100 font-mono"
                  />
                </div>
                <div>
                  <label className="text-[9.5px] text-slate-400 block mb-0.5">İş Rejimi</label>
                  <select
                    value={p.workMode}
                    onChange={(e) => updateProfileField(p, { workMode: e.target.value as HrWorkMode })}
                    className="w-full rounded-lg bg-slate-950 border border-slate-700 px-2 py-1 text-[11px] text-slate-100"
                  >
                    {(Object.keys(HR_WORK_MODE_LABELS) as HrWorkMode[]).map((m) => (
                      <option key={m} value={m}>
                        {HR_WORK_MODE_LABELS[m]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[9.5px] text-slate-400 block mb-0.5">Növbə</label>
                  <select
                    value={p.shiftLabel}
                    onChange={(e) => updateProfileField(p, { shiftLabel: e.target.value })}
                    className="w-full rounded-lg bg-slate-950 border border-slate-700 px-2 py-1 text-[11px] text-slate-100"
                  >
                    {SHIFT_OPTIONS.map((sh) => (
                      <option key={sh} value={sh}>
                        {sh}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[9.5px] text-slate-400 block mb-0.5">Brutto Maaş (₼)</label>
                  <input
                    type="number"
                    min={0}
                    value={p.grossSalaryAzn}
                    onChange={(e) =>
                      updateProfileField(p, { grossSalaryAzn: Number(e.target.value) || 0 })
                    }
                    className="w-full rounded-lg bg-slate-950 border border-slate-700 px-2 py-1 text-[11px] text-emerald-300 font-bold"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 2. ƏMAS CONTRACTS & HR ORDERS */}
      {activeTab === 'contracts' && (
        <div data-testid="hr-section-contracts" className="space-y-3">
          <div className="rounded-2xl border border-teal-500/30 bg-[#0B1624] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-black text-teal-300 uppercase">
                Yeni Rəsmi HR Əmri Yarat (Avtomatik Arxivə Sinxron)
              </div>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-300 border border-amber-500/35">
                ASAN / SİMA İmza — Gələcək Canlı İnteqrasiya
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
              <select
                data-testid="hr-order-staff-select"
                value={orderStaffId || defaultStaffId}
                onChange={(e) => setOrderStaffId(e.target.value)}
                className="rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-slate-100"
              >
                {hrState.profiles.map((p) => (
                  <option key={p.staffId} value={p.staffId}>
                    {p.fullName}
                  </option>
                ))}
              </select>
              <select
                data-testid="hr-order-kind-select"
                value={orderKind}
                onChange={(e) => setOrderKind(e.target.value as HrOrderKind)}
                className="rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-slate-100"
              >
                {(Object.keys(HR_ORDER_KIND_LABELS) as HrOrderKind[]).map((k) => (
                  <option key={k} value={k}>
                    {HR_ORDER_KIND_LABELS[k]}
                  </option>
                ))}
              </select>
              <input
                type="date"
                value={orderDate}
                onChange={(e) => setOrderDate(e.target.value)}
                className="rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-slate-100"
              />
              <div className="relative">
                <button
                  type="button"
                  data-testid="hr-issue-order-btn"
                  onClick={handleIssueOrder}
                  className="w-full pl-5 pr-3 py-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Əmr Ver & Arxivlə
                </button>
                <AdminCornerHelp k="hr_archive_order" className="top-1 left-1" />
              </div>
            </div>
            <input
              type="text"
              data-testid="hr-order-title-input"
              value={orderTitle}
              onChange={(e) => setOrderTitle(e.target.value)}
              placeholder="Əmrin qısa məzmunu (məs: Əmək müqaviləsinin 1 il uzadılması)..."
              className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-slate-100"
            />
          </div>

          <div className="rounded-2xl border border-slate-700/70 bg-[#0B1624] p-4 space-y-2">
            <div className="text-xs font-black text-slate-200">Aktiv ƏMAS Müqavilələri</div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {hrState.profiles.map((p) => (
                <div
                  key={p.staffId}
                  className="rounded-xl border border-slate-700/60 bg-slate-900/60 p-2.5 flex items-center justify-between gap-2"
                >
                  <div>
                    <div className="text-xs font-bold text-slate-100">{p.fullName}</div>
                    <div className="text-[10.5px] font-mono text-teal-300">
                      {p.contractNumber} · Bitmə: {p.contractEndIso || 'Müddətsiz'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      updateProfileField(p, {
                        materialLiabilitySigned: !p.materialLiabilitySigned,
                      })
                    }
                    className={`px-2 py-1 rounded-lg text-[10px] font-bold border cursor-pointer ${
                      p.materialLiabilitySigned
                        ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                        : 'bg-slate-800 text-slate-400 border-slate-700'
                    }`}
                  >
                    {p.materialLiabilitySigned ? 'Maddi Məsuliyyət ✓' : 'Maddi Məsuliyyət'}
                  </button>
                </div>
              ))}
            </div>
          </div>

          {hrState.orders.length > 0 && (
            <div className="rounded-2xl border border-slate-700/70 bg-[#0B1624] p-4 space-y-2">
              <div className="text-xs font-black text-amber-300">Verilmiş HR Əmrləri ({hrState.orders.length})</div>
              {hrState.orders.map((o) => (
                <div
                  key={o.id}
                  className="rounded-xl border border-slate-700/60 bg-slate-900/60 p-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <span className="font-mono font-black text-amber-300 mr-2">{o.orderNo}</span>
                    <span className="font-bold text-slate-100">{o.fullName}</span>
                    <span className="text-slate-400 ml-2">— {o.title}</span>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/35">
                    Arxivləndi ✓
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 3. PAYROLL & 2026 AR TAX ENGINE */}
      {activeTab === 'payroll' && (
        <div data-testid="hr-section-payroll" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-500/35 bg-[#0B1624] p-4">
            <div className="flex flex-wrap gap-4 text-xs">
              <div>
                <div className="text-slate-400 text-[10px]">Ümumi Brutto Fond</div>
                <div className="text-lg font-black text-slate-100">{payrollSummary.totalGross.toFixed(2)} ₼</div>
              </div>
              <div>
                <div className="text-slate-400 text-[10px]">Ümumi Net Əməkhaqqı</div>
                <div className="text-lg font-black text-emerald-300">{payrollSummary.totalNet.toFixed(2)} ₼</div>
              </div>
              <div>
                <div className="text-slate-400 text-[10px]">Şirkət Ümumi Xərci (DSMF daxil)</div>
                <div className="text-lg font-black text-amber-300">{payrollSummary.totalCompanyCost.toFixed(2)} ₼</div>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                data-testid="hr-export-payroll-csv"
                onClick={() => {
                  triggerCsvDownload(
                    exportHrPayrollCsv(activeProfiles),
                    `worklife-payroll-2026-${new Date().toISOString().slice(0, 7)}.csv`
                  );
                  onShowToast('2026 əməkhaqqı CSV cədvəli endirildi.');
                }}
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-bold text-slate-100 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                CSV İxrac
              </button>
              <div className="relative">
                <button
                  type="button"
                  data-testid="hr-send-payroll-finance-btn"
                  onClick={handleSendPayrollToFinance}
                  className="pl-5 pr-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  Maliyyəyə Göndər (Mübadilə)
                </button>
                <AdminCornerHelp k="hr_send_finance" className="top-0.5 left-0.5" />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-700/70 bg-[#0B1624] p-3 overflow-x-auto">
            <table className="w-full text-left text-[11px] min-w-[740px]">
              <thead className="text-slate-400 border-b border-slate-700/70">
                <tr>
                  <th className="py-2 pr-2">Əməkdaş</th>
                  <th className="py-2 pr-2">Brutto (₼)</th>
                  <th className="py-2 pr-2">Bonus (₼)</th>
                  <th className="py-2 pr-2">Gəlir Vergisi</th>
                  <th className="py-2 pr-2">DSMF (İşçi)</th>
                  <th className="py-2 pr-2">İTS</th>
                  <th className="py-2 pr-2">İşsizlik</th>
                  <th className="py-2 pr-2 text-emerald-300">Net Maaş (₼)</th>
                  <th className="py-2 text-amber-300">Şirkət Payı</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {activeProfiles.map((p) => {
                  const calc = calculateAzPayroll2026(
                    p.grossSalaryAzn + p.bonusAzn,
                    'non_oil_private',
                    true
                  );
                  const netFinal = Math.max(0, calc.netSalary - p.deductionAzn);
                  return (
                    <tr key={p.staffId}>
                      <td className="py-2 pr-2 font-bold text-slate-100">{p.fullName}</td>
                      <td className="py-2 pr-2 text-slate-200">{p.grossSalaryAzn.toFixed(2)}</td>
                      <td className="py-2 pr-2">
                        <input
                          type="number"
                          min={0}
                          value={p.bonusAzn}
                          onChange={(e) =>
                            updateProfileField(p, { bonusAzn: Number(e.target.value) || 0 })
                          }
                          className="w-16 rounded bg-slate-900 border border-slate-700 px-1.5 py-0.5 text-[11px] text-sky-300"
                        />
                      </td>
                      <td className="py-2 pr-2 text-slate-300">{calc.incomeTax.toFixed(2)}</td>
                      <td className="py-2 pr-2 text-slate-300">{calc.dsmfEmployee.toFixed(2)}</td>
                      <td className="py-2 pr-2 text-slate-300">{calc.itsEmployee.toFixed(2)}</td>
                      <td className="py-2 pr-2 text-slate-300">{calc.unemploymentEmployee.toFixed(2)}</td>
                      <td className="py-2 pr-2 font-black text-emerald-300">{netFinal.toFixed(2)}</td>
                      <td className="py-2 text-amber-300">{calc.totalEmployerContributions.toFixed(2)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 4. ATTENDANCE / TIME TRACKING */}
      {activeTab === 'attendance' && (
        <div data-testid="hr-section-attendance" className="space-y-3">
          <div className="rounded-2xl border border-slate-700/70 bg-[#0B1624] p-4 space-y-2">
            <div className="text-xs font-black text-sky-300 uppercase">
              İşə Giriş–Çıxış (Clock-In / Clock-Out)
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {activeProfiles.map((p) => (
                <div
                  key={p.staffId}
                  className="rounded-xl border border-slate-700/60 bg-slate-900/60 p-2.5 flex items-center justify-between gap-2"
                >
                  <div>
                    <div className="text-xs font-bold text-slate-100">{p.fullName}</div>
                    <div className="text-[10.5px] text-slate-400">
                      {p.shiftLabel} · {HR_WORK_MODE_LABELS[p.workMode]}
                    </div>
                  </div>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      data-testid={`hr-clock-in-${p.roleId}`}
                      onClick={() => {
                        recordHrAttendanceClock(p.staffId, 'in', p.workMode, staffAccount.id);
                        setTick((t) => t + 1);
                        onShowToast(`${p.fullName}: İşə giriş qeydə alındı.`);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-emerald-600/25 hover:bg-emerald-600/40 border border-emerald-500/40 text-[10.5px] font-bold text-emerald-200 cursor-pointer"
                    >
                      Giriş
                    </button>
                    <button
                      type="button"
                      data-testid={`hr-clock-out-${p.roleId}`}
                      onClick={() => {
                        recordHrAttendanceClock(p.staffId, 'out', p.workMode, staffAccount.id);
                        setTick((t) => t + 1);
                        onShowToast(`${p.fullName}: İşdən çıxış qeydə alındı.`);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-amber-600/25 hover:bg-amber-600/40 border border-amber-500/40 text-[10.5px] font-bold text-amber-200 cursor-pointer"
                    >
                      Çıxış
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-700/70 bg-[#0B1624] p-4 space-y-2">
            <div className="text-xs font-black text-slate-200">
              Son Davamiyyət Qeydləri ({hrState.attendance.length})
            </div>
            {hrState.attendance.length === 0 ? (
              <div className="text-xs text-slate-400">Hələ giriş–çıxış qeydi yoxdur.</div>
            ) : (
              <div className="space-y-1.5 max-h-60 overflow-y-auto">
                {hrState.attendance.slice(0, 20).map((a) => (
                  <div
                    key={a.id}
                    className="rounded-lg bg-slate-900/70 border border-slate-700/60 px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px]"
                  >
                    <span className="font-bold text-slate-100">{a.fullName}</span>
                    <span className="text-slate-400">
                      {a.dateIso} · Giriş: <b className="text-emerald-300">{a.clockIn}</b> · Çıxış:{' '}
                      <b className="text-amber-300">{a.clockOut || '—'}</b> · Gecikmə: {a.lateMinutes} dəq
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 5. LEAVE, VACATION (21d + 14d PATERNITY) & PERMISSIONS */}
      {activeTab === 'leave' && (
        <div data-testid="hr-section-leave" className="space-y-3">
          <div className="rounded-2xl border border-amber-500/35 bg-[#0B1624] p-4 space-y-3">
            <div className="text-xs font-black text-amber-300 uppercase">
              Məzuniyyət, Atalıq (14 gün ödənişli), Bülleten & İcazə Sorğusu (2025–2026 AR ƏM)
            </div>
            <div className="text-[11px] text-slate-300 bg-amber-500/10 border border-amber-500/25 rounded-xl px-3 py-2">
              <b>AR Əmək Məcəlləsi Qaydası:</b> Məzuniyyət haqqı son əməkhaqqından aşağı ola bilməz və məzuniyyət başlamazdan ən azı 3 gün əvvəl ödənilir. Təxmini ödəniş: <b className="text-emerald-300">{leavePayPreview.toFixed(2)} AZN</b>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-5 gap-2">
              <select
                data-testid="hr-leave-staff-select"
                value={leaveStaffId || defaultStaffId}
                onChange={(e) => setLeaveStaffId(e.target.value)}
                className="rounded-xl bg-slate-900 border border-slate-700 px-2.5 py-2 text-xs text-slate-100"
              >
                {hrState.profiles.map((p) => (
                  <option key={p.staffId} value={p.staffId}>
                    {p.fullName} (Qalıq: {p.annualLeaveTotalDays - p.annualLeaveUsedDays} gün)
                  </option>
                ))}
              </select>
              <select
                data-testid="hr-leave-type-select"
                value={leaveType}
                onChange={(e) => {
                  const t = e.target.value as HrLeaveType;
                  setLeaveType(t);
                  if (t === 'paternity_14') setLeaveDays(14);
                }}
                className="rounded-xl bg-slate-900 border border-slate-700 px-2.5 py-2 text-xs text-slate-100"
              >
                {(Object.keys(HR_LEAVE_TYPE_LABELS) as HrLeaveType[]).map((t) => (
                  <option key={t} value={t}>
                    {HR_LEAVE_TYPE_LABELS[t]}
                  </option>
                ))}
              </select>
              <input
                type="date"
                value={leaveStart}
                onChange={(e) => setLeaveStart(e.target.value)}
                className="rounded-xl bg-slate-900 border border-slate-700 px-2.5 py-2 text-xs text-slate-100"
              />
              <input
                type="date"
                value={leaveEnd}
                onChange={(e) => setLeaveEnd(e.target.value)}
                className="rounded-xl bg-slate-900 border border-slate-700 px-2.5 py-2 text-xs text-slate-100"
              />
              <input
                type="number"
                min={1}
                disabled={leaveType === 'paternity_14'}
                value={leaveType === 'paternity_14' ? 14 : leaveDays}
                onChange={(e) => setLeaveDays(Number(e.target.value) || 1)}
                className="rounded-xl bg-slate-900 border border-slate-700 px-2.5 py-2 text-xs text-slate-100"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                value={leaveReason}
                onChange={(e) => setLeaveReason(e.target.value)}
                placeholder="Səbəb və ya əlavə qeyd..."
                className="flex-1 min-w-[200px] rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-slate-100"
              />
              <button
                type="button"
                data-testid="hr-create-leave-btn"
                onClick={handleCreateLeave}
                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black cursor-pointer"
              >
                Sorğu Yarat
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-700/70 bg-[#0B1624] p-4 space-y-2">
            <div className="text-xs font-black text-slate-200">
              Məzuniyyət & İcazə Sorğuları ({hrState.leaveRequests.length})
            </div>
            {hrState.leaveRequests.length === 0 ? (
              <div className="text-xs text-slate-400">Aktiv məzuniyyət və ya icazə sorğusu yoxdur.</div>
            ) : (
              hrState.leaveRequests.map((r) => (
                <div
                  key={r.id}
                  data-testid={`hr-leave-row-${r.id}`}
                  className="rounded-xl border border-slate-700/70 bg-slate-900/60 p-3 flex flex-wrap items-center justify-between gap-2"
                >
                  <div>
                    <div className="text-xs font-bold text-slate-100">
                      {r.fullName} — {HR_LEAVE_TYPE_LABELS[r.type]}
                    </div>
                    <div className="text-[10.5px] text-slate-400">
                      {r.startDateIso} → {r.endDateIso} · {r.daysCount} gün · Təxmini ödəniş:{' '}
                      <b className="text-emerald-300">{r.estimatedPayAzn.toFixed(2)} ₼</b>
                    </div>
                  </div>
                  {r.status === 'pending' ? (
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        data-testid={`hr-leave-approve-${r.id}`}
                        onClick={() => {
                          decideHrLeaveRequest(r.id, 'approved', staffAccount.id, staffAccount.fullName);
                          setTick((t) => t + 1);
                          onShowToast('Sorğu təsdiqləndi, HR əmri yaradıldı və Arxivə göndərildi.');
                        }}
                        className="px-2.5 py-1 rounded-lg bg-emerald-600/25 hover:bg-emerald-600/40 border border-emerald-500/45 text-[11px] font-bold text-emerald-200 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Təsdiqlə
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          decideHrLeaveRequest(r.id, 'rejected', staffAccount.id, staffAccount.fullName);
                          setTick((t) => t + 1);
                          onShowToast('Sorğu rədd edildi.');
                        }}
                        className="px-2.5 py-1 rounded-lg bg-rose-600/25 hover:bg-rose-600/40 border border-rose-500/45 text-[11px] font-bold text-rose-200 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        Rədd Et
                      </button>
                    </div>
                  ) : (
                    <span
                      className={`text-[10.5px] font-bold px-2.5 py-1 rounded-full border ${
                        r.status === 'approved'
                          ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                          : 'bg-rose-500/15 text-rose-300 border-rose-500/40'
                      }`}
                    >
                      {r.status === 'approved' ? 'Təsdiqləndi ✓' : 'Rədd edildi'}
                    </span>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* 6. ATS, ONBOARDING & OFFBOARDING */}
      {activeTab === 'ats' && (
        <div data-testid="hr-section-ats" className="space-y-3">
          <div className="rounded-2xl border border-purple-500/35 bg-[#0B1624] p-4 space-y-2.5">
            <div className="text-xs font-black text-purple-300 uppercase">
              İşə Qəbul (ATS) — Yeni Namizəd
            </div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
              <input
                type="text"
                data-testid="hr-cand-name-input"
                value={candName}
                onChange={(e) => setCandName(e.target.value)}
                placeholder="Namizəd Adı Soyadı"
                className="rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-slate-100"
              />
              <input
                type="text"
                value={candRole}
                onChange={(e) => setCandRole(e.target.value)}
                placeholder="Hədəf Vəzifə"
                className="rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-slate-100"
              />
              <input
                type="text"
                value={candPhone}
                onChange={(e) => setCandPhone(e.target.value)}
                placeholder="Telefon (+994...)"
                className="rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-slate-100"
              />
              <div className="flex gap-2">
                <input
                  type="number"
                  value={candSalary}
                  onChange={(e) => setCandSalary(Number(e.target.value) || 0)}
                  className="w-24 rounded-xl bg-slate-900 border border-slate-700 px-2.5 py-2 text-xs text-slate-100"
                />
                <button
                  type="button"
                  data-testid="hr-add-cand-btn"
                  onClick={handleAddCandidate}
                  className="flex-1 rounded-xl bg-purple-500 hover:bg-purple-400 text-slate-950 text-xs font-black cursor-pointer"
                >
                  Əlavə Et
                </button>
              </div>
            </div>
            {hrState.candidates.map((c) => (
              <div
                key={c.id}
                className="rounded-xl border border-slate-700/70 bg-slate-900/60 p-3 flex flex-wrap items-center justify-between gap-2"
              >
                <div>
                  <div className="text-xs font-bold text-slate-100">
                    {c.fullName} — <span className="text-purple-300">{c.targetRole}</span>
                  </div>
                  <div className="text-[10.5px] text-slate-400">
                    {c.phone} · Gözlənilən maaş: {c.expectedSalaryAzn} ₼
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <select
                    value={c.stage}
                    onChange={(e) => {
                      advanceHrCandidateStage(c.id, e.target.value as HrCandidateItem['stage'], staffAccount.id);
                      setTick((t) => t + 1);
                    }}
                    className="rounded-lg bg-slate-950 border border-slate-700 px-2 py-1 text-[10.5px] text-slate-100"
                  >
                    <option value="applied">Müraciət</option>
                    <option value="interview">Müsahibə</option>
                    <option value="offer">Təklif</option>
                    <option value="hired">İşə Qəbul ✓</option>
                    <option value="rejected">Rədd</option>
                  </select>
                  {(['account', 'nda', 'emas', 'hardware'] as const).map((step) => (
                    <button
                      key={step}
                      type="button"
                      onClick={() => {
                        toggleHrCandidateOnboarding(c.id, step, staffAccount.id);
                        setTick((t) => t + 1);
                      }}
                      className={`px-2 py-1 rounded-lg text-[10px] font-bold border cursor-pointer ${
                        c.onboardingSteps[step]
                          ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                          : 'bg-slate-800 text-slate-400 border-slate-700'
                      }`}
                    >
                      {step.toUpperCase()}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-2xl border border-rose-500/35 bg-[#0B1624] p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-black text-rose-300 uppercase">
              <UserMinus className="w-4 h-4" />
              Offboarding (Girişin Bağlanması, Xitam Əmri & Arxivləmə)
            </div>
            <input
              type="text"
              value={offboardReason}
              onChange={(e) => setOffboardReason(e.target.value)}
              placeholder="Xitam səbəbi (məs: Qarşılıqlı razılaşma)..."
              className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-slate-100"
            />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {activeProfiles
                .filter((p) => p.staffId !== staffAccount.id)
                .map((p) => (
                  <div
                    key={p.staffId}
                    className="rounded-xl border border-slate-700/60 bg-slate-900/60 p-2.5 flex items-center justify-between gap-2"
                  >
                    <span className="text-xs font-bold text-slate-100">{p.fullName}</span>
                    <button
                      type="button"
                      data-testid={`hr-offboard-${p.roleId}`}
                      onClick={() => handleOffboard(p)}
                      className="px-2.5 py-1 rounded-lg bg-rose-600/20 hover:bg-rose-600/35 border border-rose-500/40 text-[10.5px] font-bold text-rose-200 cursor-pointer"
                    >
                      Offboarding Et
                    </button>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* 7. NDA, PRIVACY POLICIES, SƏTƏM & DISCIPLINARY */}
      {activeTab === 'compliance' && (
        <div data-testid="hr-section-compliance" className="space-y-3">
          <div className="rounded-2xl border border-slate-700/70 bg-[#0B1624] p-4 space-y-2">
            <div className="text-xs font-black text-amber-300 uppercase">
              Məcburi Məxfilik & SƏTƏM Siyasətləri
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {hrState.policies.map((pol) => (
                <div
                  key={pol.id}
                  className="rounded-xl border border-slate-700/60 bg-slate-900/60 p-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10.5px] font-bold text-amber-300">{pol.code}</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-teal-500/15 text-teal-300 border border-teal-500/35">
                      {pol.version}
                    </span>
                  </div>
                  <div className="text-xs font-bold text-slate-100 mt-1">{pol.title}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-700/70 bg-[#0B1624] p-4 space-y-2">
            <div className="text-xs font-black text-slate-200">
              Əməkdaş NDA, SƏTƏM & İntizam Nəzarəti
            </div>
            {hrState.profiles.map((p) => (
              <div
                key={p.staffId}
                className="rounded-xl border border-slate-700/60 bg-slate-900/60 p-2.5 flex flex-wrap items-center justify-between gap-2"
              >
                <span className="text-xs font-bold text-slate-100">{p.fullName}</span>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    data-testid={`hr-toggle-nda-${p.roleId}`}
                    onClick={() => {
                      toggleHrEmployeeNda(p.staffId, staffAccount.id);
                      setTick((t) => t + 1);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[10.5px] font-bold border cursor-pointer ${
                      p.ndaSigned
                        ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                        : 'bg-rose-500/15 text-rose-300 border-rose-500/40'
                    }`}
                  >
                    {p.ndaSigned ? 'NDA İmzalı ✓' : 'NDA Gözləyir'}
                  </button>
                  <button
                    type="button"
                    data-testid={`hr-toggle-setem-${p.roleId}`}
                    onClick={() => {
                      toggleHrEmployeeSafety(p.staffId, staffAccount.id);
                      setTick((t) => t + 1);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[10.5px] font-bold border cursor-pointer ${
                      p.safetyTrainingValid
                        ? 'bg-sky-500/15 text-sky-300 border-sky-500/40'
                        : 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                    }`}
                  >
                    {p.safetyTrainingValid ? 'SƏTƏM Keçilib ✓' : 'SƏTƏM Tələb Olunur'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      issueHrOrderDocument(
                        {
                          staffId: p.staffId,
                          kind: 'disciplinary_warning',
                          title: 'Rəsmi daxili intizam xəbərdarlığı',
                          effectiveDateIso: new Date().toISOString().slice(0, 10),
                          createdBy: staffAccount.fullName,
                        },
                        staffAccount.id
                      );
                      setTick((t) => t + 1);
                      onShowToast(`${p.fullName} üçün xəbərdarlıq əmri verildi və Arxivə düşdü.`);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-amber-600/20 hover:bg-amber-600/35 border border-amber-500/40 text-[10.5px] font-bold text-amber-200 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <ShieldAlert className="w-3 h-3" />
                    Xəbərdarlıq
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 8. KPI, TRAINING & HR ANALYTICS */}
      {activeTab === 'analytics' && (
        <div data-testid="hr-section-analytics" className="space-y-3">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              { label: 'Orta KPI Balı', value: `${avgKpi}/100`, color: 'text-teal-300' },
              { label: 'NDA Tamamlanma', value: `${ndaPct}%`, color: 'text-emerald-300' },
              { label: 'SƏTƏM Uyğunluğu', value: `${setemPct}%`, color: 'text-sky-300' },
              { label: 'Remote / Hibrid Heyət', value: String(remoteCount), color: 'text-purple-300' },
            ].map((k) => (
              <div key={k.label} className="rounded-xl border border-slate-700/70 bg-[#0D1A29] p-3">
                <div className="text-[10.5px] text-slate-400">{k.label}</div>
                <div className={`text-2xl font-black mt-0.5 ${k.color}`}>{k.value}</div>
              </div>
            ))}
          </div>

          <div className="rounded-2xl border border-slate-700/70 bg-[#0B1624] p-4 space-y-2">
            <div className="text-xs font-black text-pink-300 uppercase">
              Əməkdaş KPI Balları (0–100)
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {activeProfiles.map((p) => (
                <div
                  key={p.staffId}
                  className="rounded-xl border border-slate-700/60 bg-slate-900/60 p-2.5 flex items-center justify-between gap-2"
                >
                  <span className="text-xs font-bold text-slate-100">{p.fullName}</span>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={p.kpiScore}
                      onChange={(e) => {
                        updateHrEmployeeKpi(p.staffId, Number(e.target.value) || 0, staffAccount.id);
                        setTick((t) => t + 1);
                      }}
                      className="w-16 rounded bg-slate-950 border border-slate-700 px-2 py-1 text-xs text-teal-300 font-bold"
                    />
                    <span className="text-[11px] text-slate-400">/100</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-700/70 bg-[#0B1624] p-4 space-y-2.5">
            <div className="text-xs font-black text-sky-300 uppercase">
              Təlim & Sertifikat Əlavə Et
            </div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
              <select
                value={trainStaffId || defaultStaffId}
                onChange={(e) => setTrainStaffId(e.target.value)}
                className="rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-slate-100"
              >
                {activeProfiles.map((p) => (
                  <option key={p.staffId} value={p.staffId}>
                    {p.fullName}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={trainTitle}
                onChange={(e) => setTrainTitle(e.target.value)}
                placeholder="Kurs / Təlim adı"
                className="rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-slate-100"
              />
              <select
                value={trainCategory}
                onChange={(e) => setTrainCategory(e.target.value as HrTrainingRecord['category'])}
                className="rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-slate-100"
              >
                <option value="setem">SƏTƏM</option>
                <option value="cyber">Kiber Təhlükəsizlik</option>
                <option value="service">Müştəri Xidməti</option>
                <option value="leadership">İdarəetmə</option>
              </select>
              <div className="flex gap-2">
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={trainScore}
                  onChange={(e) => setTrainScore(e.target.value)}
                  className="w-16 rounded-xl bg-slate-900 border border-slate-700 px-2 py-2 text-xs text-slate-100"
                />
                <button
                  type="button"
                  onClick={handleAddTraining}
                  className="flex-1 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-black cursor-pointer"
                >
                  Qeyd Et
                </button>
              </div>
            </div>
            {hrState.trainings.map((tr) => (
              <div
                key={tr.id}
                className="rounded-lg bg-slate-900/70 border border-slate-700/60 px-3 py-1.5 flex items-center justify-between text-xs"
              >
                <span>
                  <b className="text-slate-100">{tr.fullName}</b> — {tr.courseTitle}
                </span>
                <span className="text-emerald-300 font-bold">
                  {tr.score !== undefined ? `${tr.score} bal` : 'Planlaşdırılıb'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
