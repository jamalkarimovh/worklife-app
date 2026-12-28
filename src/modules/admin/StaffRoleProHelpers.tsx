import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bell,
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
  type MarketPromotion,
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
import {
  buildAuditChainDiagnostic,
  buildMissingReceiptDiagnostic,
  type ErrorDiagnosticReport,
} from './AdminErrorDiagnosticsModal.tsx';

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
  onInspectError,
}: {
  users: PublicUserDirectoryEntry[];
  jobs: JobListing[];
  stores: MarketStoreItem[];
  allStaff: StaffMemberAccount[];
  unresolvedErrorsCount: number;
  auditChainValid: boolean;
  onInspectError?: (report: ErrorDiagnosticReport) => void;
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

  const handleAuditInspect = () => {
    if (!onInspectError) return;
    onInspectError(
      auditChainValid
        ? {
            id: 'dir_audit_ok',
            title: 'Audit Zənciri Tam & Etibarlıdır',
            source: 'Kriptoqrafik Audit',
            severity: 'info',
            whatHappened: 'Bütün audit qeydlərinin heş (hash) ardıcıllığı qüsursuz təsdiqlənib.',
            rootCause: 'Heç bir kənar müdaxilə və ya zədələnmiş jurnal sətri aşkarlanmayıb.',
            remediationSteps: ['Əlavə tədbir tələb olunmur.'],
          }
        : buildAuditChainDiagnostic()
    );
  };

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
        <button
          type="button"
          onClick={handleAuditInspect}
          className={`!min-w-0 px-2 py-0.5 rounded-full text-[9.5px] font-black border cursor-pointer ${
            auditChainValid
              ? 'bg-emerald-950/70 border-emerald-500/50 text-emerald-300'
              : 'bg-rose-950/70 border-rose-500/60 text-rose-300'
          }`}
        >
          Audit Zənciri: {auditChainValid ? 'Tam & Etibarlı ✓' : 'Yoxlanmalıdır ⚠'}
        </button>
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
        <button
          type="button"
          onClick={() =>
            onInspectError?.({
              id: 'dir_sys_errors',
              title: `Açıq Sistem Xətaları (${unresolvedErrorsCount})`,
              source: 'Direktor İcra Xülasəsi',
              severity: unresolvedErrorsCount > 0 ? 'critical' : 'info',
              whatHappened:
                unresolvedErrorsCount > 0
                  ? `Hazırda platforma üzrə ${unresolvedErrorsCount} açıq xəta/qaimə diqqət tələb edir.`
                  : 'Hazırda açıq sistem xətası yoxdur.',
              rootCause:
                unresolvedErrorsCount > 0
                  ? 'Əlaqəli şöbələrdə (Maliyyə, Texniki/Operator) bağlanmamış xəbərdarlıqlar var.'
                  : 'Bütün şöbələr normal işləyir.',
              remediationSteps:
                unresolvedErrorsCount > 0
                  ? [
                      'Texniki & Sistem xətalarını Operator / Admin panelindən açın.',
                      'Maliyyə qaimə çatışmazlıqlarını Maliyyə panelindən bərpa edin.',
                    ]
                  : ['Əlavə müdaxilə tələb olunmur.'],
            })
          }
          className="text-left p-2.5 rounded-xl bg-[#111B2E] border border-slate-700/70 hover:border-rose-400/70 cursor-pointer"
        >
          <p className="text-[10px] text-slate-400">Açıq Sistem Xətası</p>
          <p className={`text-lg font-black font-mono ${unresolvedErrorsCount > 0 ? 'text-rose-300' : 'text-emerald-300'}`}>
            {unresolvedErrorsCount}
          </p>
        </button>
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
// 2. FINANCE & ACCOUNTING PRO HELPER (Reconciliation + Anomalies + 2026 azTaxEngine)
// =========================================================================
export function FinanceAccountingProHelper({
  wallet,
  receipts,
  orders,
  missingReceipts,
  canReissue = false,
  onReissueMissing,
  onInspectError,
  onShowToast,
}: {
  wallet: WalletState;
  receipts: WorkLifeDocumentRecord[];
  orders: MaterialOrder[];
  missingReceipts: MissingReceiptDiagnostic[];
  canReissue?: boolean;
  onReissueMissing?: (m: MissingReceiptDiagnostic) => void;
  onInspectError?: (report: ErrorDiagnosticReport) => void;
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

  const rejectedOrdersList = orders.filter((o) => o.status === 'rejected');
  const rejectedOrders = rejectedOrdersList.length;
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

  const inspectMissingReceipt = (m: MissingReceiptDiagnostic) => {
    onInspectError?.(
      buildMissingReceiptDiagnostic(m, {
        actions:
          canReissue && onReissueMissing
            ? [{ label: 'Qaiməni Bərpa Et', tone: 'amber', onClick: () => onReissueMissing(m) }]
            : undefined,
      })
    );
  };

  const inspectRejectedOrder = (o: MaterialOrder) => {
    onInspectError?.({
      id: `fin_rej_${o.id}`,
      title: `İmtina Edilən Material Sifarişi (#${o.jobNumber})`,
      source: 'Maliyyə & Market Sifarişləri',
      severity: 'warning',
      whatHappened: `${o.storeName} marketində usta ${o.workerName} tərəfindən verilmiş sifariş (${o.itemsSummary}) imtina edilib.`,
      rootCause: o.rejectionReason || 'Market stok çatışmazlığı, qiymət uyğunsuzluğu və ya çatdırılma imtinası.',
      remediationSteps: [
        'Sifarişin maliyyə/qaimə təsirini yoxlayın.',
        'Ehtiyac varsa Arbitraj panelinə yönləndirib mübahisə kimi rəsmiləşdirin.',
        'Ustaya alternativ market seçimi üçün dəstək verin.',
      ],
    });
  };

  return (
    <div data-testid="pro-helper-finance" className="grid grid-cols-1 xl:grid-cols-2 gap-3">
      {/* Reconciliation & Anomaly Recovery Card */}
      <div className="relative rounded-2xl bg-[#0E1729] border border-emerald-500/45 p-3.5 pl-5 space-y-2.5">
        <AdminCornerHelp k="pro_finance_recon" className="top-1.5 left-1.5" />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-black text-emerald-300">Gündəlik Çoxtərəfli Üzləşdirmə</p>
          <div className="relative">
            <AdminCornerHelp k="pro_finance_csv" className="top-0.5 left-0.5" />
            <button
              type="button"
              data-testid="finance-recon-csv-btn"
              onClick={handleExportReconCsv}
              className="!min-w-0 h-7 pl-4 pr-2.5 rounded-lg bg-emerald-600/25 border border-emerald-400/60 text-emerald-200 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <Download className="w-3 h-3" /> CSV İxrac
            </button>
          </div>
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
          <button
            type="button"
            onClick={() => {
              if (missingReceipts[0]) inspectMissingReceipt(missingReceipts[0]);
            }}
            className="text-left p-2 rounded-xl bg-[#111B2E] border border-transparent hover:border-rose-400/60 cursor-pointer"
          >
            <p className="text-slate-400">Çatışmayan</p>
            <p className="text-base font-black font-mono text-rose-300">{missingReceipts.length}</p>
          </button>
          <button
            type="button"
            onClick={() => {
              if (rejectedOrdersList[0]) inspectRejectedOrder(rejectedOrdersList[0]);
            }}
            className="text-left p-2 rounded-xl bg-[#111B2E] border border-transparent hover:border-amber-400/60 cursor-pointer"
          >
            <p className="text-slate-400">İmtina Sifariş</p>
            <p className="text-base font-black font-mono text-amber-300">{rejectedOrders}</p>
          </button>
        </div>

        {/* Inline Anomaly & Missing Receipt Recovery Queue */}
        <div
          data-testid="finance-anomaly-list"
          className="relative rounded-xl bg-[#0A1322] border border-slate-700/80 p-2.5 pl-4 space-y-1.5"
        >
          <AdminCornerHelp k="pro_finance_anomalies" className="top-1 left-1" />
          <p className="text-[10px] font-black text-rose-300 inline-flex items-center gap-1">
            <AlertTriangle className="w-3 h-3" />
            Anomaliya &amp; Qaimə Risk Siyahısı ({missingReceipts.length + rejectedOrders})
          </p>
          {missingReceipts.length === 0 && rejectedOrders === 0 ? (
            <p className="text-[10px] text-emerald-300 font-bold">Hazırda anomaliya yoxdur ✓</p>
          ) : (
            <div className="space-y-1 max-h-28 overflow-y-auto wl-desktop-scroll">
              {missingReceipts.map((m) => (
                <div
                  key={m.id}
                  className="px-2 py-1 rounded-lg bg-[#2A121B] border border-rose-500/45 flex flex-wrap items-center justify-between gap-1.5 text-[10px]"
                >
                  <button
                    type="button"
                    onClick={() => inspectMissingReceipt(m)}
                    className="text-left text-rose-200 font-bold truncate max-w-[58%] hover:underline cursor-pointer"
                  >
                    ⚠ {m.title}
                  </button>
                  <div className="flex items-center gap-1 shrink-0">
                    {canReissue && onReissueMissing && (
                      <button
                        type="button"
                        data-testid={`finance-anomaly-reissue-${m.id}`}
                        onClick={() => onReissueMissing(m)}
                        className="!min-w-0 px-2 py-0.5 rounded bg-amber-500 text-slate-950 text-[9.5px] font-black cursor-pointer"
                      >
                        Bərpa Et
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => inspectMissingReceipt(m)}
                      className="!min-w-0 px-1.5 py-0.5 rounded bg-slate-800 text-slate-200 text-[9.5px] font-bold cursor-pointer"
                    >
                      Səbəb?
                    </button>
                  </div>
                </div>
              ))}
              {rejectedOrdersList.slice(0, 4).map((o) => (
                <div
                  key={o.id}
                  className="px-2 py-1 rounded-lg bg-[#29200C] border border-amber-500/45 flex items-center justify-between gap-1.5 text-[10px]"
                >
                  <span className="text-amber-200 font-bold truncate">
                    İmtina · {o.storeName} (#{o.jobNumber})
                  </span>
                  <button
                    type="button"
                    onClick={() => inspectRejectedOrder(o)}
                    className="!min-w-0 px-1.5 py-0.5 rounded bg-slate-800 text-amber-200 text-[9.5px] font-bold cursor-pointer shrink-0"
                  >
                    Diaqnostika
                  </button>
                </div>
              ))}
            </div>
          )}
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
// 3. PARTNER & KYC PRO HELPER (Risk Tiers + VÖEN Validator + Per-Market Performance)
// =========================================================================
export function PartnerKycProHelper({
  users,
  companies,
  stores,
  kycMap,
  sanctions,
  orders = [],
  marketPromos = [],
}: {
  users: PublicUserDirectoryEntry[];
  companies: CompanyEntityRecord[];
  stores: MarketStoreItem[];
  kycMap: Record<string, KycVerificationRecord>;
  sanctions: UserSanctionRecord[];
  orders?: MaterialOrder[];
  marketPromos?: MarketPromotion[];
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

  const marketPerfRows = stores.slice(0, 6).map((s) => {
    const storeOrders = orders.filter(
      (o) => o.storeId === s.id || o.storeName.toLowerCase() === s.name.toLowerCase()
    );
    const delivered = storeOrders.filter((o) => o.status === 'delivered').length;
    const rate = storeOrders.length > 0 ? `${Math.round((delivered / storeOrders.length) * 100)}%` : '—';
    const activeAds = marketPromos.filter(
      (p) => p.active && (p.storeId === s.id || p.storeName.toLowerCase() === s.name.toLowerCase())
    ).length;
    return { id: s.id, name: s.name, activeAds, totalOrders: storeOrders.length, rate };
  });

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

      {/* Per-Market Performance Table */}
      <div
        data-testid="kyc-market-performance-list"
        className="relative rounded-xl bg-[#0A1322] border border-slate-700/80 p-2.5 pl-4 space-y-1.5"
      >
        <AdminCornerHelp k="pro_kyc_markets" className="top-1 left-1" />
        <p className="text-[10px] font-black text-amber-300 inline-flex items-center gap-1">
          <Store className="w-3 h-3" /> Tərəfdaş Market Performansı ({stores.length})
        </p>
        {marketPerfRows.length === 0 ? (
          <p className="text-[10px] text-slate-400">Hələ qeydiyyatlı market yoxdur.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5">
            {marketPerfRows.map((m) => (
              <div
                key={m.id}
                className="px-2.5 py-1.5 rounded-lg bg-[#111B2E] border border-slate-800 text-[10px] flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="font-bold text-white truncate">{m.name}</p>
                  <p className="text-[9px] text-slate-400">
                    Reklam: {m.activeAds} · Sifariş: {m.totalOrders}
                  </p>
                </div>
                <span className="px-1.5 py-0.5 rounded bg-emerald-950/70 text-emerald-300 font-mono font-black text-[9.5px] shrink-0">
                  {m.rate}
                </span>
              </div>
            ))}
          </div>
        )}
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
// 5. DISPUTE & ARBITRATION PRO HELPER (Evidence Packet + 1-Click Risk Queue)
// =========================================================================
export function DisputeEvidenceProHelper({
  jobs,
  orders,
  reviews,
  receipts,
  audits,
  onRouteToArbitration,
  onShowToast,
}: {
  jobs: JobListing[];
  orders: MaterialOrder[];
  reviews: WorkerReviewItem[];
  receipts: WorkLifeDocumentRecord[];
  audits: AuditLogEntry[];
  onRouteToArbitration?: (targetId: string, summary: string) => void;
  onShowToast: (msg: string) => void;
}) {
  const [selectedJobId, setSelectedJobId] = useState(jobs[0]?.id || '');
  const activeJob = jobs.find((j) => j.id === selectedJobId) ?? jobs[0] ?? null;

  const relatedOrders = activeJob ? orders.filter((o) => o.jobId === activeJob.id) : [];
  const relatedReviews = activeJob ? reviews.filter((r) => r.jobId === activeJob.id) : [];
  const relatedReceipts = activeJob
    ? receipts.filter((rc) => rc.jobNumber === activeJob.jobNumber)
    : [];

  const riskItems: Array<{ id: string; badge: string; label: string; summary: string; targetId: string }> = [
    ...jobs
      .filter((j) => j.status === 'cancelled')
      .slice(0, 3)
      .map((j) => ({
        id: `job_${j.id}`,
        badge: 'Ləğv İş',
        label: `#${j.jobNumber} · ${j.title}`,
        summary: `Ləğv edilmiş iş #${j.jobNumber} (${j.title}) üzrə arbitraj baxışı.`,
        targetId: `job_${j.jobNumber}`,
      })),
    ...orders
      .filter((o) => o.status === 'rejected')
      .slice(0, 3)
      .map((o) => ({
        id: `ord_${o.id}`,
        badge: 'İmtina Sifariş',
        label: `${o.storeName} · #${o.jobNumber}`,
        summary: `İmtina edilmiş sifariş (${o.storeName} · #${o.jobNumber}): ${o.rejectionReason || 'Səbəb qeyd edilməyib'}.`,
        targetId: `order_${o.id.slice(0, 8)}`,
      })),
    ...reviews
      .filter((r) => r.stars <= 2)
      .slice(0, 3)
      .map((r) => ({
        id: `rev_${r.id}`,
        badge: `${r.stars}★ Rəy`,
        label: `${r.employerName} → ${r.workerName}`,
        summary: `Aşağı rəy şikayəti (${r.stars}★): ${r.comment || 'Şərh yoxdur'}.`,
        targetId: `rev_${r.id.slice(0, 8)}`,
      })),
  ];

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
        <div className="relative">
          <AdminCornerHelp k="pro_dispute_export" className="top-0.5 left-0.5" />
          <button
            type="button"
            data-testid="dispute-evidence-export-btn"
            onClick={handleExportEvidence}
            className="!min-w-0 h-7 pl-4 pr-2.5 rounded-lg bg-purple-600/30 border border-purple-400/60 text-purple-200 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <FileJson className="w-3 h-3" /> Sübut Paketini Yüklə
          </button>
        </div>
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

      {/* 1-Click Risk Queue -> Route directly to Arbitration Decision Form */}
      <div
        data-testid="dispute-risk-queue"
        className="relative rounded-xl bg-[#0A1322] border border-slate-700/80 p-2.5 pl-4 space-y-1.5"
      >
        <AdminCornerHelp k="pro_dispute_queue" className="top-1 left-1" />
        <p className="text-[10px] font-black text-orange-300">
          Ləğv &amp; Şikayət Risk Növbəsi ({riskItems.length})
        </p>
        {riskItems.length === 0 ? (
          <p className="text-[10px] text-emerald-300 font-bold">Hazırda riskli ləğv/şikayət yoxdur ✓</p>
        ) : (
          <div className="space-y-1 max-h-32 overflow-y-auto wl-desktop-scroll">
            {riskItems.map((item) => (
              <div
                key={item.id}
                className="px-2 py-1.5 rounded-lg bg-[#111B2E] border border-orange-500/35 flex flex-wrap items-center justify-between gap-2 text-[10px]"
              >
                <div className="min-w-0 flex items-center gap-1.5">
                  <span className="px-1.5 py-0.5 rounded bg-orange-950 text-orange-300 font-bold text-[9px] shrink-0">
                    {item.badge}
                  </span>
                  <span className="text-slate-100 font-bold truncate">{item.label}</span>
                </div>
                {onRouteToArbitration && (
                  <button
                    type="button"
                    data-testid={`dispute-route-btn-${item.id}`}
                    onClick={() => onRouteToArbitration(item.targetId, item.summary)}
                    className="!min-w-0 px-2 py-0.5 rounded bg-purple-600/35 border border-purple-400/60 text-purple-200 text-[9.5px] font-black cursor-pointer shrink-0"
                  >
                    Arbitraja Ötür →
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
// 6. HR & WORKFORCE PRO HELPER (Shift Distribution + SLA + CSV + 1-Click Reminder)
// =========================================================================
export function HrWorkforceProHelper({
  allStaff,
  onSendReminder,
  onShowToast,
}: {
  allStaff: StaffMemberAccount[];
  onSendReminder?: (targetStaffId: string | 'all') => void;
  onShowToast: (msg: string) => void;
}) {
  const [reminderTarget, setReminderTarget] = useState<string>('all');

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
        <div className="flex flex-wrap items-center gap-1.5">
          <select
            value={reminderTarget}
            onChange={(e) => setReminderTarget(e.target.value)}
            aria-label="Xatırlatma hədəfi"
            className="h-7 px-2 rounded-lg bg-[#08121B] border border-slate-700 text-[10px] text-white"
          >
            <option value="all">Bütün heyət</option>
            {allStaff.map((s) => (
              <option key={s.id} value={s.id}>
                {s.fullName}
              </option>
            ))}
          </select>
          <div className="relative">
            <AdminCornerHelp k="pro_hr_reminder" className="top-0.5 left-0.5" />
            <button
              type="button"
              data-testid="hr-reminder-send-btn"
              onClick={() => {
                if (onSendReminder) {
                  onSendReminder(reminderTarget);
                } else {
                  onShowToast('Rəsmi HR xatırlatma bildirişi göndərildi');
                }
              }}
              className="!min-w-0 h-7 pl-4 pr-2.5 rounded-lg bg-amber-600/25 border border-amber-400/60 text-amber-200 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <Bell className="w-3 h-3" /> HR Xatırlatma Göndər
            </button>
          </div>
          <div className="relative">
            <AdminCornerHelp k="pro_hr_csv" className="top-0.5 left-0.5" />
            <button
              type="button"
              data-testid="hr-roster-csv-btn"
              onClick={handleExportCsv}
              className="!min-w-0 h-7 pl-4 pr-2.5 rounded-lg bg-teal-600/25 border border-teal-400/60 text-teal-200 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <Download className="w-3 h-3" /> Heyət CSV
            </button>
          </div>
        </div>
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
