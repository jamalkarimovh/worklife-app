import { useMemo, useState } from 'react';
import { BriefcaseBusiness, Calculator, CheckCircle2, ShieldAlert, Wallet } from 'lucide-react';
import {
  calculateAzBusinessTax,
  calculateAzPayroll2026,
  validateVoen,
  type BusinessTaxRegime,
  type TaxSectorType,
} from '../../../core/azTaxEngine.ts';
import type { LanguageCode } from '../../../core/countryConfig.ts';
import { useI18n } from '../../../core/locales/i18n.tsx';

type TaxTab = 'payroll' | 'business';

interface TaxCopy {
  title: string;
  subtitle: string;
  voenTitle: string;
  voenHint: string;
  voenPlaceholder: string;
  voenValidMmc: string;
  voenValidIndividual: string;
  voenInvalid: string;
  voenOptionalNote: string;
  tabPayroll: string;
  tabBusiness: string;
  grossLabel: string;
  sectorLabel: string;
  sectorNonOil: string;
  sectorStandard: string;
  allowanceLabel: string;
  netSalary: string;
  incomeTax: string;
  dsmfEmp: string;
  dsmfEr: string;
  itsEmp: string;
  itsEr: string;
  unempEmp: string;
  unempEr: string;
  totalEmpDeductions: string;
  totalEmployerCost: string;
  turnoverLabel: string;
  regimeLabel: string;
  taxRate: string;
  taxAmount: string;
  netRevenue: string;
  invoiceTotal: string;
  regimes: Record<BusinessTaxRegime, string>;
}

