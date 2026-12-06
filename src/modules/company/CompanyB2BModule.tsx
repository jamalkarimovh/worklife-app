import { useEffect, useState } from 'react';
import {
  BriefcaseBusiness,
  Building2,
  CheckCircle2,
  Cpu,
  FileCheck2,
  FileText,
  Layers,
  ShieldCheck,
} from 'lucide-react';
import { readAiAnomalies } from '../../core/aiControlBus.ts';
import { verifyAuditChain } from '../../core/auditLedger.ts';
import {
  AZ_COMPANY_CATEGORIES,
  AZ_ESIGN_METHODS,
  type AzESignProvider,
  type ProfessionId,
} from '../../core/azMarketCatalog.ts';
import { validateVoen, type BusinessTaxRegime } from '../../core/azTaxEngine.ts';
import { ALL_BIGEYE_ROLES, type CompanyTenant } from '../../core/bigeyeContracts.ts';
import { useI18n } from '../../core/locales/i18n.tsx';
import { getActivePolicy } from '../../core/policyEngine.ts';
import {
  approveProjectSmeta,
  buildBigEyeExecutiveSnapshot,
  createCompanyVacancy,
  createElectronicInvoice,
  createEmasContract,
  createProjectSmeta,
  loadCompanies,
  loadEmasContracts,
  loadInvoices,
  loadProjectSmetas,
  loadVacancies,
  markInvoicePaid,
  registerCompanyTenant,
  signElectronicInvoice,
  signEmasContract,
  subscribeWorkLifeState,
  toggleVacancyStatus,
} from '../../services/worklifeStore.ts';
import { useAuth } from '../auth/AuthModule.tsx';
import { PROFESSIONS_LIST } from '../professions/ProfessionsModule.tsx';

interface CompanyB2BModuleProps {
  onShowToast: (msg: string) => void;
}

type CompanyTab = 'profile' | 'vacancies' | 'docs' | 'bigeye';

