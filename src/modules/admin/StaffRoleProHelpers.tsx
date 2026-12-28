import { useMemo, useState } from 'react';
import {
  Calculator,
  CheckCircle2,
  Clock,
  Download,
  FileJson,
  Lock,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Store,
  TrendingUp,
  Users,
} from 'lucide-react';
import {
  calculateAzBusinessTax,
  calculateAzPayroll2026,
  validateVoen,
  type BusinessTaxRegime,
} from '../../core/azTaxEngine.ts';
import type { AuditLogEntry } from '../../core/security.ts';
import {
  STAFF_PERMISSION_META,
  STAFF_ROLE_TEMPLATES,
  type CompanyEntityRecord,
  type JobListing,
  type KycVerificationRecord,
  type MarketStoreItem,
  type MaterialOrder,
  type MissingReceiptDiagnostic,
  type StaffMemberAccount,
  type StaffRoleId,
  type UserSanctionRecord,
  type WalletState,
  type WorkLifeDocumentRecord,
  type WorkerReviewItem,
} from '../../services/worklifeStore.ts';
import type { PublicUserDirectoryEntry } from '../auth/AuthContext.tsx';
import { AdminCornerHelp } from './adminCornerHelp.tsx';

function downloadTextFile(filename: string, content: string, mime: string) {
  try {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  } catch {
    // Safe in jsdom
  }
}