const TAX_COPY: Record<LanguageCode, TaxCopy> = {
  az: {
    title: 'Vergi & DSMF Hesablayıcı (2026)',
    subtitle: '2026-cı il Azərbaycan Vergi Məcəlləsi üzrə əməkhaqqı, sosial sığorta, biznes vergi rejimləri və 10 rəqəmli VÖEN yoxlaması.',
    voenTitle: '10 rəqəmli VÖEN Yoxlayıcısı',
    voenHint: 'Son rəqəm 1 (MMC / Hüquqi şəxs) və ya 2 (Fərdi sahibkar) olmalıdır.',
    voenPlaceholder: 'Məs: 1400998811',
    voenValidMmc: 'Düzgün VÖEN — Hüquqi şəxs (MMC)',
    voenValidIndividual: 'Düzgün VÖEN — Fərdi sahibkar',
    voenInvalid: 'Yanlış VÖEN formatı (10 rəqəm, sonu 1 və ya 2)',
    voenOptionalNote: 'Qeydiyyatda VÖEN məcburi deyil — bu alət yalnız hesablama və yoxlama üçündür.',
    tabPayroll: 'Əməkhaqqı (DSMF / İTS)',
    tabBusiness: 'Biznes Vergi Rejimləri',
    grossLabel: 'Brüt aylıq əməkhaqqı (AZN)',
    sectorLabel: 'Sektor seçimi',
    sectorNonOil: 'Qeyri-neft özəl sektor',
    sectorStandard: 'Standart sektor',
    allowanceLabel: '200 AZN güzəşt tətbiq edilsin',
    netSalary: 'Xalis (Net) əməkhaqqı',
    incomeTax: 'Gəlir vergisi',
    dsmfEmp: 'DSMF (işçi)',
    dsmfEr: 'DSMF (işsahibi)',
    itsEmp: 'İTS (işçi)',
    itsEr: 'İTS (işsahibi)',
    unempEmp: 'İşsizlik sığortası (işçi)',
    unempEr: 'İşsizlik sığortası (işsahibi)',
    totalEmpDeductions: 'Cəmi işçi tutulmaları',
    totalEmployerCost: 'İşsahibinin ümumi xərci',
    turnoverLabel: 'Dövriyyə / Məbləğ (AZN)',
    regimeLabel: 'Vergi rejimi',
    taxRate: 'Vergi dərəcəsi',
    taxAmount: 'Vergi məbləği',
    netRevenue: 'Xalis gəlir',
    invoiceTotal: 'Yekun məbləğ (ƏDV daxil)',
    regimes: {
      simplified_2: 'Sadələşdirilmiş (2%)',
      vat_18: 'ƏDV (18%)',
      horeca_8: 'HoReCa (8%)',
      horeca_cashless_6: 'HoReCa nağdsız (6%)',
    },
  },
  tr: {
    title: 'Vergi & DSMF Hesaplayıcı (2026)',
    subtitle: '2026 Azerbaycan Vergi Kanunu kapsamında maaş, sosyal sigorta, iş vergi rejimleri ve 10 haneli VÖEN doğrulaması.',
    voenTitle: '10 Haneli VÖEN Doğrulayıcı',
    voenHint: 'Son rakam 1 (Tüzel kişi / MMC) veya 2 (Bireysel girişimci) olmalıdır.',
    voenPlaceholder: 'Örn: 1400998811',
    voenValidMmc: 'Geçerli VÖEN — Tüzel kişi (MMC)',
    voenValidIndividual: 'Geçerli VÖEN — Bireysel girişimci',
    voenInvalid: 'Geçersiz VÖEN formatı (10 rakam, sonu 1 veya 2)',
    voenOptionalNote: 'Kayıtta VÖEN zorunlu değildir — bu araç sadece hesaplama ve kontrol içindir.',
    tabPayroll: 'Maaş (DSMF / İTS)',
    tabBusiness: 'İş Vergi Rejimleri',
    grossLabel: 'Brüt aylık maaş (AZN)',
    sectorLabel: 'Sektör seçimi',
    sectorNonOil: 'Petrol dışı özel sektör',
    sectorStandard: 'Standart sektör',
    allowanceLabel: '200 AZN muafiyet uygulansın',
    netSalary: 'Net maaş',
    incomeTax: 'Gelir vergisi',
    dsmfEmp: 'DSMF (çalışan)',
    dsmfEr: 'DSMF (işveren)',
    itsEmp: 'İTS (çalışan)',
    itsEr: 'İTS (işveren)',
    unempEmp: 'İşsizlik sigortası (çalışan)',
    unempEr: 'İşsizlik sigortası (işveren)',
    totalEmpDeductions: 'Toplam çalışan kesintisi',
    totalEmployerCost: 'Toplam işveren maliyeti',
    turnoverLabel: 'Ciro / Tutar (AZN)',
    regimeLabel: 'Vergi rejimi',
    taxRate: 'Vergi oranı',
    taxAmount: 'Vergi tutarı',
    netRevenue: 'Net gelir',
    invoiceTotal: 'Toplam tutar (KDV dahil)',
    regimes: {
      simplified_2: 'Basitleştirilmiş (%2)',
      vat_18: 'KDV (%18)',
      horeca_8: 'HoReCa (%8)',
      horeca_cashless_6: 'HoReCa nakitsiz (%6)',
    },
  },
  ru: {
    title: 'Калькулятор налогов и DSMF (2026)',
    subtitle: 'Расчёт зарплаты, соцстрахования, налоговых режимов бизнеса по Налоговому кодексу АР 2026 и проверка 10-значного VÖEN.',
    voenTitle: 'Проверка 10-значного VÖEN',
    voenHint: 'Последняя цифра должна быть 1 (ООО / юрлицо) или 2 (ИП).',
    voenPlaceholder: 'Напр: 1400998811',
    voenValidMmc: 'Корректный VÖEN — Юридическое лицо (MMC)',
    voenValidIndividual: 'Корректный VÖEN — Индивидуальный предприниматель',
    voenInvalid: 'Неверный формат VÖEN (10 цифр, оканчивается на 1 или 2)',
    voenOptionalNote: 'При регистрации VÖEN не обязателен — инструмент служит только для расчёта и проверки.',
    tabPayroll: 'Зарплата (DSMF / İTS)',
    tabBusiness: 'Бизнес-режимы',
    grossLabel: 'Брутто зарплата в месяц (AZN)',
    sectorLabel: 'Сектор',
    sectorNonOil: 'Ненефтяной частный сектор',
    sectorStandard: 'Стандартный сектор',
    allowanceLabel: 'Применить льготу 200 AZN',
    netSalary: 'Чистая (Net) зарплата',
    incomeTax: 'Подоходный налог',
    dsmfEmp: 'DSMF (работник)',
    dsmfEr: 'DSMF (работодатель)',
    itsEmp: 'İTS (работник)',
    itsEr: 'İTS (работодатель)',
    unempEmp: 'Страхование от безработицы (работник)',
    unempEr: 'Страхование от безработицы (работодатель)',
    totalEmpDeductions: 'Итого удержания работника',
    totalEmployerCost: 'Общие расходы работодателя',
    turnoverLabel: 'Оборот / Сумма (AZN)',
    regimeLabel: 'Налоговый режим',
    taxRate: 'Ставка налога',
    taxAmount: 'Сумма налога',
    netRevenue: 'Чистая выручка',
    invoiceTotal: 'Итого с НДС',
    regimes: {
      simplified_2: 'Упрощённый (2%)',
      vat_18: 'НДС (18%)',
      horeca_8: 'HoReCa (8%)',
      horeca_cashless_6: 'HoReCa безнал (6%)',
    },
  },
  en: {
    title: 'Tax & DSMF Calculator (2026)',
    subtitle: '2026 Azerbaijan Tax Code payroll calculator, social contributions, business tax regimes, and 10-digit VÖEN validator.',
    voenTitle: '10-Digit VÖEN Validator',
    voenHint: 'Must be 10 digits ending in 1 (Legal Entity / LLC) or 2 (Sole Proprietor).',
    voenPlaceholder: 'e.g. 1400998811',
    voenValidMmc: 'Valid VÖEN — Legal Entity (LLC / MMC)',
    voenValidIndividual: 'Valid VÖEN — Individual Entrepreneur',
    voenInvalid: 'Invalid VÖEN format (10 digits ending in 1 or 2)',
    voenOptionalNote: 'VÖEN is optional during sign-up — this tool is strictly for calculations and validation.',
    tabPayroll: 'Payroll (DSMF / İTS)',
    tabBusiness: 'Business Tax Regimes',
    grossLabel: 'Gross Monthly Salary (AZN)',
    sectorLabel: 'Sector',
    sectorNonOil: 'Non-oil private sector',
    sectorStandard: 'Standard sector',
    allowanceLabel: 'Apply 200 AZN allowance',
    netSalary: 'Net Salary',
    incomeTax: 'Income Tax',
    dsmfEmp: 'DSMF (Employee)',
    dsmfEr: 'DSMF (Employer)',
    itsEmp: 'İTS Health Ins. (Employee)',
    itsEr: 'İTS Health Ins. (Employer)',
    unempEmp: 'Unemployment Ins. (Employee)',
    unempEr: 'Unemployment Ins. (Employer)',
    totalEmpDeductions: 'Total Employee Deductions',
    totalEmployerCost: 'Total Employer Cost',
    turnoverLabel: 'Turnover / Amount (AZN)',
    regimeLabel: 'Tax Regime',
    taxRate: 'Tax Rate',
    taxAmount: 'Tax Amount',
    netRevenue: 'Net Revenue',
    invoiceTotal: 'Invoice Total (incl. VAT)',
    regimes: {
      simplified_2: 'Simplified (2%)',
      vat_18: 'VAT (18%)',
      horeca_8: 'HoReCa (8%)',
      horeca_cashless_6: 'HoReCa cashless (6%)',
    },
  },
};