export function CompanyB2BModule({ onShowToast }: CompanyB2BModuleProps) {
  const { t, locale } = useI18n();
  const { account } = useAuth();
  const actorUid = account?.uid ?? 'company_owner';

  const [tab, setTab] = useState<CompanyTab>('profile');
  const [stateVer, setStateVer] = useState(0);

  // Company Registration State
  const [companyName, setCompanyName] = useState('');
  const [voen, setVoen] = useState('');
  const [categoryId, setCategoryId] = useState(AZ_COMPANY_CATEGORIES[0].id);
  const [address, setAddress] = useState('Bakı, Nərimanov r., H. Əliyev pr. 115');
  const [preferredESign, setPreferredESign] = useState<AzESignProvider>('sima');
  const [taxRegime, setTaxRegime] = useState<BusinessTaxRegime>('vat_18');

  // Vacancy State
  const [vacTitle, setVacTitle] = useState('');
  const [vacProfession, setVacProfession] = useState<ProfessionId>('construction');
  const [vacSalary, setVacSalary] = useState('1400');
  const [vacHeadcount, setVacHeadcount] = useState('2');

  // e-Qaimə / ƏMAS / Smeta State
  const [invCounterparty, setInvCounterparty] = useState('');
  const [invVoen, setInvVoen] = useState('1400998811');
  const [invDesc, setInvDesc] = useState('Təmir və texniki servis xidməti');
  const [invAmount, setInvAmount] = useState('1000');

  const [emasName, setEmasName] = useState('');
  const [emasPosition, setEmasPosition] = useState('Elektrik mühəndisi');
  const [emasSalary, setEmasSalary] = useState('1200');

  const [smetaTitle, setSmetaTitle] = useState('');
  const [smetaLabor, setSmetaLabor] = useState('600');
  const [smetaMaterials, setSmetaMaterials] = useState('450');
  const [smetaDelivery, setSmetaDelivery] = useState('40');

  useEffect(() => {
    return subscribeWorkLifeState(() => setStateVer((v) => v + 1));
  }, []);

  void stateVer;
  const companies = loadCompanies();
  const activeCompany: CompanyTenant | undefined = companies[0];
  const vacancies = loadVacancies(activeCompany?.id);
  const invoices = loadInvoices(activeCompany?.id);
  const contracts = loadEmasContracts(activeCompany?.id);
  const smetas = loadProjectSmetas(activeCompany?.id);
  const policy = getActivePolicy();
  const auditStatus = verifyAuditChain();
  const anomalies = readAiAnomalies();
  const snapshot = buildBigEyeExecutiveSnapshot();

  const handleRegisterCompany = () => {
    const res = registerCompanyTenant({
      ownerUid: actorUid,
      name: companyName,
      voen,
      categoryId,
      address,
      preferredESign,
      taxRegime,
    });
    if (!res.ok || !res.company) {
      onShowToast(res.error || 'Şirkət qeydiyyatı uğursuz oldu');
      return;
    }
    setCompanyName('');
    setVoen('');
    onShowToast(`${res.company.name} (VÖEN: ${res.company.voen}) aktivləşdirildi!`);
  };

  const tenantId = activeCompany?.id ?? 'default_b2b_tenant';

  const handleCreateVacancy = () => {
    if (!vacTitle.trim()) {
      onShowToast('Vakansiya başlığı daxil edin.');
      return;
    }
    createCompanyVacancy({
      tenantId,
      companyName: activeCompany?.name ?? (account?.displayName || 'WorkLife B2B'),
      title: vacTitle,
      professionId: vacProfession,
      contractType: 'emas_full_time',
      salaryOrBudgetAzn: Number(vacSalary) || 800,
      headcount: Number(vacHeadcount) || 1,
      actorUid,
    });
    setVacTitle('');
    onShowToast('Korporativ vakansiya dərc edildi!');
  };

  const handleCreateInvoice = () => {
    if (!invCounterparty.trim()) {
      onShowToast('Qarşı tərəf şirkət/müştəri adını yazın.');
      return;
    }
    const res = createElectronicInvoice({
      tenantId,
      counterpartyName: invCounterparty,
      counterpartyVoen: invVoen,
      description: invDesc,
      netAmountAzn: Number(invAmount) || 100,
      taxRegime: activeCompany?.taxRegime ?? taxRegime,
      paymentMethod: 'pashabank',
      actorUid,
    });
    if (!res.ok || !res.invoice) {
      onShowToast(res.error || 'e-Qaimə yaradılmadı');
      return;
    }
    setInvCounterparty('');
    onShowToast(`${res.invoice.invoiceNumber} e-Qaimə tərtib olundu!`);
  };

  const handleCreateEmas = () => {
    if (!emasName.trim()) {
      onShowToast('Əməkdaşın Ad/Soyadını daxil edin.');
      return;
    }
    const created = createEmasContract({
      tenantId,
      employeeName: emasName,
      employeeUid: `emp_${emasName.toLowerCase().replace(/\W+/g, '_').slice(0, 16) || 'staff'}`,
      positionTitle: emasPosition,
      grossMonthlySalaryAzn: Number(emasSalary) || 600,
      sector: 'non_oil_private',
      signMethod: activeCompany?.preferredESign ?? preferredESign,
      actorUid,
    });
    setEmasName('');
    onShowToast(`${created.contractNumber} ƏMAS müqaviləsi (48 saatlıq təsdiq) göndərildi.`);
  };

  const handleCreateSmeta = () => {
    if (!smetaTitle.trim()) {
      onShowToast('Smeta adını daxil edin.');
      return;
    }
    const smeta = createProjectSmeta({
      tenantId,
      title: smetaTitle,
      laborCostAzn: Number(smetaLabor) || 0,
      materialsCostAzn: Number(smetaMaterials) || 0,
      deliveryCostAzn: Number(smetaDelivery) || 0,
      includeVat18: (activeCompany?.taxRegime ?? taxRegime) === 'vat_18',
      actorUid,
    });
    setSmetaTitle('');
    onShowToast(`Smeta yaradıldı: ${smeta.totalEstimateAzn} ₼`);
  };

  return (
    <div className="p-4 space-y-3">
      <div className="space-y-1">
        <div className="flex items-center justify-between gap-2">
          <h1 className="font-display text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
            <Building2 className="w-4 h-4 text-teal-600" />
            <span>{t('company.heading')}</span>
          </h1>
          <span className="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 text-[10px] font-extrabold">
            {companies.length} B2B
          </span>
        </div>
        <p className="text-[11px] text-slate-500 dark:text-slate-400">{t('company.subheading')}</p>
      </div>

      {/* Sub-navigation tabs */}
      <div className="grid grid-cols-4 gap-1" role="tablist" aria-label="Company B2B tabs">
        {(
          [
            { id: 'profile', label: t('company.tabProfile') },
            { id: 'vacancies', label: t('company.tabVacancies') },
            { id: 'docs', label: t('company.tabDocs') },
            { id: 'bigeye', label: t('company.tabBigEye') },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            onClick={() => setTab(item.id)}
            className={`min-h-9 px-1 rounded-xl text-[10.5px] font-extrabold border cursor-pointer truncate ${
              tab === item.id
                ? 'bg-teal-600 text-white border-teal-600'
                : 'bg-white dark:bg-[#1E293B] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'profile' && (
        <div className="space-y-3">
          {activeCompany && (
            <div className="p-3.5 rounded-2xl bg-teal-50/70 dark:bg-teal-950/30 border border-teal-300 dark:border-teal-800 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-sm font-extrabold text-slate-900 dark:text-white">
                  {activeCompany.name}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-teal-600 text-white text-[10px] font-bold">
                  VÖEN: {activeCompany.voen}
                </span>
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-300">
                {activeCompany.address} · İmza: {activeCompany.preferredESign.toUpperCase()} · Rejim:{' '}
                {activeCompany.taxRegime}
              </p>
            </div>
          )}

          <div className="p-3.5 rounded-2xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-800 space-y-2.5">
            <p className="text-xs font-extrabold text-slate-900 dark:text-white">
              Yeni Şirkət / Sahibkar Qeydiyyatı
            </p>
            <input
              type="text"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="Şirkət adı (məs: AzərBuild MMC)"
              className="w-full min-h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs outline-none focus:border-teal-500"
            />
            <div className="space-y-1">
              <input
                type="text"
                inputMode="numeric"
                maxLength={10}
                value={voen}
                onChange={(e) => setVoen(e.target.value.replace(/\D/g, '').slice(0, 10))}
                placeholder="10 rəqəmli VÖEN (məs: 1400998811)"
                className="w-full min-h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-mono text-xs outline-none focus:border-teal-500"
              />
              {voen.length > 0 && (
                <p
                  className={`text-[10.5px] font-bold ${
                    validateVoen(voen) ? 'text-emerald-600' : 'text-amber-600'
                  }`}
                >
                  {validateVoen(voen)
                    ? '✓ Düzgün Azərbaycan VÖEN formatı'
                    : '10 rəqəm olmalıdır, sonu 1 (hüquqi) və ya 2 (fərdi)'}
                </p>
              )}
            </div>

            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              aria-label="Şirkət kateqoriyası"
              className="w-full min-h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs outline-none"
            >
              {AZ_COMPANY_CATEGORIES.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.label[locale] ?? cat.label.az}
                </option>
              ))}
            </select>

            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Hüquqi ünvan"
              className="w-full min-h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs outline-none"
            />

            <div className="grid grid-cols-2 gap-1.5">
              {AZ_ESIGN_METHODS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setPreferredESign(m.id)}
                  className={`min-h-9 px-2 rounded-xl border text-[11px] font-bold cursor-pointer ${
                    preferredESign === m.id
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {m.title}
                </button>
              ))}
            </div>

            <select
              value={taxRegime}
              onChange={(e) => setTaxRegime(e.target.value as BusinessTaxRegime)}
              aria-label="Vergi rejimi"
              className="w-full min-h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs outline-none"
            >
              <option value="vat_18">ƏDV Ödəyicisi (18%)</option>
              <option value="simplified_2">Sadələşdirilmiş Vergi (2%)</option>
              <option value="horeca_cashless_6">İctimai İaşə POS Nağdsız (6%)</option>
              <option value="horeca_8">İctimai İaşə Standart (8%)</option>
            </select>

            <button
              type="button"
              data-testid="register-company-btn"
              onClick={handleRegisterCompany}
              className="w-full min-h-10 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-extrabold cursor-pointer"
            >
              Şirkəti Yadda Saxla (VÖEN)
            </button>
          </div>
        </div>
      )}

      {tab === 'vacancies' && (
        <div className="space-y-3">
          <div className="p-3.5 rounded-2xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-800 space-y-2">
            <p className="text-xs font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
              <BriefcaseBusiness className="w-4 h-4 text-indigo-600" />
              <span>Yeni Vakansiya / Layihə</span>
            </p>
            <input
              type="text"
              value={vacTitle}
              onChange={(e) => setVacTitle(e.target.value)}
              placeholder="Vakansiya adı (məs: Baş Santexnik / Briqadir)"
              className="w-full min-h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs outline-none"
            />
            <div className="grid grid-cols-3 gap-1.5">
              <select
                value={vacProfession}
                onChange={(e) => setVacProfession(e.target.value as ProfessionId)}
                aria-label="Peşə"
                className="col-span-3 min-h-9 px-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
              >
                {PROFESSIONS_LIST.map((p) => (
                  <option key={p.id} value={p.id}>
                    {t(p.titleKey)}
                  </option>
                ))}
              </select>
              <input
                type="number"
                value={vacSalary}
                onChange={(e) => setVacSalary(e.target.value)}
                placeholder="Əməkhaqqı ₼"
                className="col-span-2 min-h-9 px-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
              />
              <input
                type="number"
                value={vacHeadcount}
                onChange={(e) => setVacHeadcount(e.target.value)}
                placeholder="Say"
                className="min-h-9 px-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
              />
            </div>
            <button
              type="button"
              onClick={handleCreateVacancy}
              className="w-full min-h-10 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold cursor-pointer"
            >
              Vakansiyanı Dərc Et
            </button>
          </div>

          {vacancies.map((v) => (
            <div
              key={v.id}
              className="p-3 rounded-2xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 text-xs"
            >
              <div className="min-w-0">
                <p className="font-extrabold text-slate-900 dark:text-white truncate">{v.title}</p>
                <p className="text-[11px] text-slate-500">
                  {t(`prof.${v.professionId}`)} · {v.headcount} nəfər · {v.salaryOrBudgetAzn} ₼
                </p>
              </div>
              <button
                type="button"
                onClick={() => toggleVacancyStatus(v.id)}
                className={`px-2.5 py-1 rounded-lg text-[10px] font-extrabold cursor-pointer ${
                  v.status === 'open'
                    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                    : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {v.status === 'open' ? 'Açıq' : 'Bağlı'}
              </button>
            </div>
          ))}
        </div>
      )}

      {tab === 'docs' && (
        <div className="space-y-3">
          {/* e-Qaimə Box */}
          <div className="p-3.5 rounded-2xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-800 space-y-2">
            <p className="text-xs font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
              <FileText className="w-4 h-4 text-teal-600" />
              <span>e-Qaimə (Elektron Qaimə-Faktura)</span>
            </p>
            <input
              type="text"
              value={invCounterparty}
              onChange={(e) => setInvCounterparty(e.target.value)}
              placeholder="Alıcı / Qarşı tərəf adı"
              className="w-full min-h-9 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
            />
            <div className="grid grid-cols-2 gap-1.5">
              <input
                type="text"
                maxLength={10}
                value={invVoen}
                onChange={(e) => setInvVoen(e.target.value.replace(/\D/g, '').slice(0, 10))}
                placeholder="Alıcı VÖEN"
                className="min-h-9 px-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-mono text-xs"
              />
              <input
                type="number"
                value={invAmount}
                onChange={(e) => setInvAmount(e.target.value)}
                placeholder="Məbləğ ₼"
                className="min-h-9 px-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
              />
            </div>
            <input
              type="text"
              value={invDesc}
              onChange={(e) => setInvDesc(e.target.value)}
              placeholder="Xidmət / mal təsviri"
              className="w-full min-h-9 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
            />
            <button
              type="button"
              onClick={handleCreateInvoice}
              className="w-full min-h-9 rounded-xl bg-teal-600 text-white text-xs font-extrabold cursor-pointer"
            >
              e-Qaimə Yarat
            </button>
            {invoices.map((inv) => (
              <div
                key={inv.id}
                className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-[11px] flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="font-bold text-slate-900 dark:text-white truncate">
                    {inv.invoiceNumber} · {inv.counterpartyName}
                  </p>
                  <p className="text-slate-500">
                    Cəmi: {inv.totalAmountAzn} ₼ (Vergi: {inv.taxAmountAzn} ₼) · {inv.status}
                  </p>
                </div>
                {inv.status === 'draft' && (
                  <button
                    type="button"
                    onClick={() =>
                      signElectronicInvoice({
                        invoiceId: inv.id,
                        signMethod: preferredESign,
                        actorUid,
                      })
                    }
                    className="px-2 py-1 rounded-lg bg-indigo-600 text-white text-[10px] font-bold shrink-0 cursor-pointer"
                  >
                    SİMA İmzala
                  </button>
                )}
                {inv.status === 'signed' && (
                  <button
                    type="button"
                    onClick={() => markInvoicePaid(inv.id, actorUid)}
                    className="px-2 py-1 rounded-lg bg-emerald-600 text-white text-[10px] font-bold shrink-0 cursor-pointer"
                  >
                    Ödənildi
                  </button>
                )}
              </div>
            ))}
          </div>

          {/* ƏMAS Contracts Box */}
          <div className="p-3.5 rounded-2xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-800 space-y-2">
            <p className="text-xs font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
              <FileCheck2 className="w-4 h-4 text-indigo-600" />
              <span>ƏMAS Elektron Əmək Müqaviləsi (48 saat)</span>
            </p>
            <input
              type="text"
              value={emasName}
              onChange={(e) => setEmasName(e.target.value)}
              placeholder="Əməkdaşın Ad / Soyadı"
              className="w-full min-h-9 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
            />
            <div className="grid grid-cols-2 gap-1.5">
              <input
                type="text"
                value={emasPosition}
                onChange={(e) => setEmasPosition(e.target.value)}
                placeholder="Vəzifə"
                className="min-h-9 px-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
              />
              <input
                type="number"
                value={emasSalary}
                onChange={(e) => setEmasSalary(e.target.value)}
                placeholder="Gross ₼"
                className="min-h-9 px-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
              />
            </div>
            <button
              type="button"
              onClick={handleCreateEmas}
              className="w-full min-h-9 rounded-xl bg-indigo-600 text-white text-xs font-extrabold cursor-pointer"
            >
              ƏMAS Layihəsi Göndər
            </button>
            {contracts.map((c) => (
              <div
                key={c.id}
                className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-[11px] flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="font-bold text-slate-900 dark:text-white truncate">
                    {c.contractNumber} · {c.employeeName}
                  </p>
                  <p className="text-slate-500">
                    {c.positionTitle} · {c.grossMonthlySalaryAzn} ₼ · {c.status}
                  </p>
                </div>
                {c.status === 'pending_48h_confirmation' && (
                  <button
                    type="button"
                    onClick={() => signEmasContract(c.id, preferredESign, actorUid)}
                    className="px-2 py-1 rounded-lg bg-emerald-600 text-white text-[10px] font-bold shrink-0 cursor-pointer"
                  >
                    Təsdiqlə
                  </button>
                )}
              </div>
            ))}
          </div>

          {/* Smeta Box */}
          <div className="p-3.5 rounded-2xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-800 space-y-2">
            <p className="text-xs font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-amber-600" />
              <span>Layihə Smetası (İş + Material + Vergi)</span>
            </p>
            <input
              type="text"
              value={smetaTitle}
              onChange={(e) => setSmetaTitle(e.target.value)}
              placeholder="Smeta adı (məs: Ofis elektrik təmiri smetası)"
              className="w-full min-h-9 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
            />
            <div className="grid grid-cols-3 gap-1.5">
              <input
                type="number"
                value={smetaLabor}
                onChange={(e) => setSmetaLabor(e.target.value)}
                placeholder="İşçilik ₼"
                className="min-h-9 px-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
              />
              <input
                type="number"
                value={smetaMaterials}
                onChange={(e) => setSmetaMaterials(e.target.value)}
                placeholder="Material ₼"
                className="min-h-9 px-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
              />
              <input
                type="number"
                value={smetaDelivery}
                onChange={(e) => setSmetaDelivery(e.target.value)}
                placeholder="Karqo ₼"
                className="min-h-9 px-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
              />
            </div>
            <button
              type="button"
              onClick={handleCreateSmeta}
              className="w-full min-h-9 rounded-xl bg-amber-500 text-slate-950 text-xs font-extrabold cursor-pointer"
            >
              Smeta Hesabla və Saxla
            </button>
            {smetas.map((s) => (
              <div
                key={s.id}
                className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-[11px] flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="font-bold text-slate-900 dark:text-white truncate">{s.title}</p>
                  <p className="text-slate-500">
                    Cəmi: {s.totalEstimateAzn} ₼ (Vergi: {s.taxEstimateAzn} ₼) · {s.status}
                  </p>
                </div>
                {s.status === 'draft' && (
                  <button
                    type="button"
                    onClick={() => approveProjectSmeta(s.id, actorUid)}
                    className="px-2 py-1 rounded-lg bg-teal-600 text-white text-[10px] font-bold shrink-0 cursor-pointer"
                  >
                    Təsdiqlə
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'bigeye' && (
        <div className="space-y-3">
          <div className="p-3.5 rounded-2xl bg-slate-900 text-white border border-slate-700 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-extrabold flex items-center gap-1.5 text-teal-400">
                <ShieldCheck className="w-4 h-4" />
                <span>BigEye Bağlantı Müqaviləsi (Hazır)</span>
              </p>
              <span className="px-2 py-0.5 rounded bg-emerald-600 text-[10px] font-bold">
                Policy v{policy.version}
              </span>
            </div>
            <p className="text-[11px] text-slate-300 leading-relaxed">
              BigEye tətbiqi növbəti mərhələdə yaradılaraq bu 9 profil üzrə canlı oxuma və müdaxilə
              edəcək:
            </p>
            <div className="flex flex-wrap gap-1">
              {ALL_BIGEYE_ROLES.map((role) => (
                <span
                  key={role}
                  className="px-2 py-0.5 rounded-md bg-slate-800 border border-slate-700 text-[10px] font-mono text-teal-300"
                >
                  {role}
                </span>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2 pt-1 text-[11px]">
              <div className="p-2 rounded-xl bg-slate-800/80">
                <p className="text-slate-400">Komissiya siyasəti</p>
                <p className="font-mono font-extrabold text-white">{policy.commissionRatePercent}%</p>
              </div>
              <div className="p-2 rounded-xl bg-slate-800/80">
                <p className="text-slate-400">Audit Zənciri</p>
                <p className="font-mono font-extrabold text-emerald-400 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{auditStatus.valid ? `${auditStatus.checkedCount} OK` : 'XƏTA'}</span>
                </p>
              </div>
              <div className="p-2 rounded-xl bg-slate-800/80">
                <p className="text-slate-400">Gəlir + Qaimə</p>
                <p className="font-mono font-extrabold text-white">
                  {snapshot.statements.grossInflowAzn} ₼
                </p>
              </div>
              <div className="p-2 rounded-xl bg-slate-800/80">
                <p className="text-slate-400">Vergi Öhdəliyi</p>
                <p className="font-mono font-extrabold text-amber-300">
                  {snapshot.statements.totalTaxAccruedAzn} ₼
                </p>
              </div>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-800 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
                <Cpu className="w-4 h-4 text-indigo-600" />
                <span>AI Nəzarət Bus & Anomaliya Aşkarlanması</span>
              </p>
              <span className="px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-[10px] font-bold">
                {anomalies.length} anomaliya
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Yüksək məbləğli escrow, yanlış PIN, etibarsız VÖEN və siyasət dəyişiklikləri real
              vaxtda AI Bus-a axır (`/api/v1/ai/*`).
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