// =========================================================================
// 1. DIRECTOR EXECUTIVE PRO HELPER (Match Rate, 4-Sided Balance, 8-Dept SLA)
// =========================================================================
export function DirectorExecutiveProHelper({
  users,
  jobs,
  stores,
  allStaff,
  unresolvedErrorsCount,
  auditChainValid,
}: {
  users: PublicUserDirectoryEntry[];
  jobs: JobListing[];
  stores: MarketStoreItem[];
  allStaff: StaffMemberAccount[];
  unresolvedErrorsCount: number;
  auditChainValid: boolean;
}) {
  const matchedOrDone = jobs.filter((j) => j.status === 'assigned' || j.status === 'completed').length;
  const matchRatePct = jobs.length > 0 ? Math.round((matchedOrDone / jobs.length) * 100) : 0;
  const empCnt = users.filter((u) => (u.ownedPortals ?? [u.activePortal]).includes('employer')).length;
  const wrkCnt = users.filter((u) => (u.ownedPortals ?? [u.activePortal]).includes('worker')).length;
  const delCnt = users.filter((u) => (u.ownedPortals ?? [u.activePortal]).includes('delivery')).length;

  const deptRows = (Object.keys(STAFF_ROLE_TEMPLATES) as StaffRoleId[]).map((roleId) => {
    const members = allStaff.filter((s) => s.roleId === roleId);
    const active = members.filter((m) => m.status === 'active').length;
    const handled = members.reduce((sum, m) => sum + (m.handledCount || 0), 0);
    return {
      roleId,
      name: STAFF_ROLE_TEMPLATES[roleId].shortTitle,
      color: STAFF_ROLE_TEMPLATES[roleId].accentHex,
      active,
      total: members.length,
      handled,
    };
  });

  return (
    <div
      data-testid="pro-helper-director"
      className="relative rounded-2xl bg-[#0E1729] border border-yellow-500/45 p-3.5 pl-5 space-y-3"
    >
      <AdminCornerHelp k="pro_director" className="top-1.5 left-1.5" />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-black text-yellow-300 inline-flex items-center gap-1.5">
          <TrendingUp className="w-4 h-4" />
          İcra Mərkəzi: Bazar Likvidliyi &amp; 8 Şöbə SLA Xülasəsi
        </p>
        <span
          className={`px-2 py-0.5 rounded-full text-[9.5px] font-black border ${
            auditChainValid
              ? 'bg-emerald-950/70 border-emerald-500/50 text-emerald-300'
              : 'bg-rose-950/70 border-rose-500/60 text-rose-300'
          }`}
        >
          Audit Zənciri: {auditChainValid ? 'Tam & Etibarlı ✓' : 'Yoxlanmalıdır ⚠'}
        </span>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 text-xs">
        <div className="p-2.5 rounded-xl bg-[#111B2E] border border-slate-700/70">
          <p className="text-[10px] text-slate-400">Uyğunlaşma (Match Rate)</p>
          <p className="text-lg font-black font-mono text-emerald-300">{matchRatePct}%</p>
        </div>
        <div className="p-2.5 rounded-xl bg-[#111B2E] border border-slate-700/70">
          <p className="text-[10px] text-slate-400">4-Tərəfli Bazar Nisbəti</p>
          <p className="text-xs font-black font-mono text-sky-300 pt-1">
            {empCnt} : {wrkCnt} : {stores.length} : {delCnt}
          </p>
        </div>
        <div className="p-2.5 rounded-xl bg-[#111B2E] border border-slate-700/70">
          <p className="text-[10px] text-slate-400">Ümumi Şöbə İcrası</p>
          <p className="text-lg font-black font-mono text-yellow-300">
            {deptRows.reduce((s, d) => s + d.handled, 0)}
          </p>
        </div>
        <div className="p-2.5 rounded-xl bg-[#111B2E] border border-slate-700/70">
          <p className="text-[10px] text-slate-400">Açıq Sistem Xətası</p>
          <p className={`text-lg font-black font-mono ${unresolvedErrorsCount > 0 ? 'text-rose-300' : 'text-emerald-300'}`}>
            {unresolvedErrorsCount}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
        {deptRows.map((d) => (
          <div key={d.roleId} className="px-2.5 py-1.5 rounded-lg bg-[#111B2E] border border-slate-800 flex items-center justify-between gap-2 text-[10px]">
            <span className="font-bold truncate" style={{ color: d.color }}>{d.name}</span>
            <span className="font-mono text-slate-200 shrink-0">{d.handled} icra</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// =========================================================================
// 2. FINANCE & ACCOUNTING PRO HELPER (Daily Reconciliation + 2026 azTaxEngine)
// =========================================================================
export function FinanceAccountingProHelper({
  wallet,
  receipts,
  orders,
  missingReceipts,
  onShowToast,
}: {
  wallet: WalletState;
  receipts: WorkLifeDocumentRecord[];
  orders: MaterialOrder[];
  missingReceipts: MissingReceiptDiagnostic[];
  onShowToast: (msg: string) => void;
}) {
  const [voenInput, setVoenInput] = useState('1400123451');
  const [grossSalary, setGrossSalary] = useState('1200');
  const [bizAmount, setBizAmount] = useState('1000');
  const [bizRegime, setBizRegime] = useState<BusinessTaxRegime>('simplified_2');

  const isVoenValid = validateVoen(voenInput);
  const voenKind =
    voenInput.replace(/\s+/g, '').endsWith('1')
      ? 'MMC / Hüquqi şəxs'
      : voenInput.replace(/\s+/g, '').endsWith('2')
        ? 'Fərdi sahibkar'
        : '—';

  const payroll = useMemo(
    () => calculateAzPayroll2026(Number(grossSalary) || 0, 'non_oil_private'),
    [grossSalary]
  );
  const bizTax = useMemo(
    () => calculateAzBusinessTax({ grossAmountAzn: Number(bizAmount) || 0, regime: bizRegime }),
    [bizAmount, bizRegime]
  );

  const rejectedOrders = orders.filter((o) => o.status === 'rejected').length;
  const matchedReceipts = receipts.length;
  const diffCount = Math.max(0, wallet.transactions.length - matchedReceipts);

  const handleExportReconCsv = () => {
    const csv = [
      'Göstərici,Dəyər',
      `Cüzdan Əməliyyatları,${wallet.transactions.length}`,
      `Rəsmi Çek/Qaimə,${matchedReceipts}`,
      `Çatışmayan Qaimə,${missingReceipts.length}`,
      `İmtina Edilən Sifariş,${rejectedOrders}`,
      `Uyğunsuzluq Fərqi,${diffCount}`,
    ].join('\r\n');
    downloadTextFile(`worklife-finance-recon-${new Date().toISOString().slice(0, 10)}.csv`, `\uFEFF${csv}`, 'text/csv;charset=utf-8;');
    onShowToast('Üzləşdirmə CSV hesabatı yükləndi');
  };

  return (
    <div data-testid="pro-helper-finance" className="grid grid-cols-1 xl:grid-cols-2 gap-3">
      {/* Reconciliation Card */}
      <div className="relative rounded-2xl bg-[#0E1729] border border-emerald-500/45 p-3.5 pl-5 space-y-2.5">
        <AdminCornerHelp k="pro_finance_recon" className="top-1.5 left-1.5" />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-black text-emerald-300">Gündəlik Çoxtərəfli Üzləşdirmə</p>
          <button
            type="button"
            data-testid="finance-recon-csv-btn"
            onClick={handleExportReconCsv}
            className="!min-w-0 h-7 px-2.5 rounded-lg bg-emerald-600/25 border border-emerald-400/60 text-emerald-200 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <Download className="w-3 h-3" /> CSV İxrac
          </button>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[10.5px]">
          <div className="p-2 rounded-xl bg-[#111B2E]">
            <p className="text-slate-400">Əməliyyat</p>
            <p className="text-base font-black font-mono text-white">{wallet.transactions.length}</p>
          </div>
          <div className="p-2 rounded-xl bg-[#111B2E]">
            <p className="text-slate-400">Çek / Qaimə</p>
            <p className="text-base font-black font-mono text-sky-300">{matchedReceipts}</p>
          </div>
          <div className="p-2 rounded-xl bg-[#111B2E]">
            <p className="text-slate-400">Çatışmayan</p>
            <p className="text-base font-black font-mono text-rose-300">{missingReceipts.length}</p>
          </div>
          <div className="p-2 rounded-xl bg-[#111B2E]">
            <p className="text-slate-400">İmtina Sifariş</p>
            <p className="text-base font-black font-mono text-amber-300">{rejectedOrders}</p>
          </div>
        </div>
        <div className="px-2.5 py-1.5 rounded-lg bg-[#1A160B] border border-amber-500/40 text-[10px] text-amber-200 inline-flex items-center gap-1.5 w-full">
          <Lock className="w-3 h-3 shrink-0" />
          <span>AniPay / m10 Escrow və e-Qaimə / e-Kassa inteqrasiyası — Gələcəkdə aktiv ediləcək</span>
        </div>
      </div>

      {/* 2026 AR Tax / DSMF / VÖEN Calculator */}
      <div className="relative rounded-2xl bg-[#0E1729] border border-sky-500/45 p-3.5 pl-5 space-y-2.5">
        <AdminCornerHelp k="pro_finance_tax" className="top-1.5 left-1.5" />
        <p className="text-xs font-black text-sky-300 inline-flex items-center gap-1.5">
          <Calculator className="w-3.5 h-3.5" /> 2026 AR Vergi / DSMF &amp; VÖEN Kalkulyatoru
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[10.5px]">
          <div className="space-y-1">
            <label className="text-[9.5px] text-slate-400 font-bold">VÖEN Yoxlanışı (10 rəqəm)</label>
            <input
              data-testid="finance-voen-input"
              value={voenInput}
              onChange={(e) => setVoenInput(e.target.value)}
              className="w-full h-8 px-2.5 rounded-lg bg-[#08121B] border border-slate-700 text-xs font-mono text-white"
            />
            <p className={`text-[9.5px] font-bold ${isVoenValid ? 'text-emerald-300' : 'text-rose-300'}`}>
              {isVoenValid ? `Etibarlı VÖEN ✓ (${voenKind})` : 'Yanlış VÖEN formatı'}
            </p>
          </div>
          <div className="space-y-1">
            <label className="text-[9.5px] text-slate-400 font-bold">Brüt Əməkhaqqı (AZN)</label>
            <input
              data-testid="finance-payroll-input"
              value={grossSalary}
              onChange={(e) => setGrossSalary(e.target.value)}
              className="w-full h-8 px-2.5 rounded-lg bg-[#08121B] border border-slate-700 text-xs font-mono text-white"
            />
            <p className="text-[9.5px] text-slate-300">
              Xalis: <strong className="text-emerald-300">{payroll.netSalary} ₼</strong> · DSMF:{' '}
              {payroll.dsmfEmployee} ₼ · İTS: {payroll.itsEmployee} ₼
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-[10.5px]">
          <input
            value={bizAmount}
            onChange={(e) => setBizAmount(e.target.value)}
            className="w-24 h-7 px-2 rounded-lg bg-[#08121B] border border-slate-700 text-xs font-mono text-white"
          />
          <select
            value={bizRegime}
            onChange={(e) => setBizRegime(e.target.value as BusinessTaxRegime)}
            className="h-7 px-2 rounded-lg bg-[#08121B] border border-slate-700 text-[10.5px] text-white"
          >
            <option value="simplified_2">Sadələşdirilmiş (2%)</option>
            <option value="vat_18">ƏDV (18%)</option>
            <option value="horeca_8">HoReCa (8%)</option>
            <option value="horeca_cashless_6">HoReCa Nağdsız (6%)</option>
          </select>
          <span className="text-slate-300">
            Vergi: <strong className="text-amber-300">{bizTax.taxAmountAzn} ₼</strong> · Xalis:{' '}
            <strong className="text-emerald-300">{bizTax.netRevenueAzn} ₼</strong>
          </span>
        </div>
      </div>
    </div>
  );
}

// =========================================================================
// 3. PARTNER & KYC PRO HELPER (Risk Tiers + VÖEN Validator)
// =========================================================================
export function PartnerKycProHelper({
  users,
  companies,
  stores,
  kycMap,
  sanctions,
}: {
  users: PublicUserDirectoryEntry[];
  companies: CompanyEntityRecord[];
  stores: MarketStoreItem[];
  kycMap: Record<string, KycVerificationRecord>;
  sanctions: UserSanctionRecord[];
}) {
  const [voenDraft, setVoenDraft] = useState('');
  const sanctionedUids = new Set(sanctions.filter((s) => s.active).map((s) => s.targetUid));

  let low = 0;
  let mid = 0;
  let high = 0;
  for (const u of users) {
    const kyc = kycMap[u.uid]?.status;
    if (sanctionedUids.has(u.uid) || kyc === 'rejected') high += 1;
    else if (!u.phone || kyc !== 'approved') mid += 1;
    else low += 1;
  }

  const voenValid = voenDraft.trim().length > 0 ? validateVoen(voenDraft) : null;

  return (
    <div
      data-testid="pro-helper-kyc"
      className="relative rounded-2xl bg-[#0E1729] border border-orange-500/45 p-3.5 pl-5 space-y-2.5"
    >
      <AdminCornerHelp k="pro_kyc_risk" className="top-1.5 left-1.5" />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-black text-orange-300 inline-flex items-center gap-1.5">
          <ShieldCheck className="w-4 h-4" /> Risk Təsnifatı &amp; Canlı VÖEN Yoxlayıcı
        </p>
        <span className="text-[10px] text-slate-400 inline-flex items-center gap-1">
          <Store className="w-3 h-3 text-amber-300" /> {stores.length} market · {companies.length} şirkət
        </span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 text-[10.5px]">
        <div className="p-2 rounded-xl bg-emerald-950/35 border border-emerald-500/35">
          <p className="text-emerald-300 font-bold">Aşağı Risk</p>
          <p className="text-base font-black font-mono text-white">{low}</p>
        </div>
        <div className="p-2 rounded-xl bg-amber-950/35 border border-amber-500/35">
          <p className="text-amber-300 font-bold">Orta Risk (Gözləyir)</p>
          <p className="text-base font-black font-mono text-white">{mid}</p>
        </div>
        <div className="p-2 rounded-xl bg-rose-950/35 border border-rose-500/35">
          <p className="text-rose-300 font-bold">Yüksək Risk</p>
          <p className="text-base font-black font-mono text-white">{high}</p>
        </div>
        <div className="p-2 rounded-xl bg-[#111B2E] border border-slate-700 space-y-1">
          <input
            data-testid="kyc-voen-check-input"
            value={voenDraft}
            onChange={(e) => setVoenDraft(e.target.value)}
            placeholder="VÖEN yoxla (10 rəqəm)..."
            className="w-full h-7 px-2 rounded bg-[#08121B] border border-slate-700 text-[10.5px] font-mono text-white"
          />
          {voenValid !== null && (
            <p className={`text-[9px] font-bold ${voenValid ? 'text-emerald-300' : 'text-rose-300'}`}>
              {voenValid ? 'Düzgün VÖEN ✓' : 'Etibarsız VÖEN'}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

// =========================================================================
// 4. MODERATION TRUST & SAFETY PRO HELPER (Unified Trust Score 0-100)
// =========================================================================
export function ModerationTrustProHelper({
  users,
  jobs,
  reviews,
  sanctions,
  kycMap,
}: {
  users: PublicUserDirectoryEntry[];
  jobs: JobListing[];
  reviews: WorkerReviewItem[];
  sanctions: UserSanctionRecord[];
  kycMap: Record<string, KycVerificationRecord>;
}) {
  const scoredUsers = useMemo(() => {
    return users
      .map((u) => {
        let score = 80;
        if (kycMap[u.uid]?.status === 'approved') score += 10;
        const userSanctions = sanctions.filter((s) => s.active && s.targetUid === u.uid).length;
        score -= userSanctions * 35;
        const cancelled = jobs.filter((j) => j.employerId === u.uid && j.status === 'cancelled').length;
        score -= cancelled * 10;
        const userReviews = reviews.filter((r) => r.workerId === u.uid || r.employerId === u.uid);
        if (userReviews.length > 0) {
          const avg = userReviews.reduce((s, r) => s + r.stars, 0) / userReviews.length;
          if (avg >= 4.5) score += 10;
          else if (avg < 3) score -= 15;
        }
        score = Math.max(0, Math.min(100, score));
        return { user: u, score, userSanctions };
      })
      .sort((a, b) => a.score - b.score)
      .slice(0, 6);
  }, [users, jobs, reviews, sanctions, kycMap]);

  return (
    <div
      data-testid="pro-helper-moderation"
      className="relative rounded-2xl bg-[#0E1729] border border-rose-500/45 p-3.5 pl-5 space-y-2.5"
    >
      <AdminCornerHelp k="pro_moderation_trust" className="top-1.5 left-1.5" />
      <p className="text-xs font-black text-rose-300 inline-flex items-center gap-1.5">
        <ShieldAlert className="w-4 h-4" /> Vahid Etibar Balı (Trust Score 0–100) — Prioritet Növbəsi
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
        {scoredUsers.length === 0 ? (
          <p className="text-[11px] text-slate-400">Hələ qiymətləndiriləcək istifadəçi yoxdur.</p>
        ) : (
          scoredUsers.map((item) => (
            <div
              key={item.user.uid}
              className="p-2.5 rounded-xl bg-[#111B2E] border border-slate-700/80 flex items-center justify-between gap-2 text-[10.5px]"
            >
              <div className="min-w-0">
                <p className="font-bold text-white truncate">{item.user.displayName}</p>
                <p className="text-[9.5px] text-slate-400">
                  {item.user.userIdCode} · Sanksiya: {item.userSanctions}
                </p>
              </div>
              <span
                className={`px-2 py-0.5 rounded-full font-mono font-black text-[10px] shrink-0 ${
                  item.score >= 75
                    ? 'bg-emerald-950 text-emerald-300'
                    : item.score >= 45
                      ? 'bg-amber-950 text-amber-300'
                      : 'bg-rose-950 text-rose-300'
                }`}
              >
                {item.score}/100
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

// =========================================================================
// 5. DISPUTE & ARBITRATION PRO HELPER (Evidence Packet Generator)
// =========================================================================
export function DisputeEvidenceProHelper({
  jobs,
  orders,
  reviews,
  receipts,
  audits,
  onShowToast,
}: {
  jobs: JobListing[];
  orders: MaterialOrder[];
  reviews: WorkerReviewItem[];
  receipts: WorkLifeDocumentRecord[];
  audits: AuditLogEntry[];
  onShowToast: (msg: string) => void;
}) {
  const [selectedJobId, setSelectedJobId] = useState(jobs[0]?.id || '');
  const activeJob = jobs.find((j) => j.id === selectedJobId) ?? jobs[0] ?? null;

  const relatedOrders = activeJob ? orders.filter((o) => o.jobId === activeJob.id) : [];
  const relatedReviews = activeJob ? reviews.filter((r) => r.jobId === activeJob.id) : [];
  const relatedReceipts = activeJob
    ? receipts.filter((rc) => rc.jobNumber === activeJob.jobNumber)
    : [];

  const handleExportEvidence = () => {
    if (!activeJob) {
      onShowToast('Əvvəlcə elan seçin');
      return;
    }
    const packet = {
      generatedAtIso: new Date().toISOString(),
      job: {
        id: activeJob.id,
        jobNumber: activeJob.jobNumber,
        title: activeJob.title,
        status: activeJob.status,
        employerName: activeJob.employerName,
        handoverPinSet: Boolean(activeJob.handoverPin),
      },
      relatedOrdersCount: relatedOrders.length,
      relatedReceiptsCount: relatedReceipts.length,
      relatedReviews,
      recentAuditCount: audits.slice(0, 15).length,
    };
    downloadTextFile(
      `worklife-evidence-job-${activeJob.jobNumber}.json`,
      JSON.stringify(packet, null, 2),
      'application/json'
    );
    onShowToast(`Sübut paketi yükləndi (#${activeJob.jobNumber})`);
  };

  return (
    <div
      data-testid="pro-helper-disputes"
      className="relative rounded-2xl bg-[#0E1729] border border-purple-500/45 p-3.5 pl-5 space-y-2.5"
    >
      <AdminCornerHelp k="pro_dispute_evidence" className="top-1.5 left-1.5" />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-black text-purple-300 inline-flex items-center gap-1.5">
          <Scale className="w-4 h-4" /> Avtomatik Sübut Paketi (Evidence Packet)
        </p>
        <button
          type="button"
          data-testid="dispute-evidence-export-btn"
          onClick={handleExportEvidence}
          className="!min-w-0 h-7 px-2.5 rounded-lg bg-purple-600/30 border border-purple-400/60 text-purple-200 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
        >
          <FileJson className="w-3 h-3" /> Sübut Paketini Yüklə
        </button>
      </div>
      {jobs.length === 0 ? (
        <p className="text-[11px] text-slate-400">Hələ sübut paketi hazırlanacaq elan yoxdur.</p>
      ) : (
        <div className="space-y-2 text-[10.5px]">
          <select
            value={activeJob?.id || ''}
            onChange={(e) => setSelectedJobId(e.target.value)}
            className="w-full h-8 px-2.5 rounded-lg bg-[#08121B] border border-slate-700 text-xs text-white"
          >
            {jobs.slice(0, 25).map((j) => (
              <option key={j.id} value={j.id}>
                #{j.jobNumber} · {j.title} ({j.status})
              </option>
            ))}
          </select>
          {activeJob && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <div className="p-2 rounded-lg bg-[#111B2E]">
                <p className="text-slate-400">Material Sifariş</p>
                <p className="font-mono font-black text-sky-300">{relatedOrders.length}</p>
              </div>
              <div className="p-2 rounded-lg bg-[#111B2E]">
                <p className="text-slate-400">Rəsmi Qaimə</p>
                <p className="font-mono font-black text-emerald-300">{relatedReceipts.length}</p>
              </div>
              <div className="p-2 rounded-lg bg-[#111B2E]">
                <p className="text-slate-400">Bağlı Rəylər</p>
                <p className="font-mono font-black text-amber-300">{relatedReviews.length}</p>
              </div>
              <div className="p-2 rounded-lg bg-[#111B2E]">
                <p className="text-slate-400">Təhvil PIN</p>
                <p className="font-mono font-black text-purple-300">
                  {activeJob.handoverPin ? 'Mövcuddur ✓' : 'Yoxdur'}
                </p>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// =========================================================================
// 6. HR & WORKFORCE PRO HELPER (Shift Distribution + SLA + CSV Roster)
// =========================================================================
export function HrWorkforceProHelper({
  allStaff,
  onShowToast,
}: {
  allStaff: StaffMemberAccount[];
  onShowToast: (msg: string) => void;
}) {
  const shiftCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of allStaff) {
      const key = s.shiftLabel || STAFF_ROLE_TEMPLATES[s.roleId].defaultShift;
      map.set(key, (map.get(key) ?? 0) + 1);
    }
    return Array.from(map.entries());
  }, [allStaff]);

  const topPerformer = [...allStaff].sort((a, b) => (b.handledCount || 0) - (a.handledCount || 0))[0];

  const handleExportCsv = () => {
    const lines = [
      'Ad,Vəzifə,Növbə,Status,İcra Sayı,İcazə Sayı',
      ...allStaff.map((s) => {
        const enabled = STAFF_PERMISSION_META.filter((p) => s.permissions[p.key]).length;
        return `"${s.fullName}","${STAFF_ROLE_TEMPLATES[s.roleId].shortTitle}","${s.shiftLabel}","${s.status}",${s.handledCount || 0},${enabled}/20`;
      }),
    ].join('\r\n');
    downloadTextFile(`worklife-hr-roster-${new Date().toISOString().slice(0, 10)}.csv`, `\uFEFF${lines}`, 'text/csv;charset=utf-8;');
    onShowToast('HR heyət siyahısı CSV formatında yükləndi');
  };

  return (
    <div
      data-testid="pro-helper-hr"
      className="relative rounded-2xl bg-[#0E1729] border border-teal-500/45 p-3.5 pl-5 space-y-2.5"
    >
      <AdminCornerHelp k="pro_hr_wfm" className="top-1.5 left-1.5" />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-black text-teal-300 inline-flex items-center gap-1.5">
          <Users className="w-4 h-4" /> Aktiv Növbə Planlaması &amp; SLA Lideri
        </p>
        <button
          type="button"
          data-testid="hr-roster-csv-btn"
          onClick={handleExportCsv}
          className="!min-w-0 h-7 px-2.5 rounded-lg bg-teal-600/25 border border-teal-400/60 text-teal-200 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
        >
          <Download className="w-3 h-3" /> Heyət CSV
        </button>
      </div>
      <div className="flex flex-wrap gap-2 text-[10.5px]">
        {shiftCounts.map(([shift, cnt]) => (
          <span
            key={shift}
            className="px-2.5 py-1 rounded-lg bg-[#111B2E] border border-slate-700 text-slate-200 inline-flex items-center gap-1.5"
          >
            <Clock className="w-3 h-3 text-teal-400" />
            <strong>{shift}:</strong> {cnt} əməkdaş
          </span>
        ))}
        {topPerformer && (
          <span className="px-2.5 py-1 rounded-lg bg-emerald-950/50 border border-emerald-500/40 text-emerald-200 inline-flex items-center gap-1.5">
            <CheckCircle2 className="w-3 h-3" />
            SLA Lideri: <strong>{topPerformer.fullName}</strong> ({topPerformer.handledCount || 0} icra)
          </span>
        )}
      </div>
    </div>
  );
}