function fmtAzn(v: number): string {
  return `${v.toFixed(2)} ₼`;
}

export function TaxCalculatorScreen() {
  const { locale } = useI18n();
  const copy = TAX_COPY[locale] ?? TAX_COPY.az;

  const [tab, setTab] = useState<TaxTab>('payroll');
  const [voenInput, setVoenInput] = useState('');
  const [grossInput, setGrossInput] = useState('1500');
  const [sector, setSector] = useState<TaxSectorType>('non_oil_private');
  const [applyAllowance, setApplyAllowance] = useState(true);
  const [turnoverInput, setTurnoverInput] = useState('1000');
  const [regime, setRegime] = useState<BusinessTaxRegime>('simplified_2');

  const cleanedVoen = voenInput.replace(/\s+/g, '');
  const isVoenValid = cleanedVoen.length > 0 && validateVoen(cleanedVoen);
  const voenKind = isVoenValid ? (cleanedVoen[9] === '1' ? 'mmc' : 'individual') : null;

  const payroll = useMemo(() => {
    const val = Number(grossInput);
    return calculateAzPayroll2026(Number.isFinite(val) ? val : 0, sector, applyAllowance);
  }, [grossInput, sector, applyAllowance]);

  const businessTax = useMemo(() => {
    const val = Number(turnoverInput);
    return calculateAzBusinessTax({
      grossAmountAzn: Number.isFinite(val) ? val : 0,
      regime,
    });
  }, [turnoverInput, regime]);

  return (
    <div data-testid="tax-calculator-screen" className="p-4 lg:p-6 space-y-4">
      <div className="space-y-1">
        <h1 className="font-display text-xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
          <Calculator className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
          <span>{copy.title}</span>
        </h1>
        <p className="text-xs text-slate-600 dark:text-slate-400">{copy.subtitle}</p>
      </div>

      {/* 10-Digit VÖEN Validator Card */}
      <div className="p-4 rounded-2xl bg-white dark:bg-[#111A2B] border border-slate-200 dark:border-slate-800 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-extrabold text-slate-900 dark:text-white">{copy.voenTitle}</p>
          <span className="text-[10.5px] font-semibold text-slate-500 dark:text-slate-400">
            {copy.voenOptionalNote}
          </span>
        </div>
        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
          <input
            type="text"
            inputMode="numeric"
            data-testid="tax-voen-input"
            maxLength={12}
            value={voenInput}
            onChange={(e) => setVoenInput(e.target.value.replace(/[^\d\s]/g, '').slice(0, 12))}
            placeholder={copy.voenPlaceholder}
            className="sm:w-56 min-h-10 px-3 rounded-xl bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-700 text-xs font-mono font-bold text-slate-900 dark:text-white outline-none focus:border-emerald-500"
          />
          <div data-testid="tax-voen-status" className="text-xs font-bold flex items-center gap-1.5">
            {cleanedVoen.length === 0 ? (
              <span className="text-slate-500 dark:text-slate-400 font-semibold">{copy.voenHint}</span>
            ) : isVoenValid ? (
              <span className="text-emerald-700 dark:text-emerald-300 inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{voenKind === 'mmc' ? copy.voenValidMmc : copy.voenValidIndividual}</span>
              </span>
            ) : (
              <span className="text-amber-700 dark:text-amber-300 inline-flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>{copy.voenInvalid}</span>
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Mode Switch Tabs */}
      <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 max-w-lg">
        <button
          type="button"
          data-testid="tax-tab-payroll"
          onClick={() => setTab('payroll')}
          className={`min-h-10 px-3 rounded-lg text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
            tab === 'payroll'
              ? 'bg-emerald-600 text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-800/60'
          }`}
        >
          <Wallet className="w-3.5 h-3.5" />
          <span>{copy.tabPayroll}</span>
        </button>
        <button
          type="button"
          data-testid="tax-tab-business"
          onClick={() => setTab('business')}
          className={`min-h-10 px-3 rounded-lg text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
            tab === 'business'
              ? 'bg-emerald-600 text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-800/60'
          }`}
        >
          <BriefcaseBusiness className="w-3.5 h-3.5" />
          <span>{copy.tabBusiness}</span>
        </button>
      </div>

      {tab === 'payroll' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="p-4 rounded-2xl bg-white dark:bg-[#111A2B] border border-slate-200 dark:border-slate-800 space-y-3.5">
            <div className="space-y-1.5">
              <label
                htmlFor="tax-gross-input"
                className="block text-xs font-extrabold text-slate-700 dark:text-slate-200"
              >
                {copy.grossLabel}
              </label>
              <input
                id="tax-gross-input"
                data-testid="tax-gross-input"
                type="number"
                min={0}
                step={50}
                value={grossInput}
                onChange={(e) => setGrossInput(e.target.value)}
                className="w-full min-h-11 px-3 rounded-xl bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-700 text-sm font-mono font-extrabold text-slate-900 dark:text-white outline-none focus:border-emerald-500"
              />
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-extrabold text-slate-700 dark:text-slate-200">
                {copy.sectorLabel}
              </p>
              <div className="grid grid-cols-2 gap-2">
                {(['non_oil_private', 'standard'] as TaxSectorType[]).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSector(s)}
                    className={`min-h-10 px-2.5 rounded-xl border text-[11.5px] font-bold cursor-pointer transition-colors ${
                      sector === s
                        ? 'bg-teal-600/15 border-teal-500 text-teal-800 dark:text-teal-200'
                        : 'bg-slate-50 dark:bg-[#0B1120] border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {s === 'non_oil_private' ? copy.sectorNonOil : copy.sectorStandard}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={applyAllowance}
                onChange={(e) => setApplyAllowance(e.target.checked)}
                className="w-4 h-4 accent-emerald-600"
              />
              <span>{copy.allowanceLabel}</span>
            </label>

            <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-300/70 dark:border-emerald-600/40">
              <p className="text-[11px] font-bold text-emerald-800 dark:text-emerald-300">
                {copy.netSalary}
              </p>
              <p
                data-testid="tax-net-salary"
                className="font-display text-2xl font-extrabold text-emerald-700 dark:text-emerald-200 mt-0.5"
              >
                {fmtAzn(payroll.netSalary)}
              </p>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-white dark:bg-[#111A2B] border border-slate-200 dark:border-slate-800 divide-y divide-slate-200/80 dark:divide-slate-800/80 text-xs">
            {[
              { label: copy.incomeTax, val: payroll.incomeTax },
              { label: copy.dsmfEmp, val: payroll.dsmfEmployee },
              { label: copy.itsEmp, val: payroll.itsEmployee },
              { label: copy.unempEmp, val: payroll.unemploymentEmployee },
              { label: copy.totalEmpDeductions, val: payroll.totalEmployeeDeductions, strong: true },
              { label: copy.dsmfEr, val: payroll.dsmfEmployer },
              { label: copy.itsEr, val: payroll.itsEmployer },
              { label: copy.unempEr, val: payroll.unemploymentEmployer },
              { label: copy.totalEmployerCost, val: payroll.totalEmployerCost, strong: true },
            ].map((row) => (
              <div key={row.label} className="py-2.5 flex items-center justify-between gap-2">
                <span className={row.strong ? 'font-extrabold text-slate-900 dark:text-white' : 'text-slate-600 dark:text-slate-400 font-semibold'}>
                  {row.label}
                </span>
                <span className={`font-mono ${row.strong ? 'font-extrabold text-slate-900 dark:text-white' : 'font-bold text-slate-800 dark:text-slate-200'}`}>
                  {fmtAzn(row.val)}
                </span>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="p-4 rounded-2xl bg-white dark:bg-[#111A2B] border border-slate-200 dark:border-slate-800 space-y-3.5">
            <div className="space-y-1.5">
              <label
                htmlFor="tax-turnover-input"
                className="block text-xs font-extrabold text-slate-700 dark:text-slate-200"
              >
                {copy.turnoverLabel}
              </label>
              <input
                id="tax-turnover-input"
                data-testid="tax-turnover-input"
                type="number"
                min={0}
                step={50}
                value={turnoverInput}
                onChange={(e) => setTurnoverInput(e.target.value)}
                className="w-full min-h-11 px-3 rounded-xl bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-700 text-sm font-mono font-extrabold text-slate-900 dark:text-white outline-none focus:border-emerald-500"
              />
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-extrabold text-slate-700 dark:text-slate-200">
                {copy.regimeLabel}
              </p>
              <div className="grid grid-cols-2 gap-2">
                {(['simplified_2', 'vat_18', 'horeca_8', 'horeca_cashless_6'] as BusinessTaxRegime[]).map(
                  (r) => (
                    <button
                      key={r}
                      type="button"
                      data-testid={`tax-regime-${r}`}
                      onClick={() => setRegime(r)}
                      className={`min-h-10 px-2.5 rounded-xl border text-[11.5px] font-bold cursor-pointer transition-colors ${
                        regime === r
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'bg-slate-50 dark:bg-[#0B1120] border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {copy.regimes[r]}
                    </button>
                  )
                )}
              </div>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-white dark:bg-[#111A2B] border border-slate-200 dark:border-slate-800 divide-y divide-slate-200/80 dark:divide-slate-800/80 text-xs flex flex-col justify-center">
            <div className="py-3 flex items-center justify-between gap-2">
              <span className="text-slate-600 dark:text-slate-400 font-semibold">{copy.taxRate}</span>
              <span className="font-mono font-extrabold text-slate-900 dark:text-white">
                {businessTax.taxRatePercent}%
              </span>
            </div>
            <div className="py-3 flex items-center justify-between gap-2">
              <span className="text-slate-600 dark:text-slate-400 font-semibold">{copy.taxAmount}</span>
              <span
                data-testid="tax-business-amount"
                className="font-mono font-extrabold text-amber-700 dark:text-amber-300"
              >
                {fmtAzn(businessTax.taxAmountAzn)}
              </span>
            </div>
            <div className="py-3 flex items-center justify-between gap-2">
              <span className="text-slate-600 dark:text-slate-400 font-semibold">{copy.netRevenue}</span>
              <span className="font-mono font-extrabold text-emerald-700 dark:text-emerald-300">
                {fmtAzn(businessTax.netRevenueAzn)}
              </span>
            </div>
            <div className="py-3 flex items-center justify-between gap-2">
              <span className="text-slate-900 dark:text-white font-extrabold">{copy.invoiceTotal}</span>
              <span className="font-mono font-extrabold text-slate-900 dark:text-white">
                {fmtAzn(businessTax.invoiceTotalWithVatAzn)}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
