import { emitTelemetryEvent, readAiAnomalies } from '../../core/aiControlBus.ts';
import { readAuditEvents, recordAuditEvent, verifyAuditChain } from '../../core/auditLedger.ts';
import { type AzESignProvider, type ProfessionId } from '../../core/azMarketCatalog.ts';
import {
  calculateAzBusinessTax,
  calculateAzPayroll2026,
  validateVoen,
  type BusinessTaxRegime,
} from '../../core/azTaxEngine.ts';
import type {
  AccountingLedgerEntry,
  BigEyeExecutiveSnapshot,
  CompanyTenant,
  CompanyVacancy,
  ElectronicInvoice,
  EmasContractRecord,
  ProjectEstimateSmeta,
} from '../../core/bigeyeContracts.ts';
import type { PaymentMethodId } from '../../core/countryConfig.ts';
import { getActivePolicy, isEntitySuspended } from '../../core/policyEngine.ts';
import { sanitizeText } from '../../core/security.ts';
import { storageGet, storageSet } from '../../core/storage.ts';
import {
  ACCOUNTING_LEDGER_KEY,
  COMPANIES_KEY,
  EMAS_CONTRACTS_KEY,
  INVOICES_KEY,
  SMETAS_KEY,
  VACANCIES_KEY,
  notifyStateChange,
} from './eventBus.ts';
import { loadJobs } from './jobsStore.ts';
import { loadWallet } from './walletStore.ts';

function readList<T>(key: string): T[] {
  const raw = storageGet<unknown>(key, []);
  return Array.isArray(raw) ? (raw as T[]) : [];
}

function writeList<T>(key: string, items: T[]): void {
  storageSet(key, items);
  notifyStateChange();
}

export function loadCompanies(): CompanyTenant[] {
  return readList<CompanyTenant>(COMPANIES_KEY);
}

export function registerCompanyTenant(params: {
  ownerUid: string;
  name: string;
  voen: string;
  categoryId: string;
  address: string;
  preferredESign: AzESignProvider;
  taxRegime: BusinessTaxRegime;
}): { ok: boolean; company?: CompanyTenant; error?: string } {
  if (isEntitySuspended(params.ownerUid)) {
    emitTelemetryEvent({
      category: 'security',
      eventType: 'SUSPENDED_ENTITY_ATTEMPT',
      actorUid: params.ownerUid,
      targetId: params.voen,
    });
    return { ok: false, error: 'Hesabınız BigEye siyasəti ilə müvəqqəti bloklanıb.' };
  }

  const cleanName = sanitizeText(params.name, 100);
  const cleanVoen = params.voen.replace(/\s+/g, '');
  if (!cleanName || cleanName.length < 2) {
    return { ok: false, error: 'Şirkət adı minimum 2 simvol olmalıdır.' };
  }
  if (!validateVoen(cleanVoen)) {
    emitTelemetryEvent({
      category: 'company_compliance',
      eventType: 'INVALID_VOEN_ATTEMPT',
      actorUid: params.ownerUid,
      targetId: cleanVoen,
    });
    return { ok: false, error: 'VÖEN 10 rəqəmli olmalı və 1 (hüquqi) və ya 2 (fərdi) ilə bitməlidir.' };
  }

  const company: CompanyTenant = {
    id: `cmp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    ownerUid: params.ownerUid,
    name: cleanName,
    voen: cleanVoen,
    categoryId: params.categoryId,
    address: sanitizeText(params.address, 180) || 'Bakı, Azərbaycan',
    preferredESign: params.preferredESign,
    taxRegime: params.taxRegime,
    status: 'active',
    createdAtIso: new Date().toISOString(),
  };

  const existing = loadCompanies().filter((c) => c.voen !== cleanVoen);
  writeList(COMPANIES_KEY, [company, ...existing]);

  recordAuditEvent({
    actorUid: params.ownerUid,
    action: 'COMPANY_CREATED',
    targetId: company.id,
    tenantId: company.id,
    entityType: 'company',
    severity: 'info',
    source: 'worklife',
    summary: `Company ${company.name} (VÖEN ${company.voen}) registered`,
  });

  emitTelemetryEvent({
    category: 'company_compliance',
    eventType: 'COMPANY_REGISTERED',
    actorUid: params.ownerUid,
    targetId: company.id,
    tenantId: company.id,
  });

  return { ok: true, company };
}

export function loadVacancies(tenantId?: string): CompanyVacancy[] {
  const list = readList<CompanyVacancy>(VACANCIES_KEY);
  return tenantId ? list.filter((v) => v.tenantId === tenantId) : list;
}

export function createCompanyVacancy(params: {
  tenantId: string;
  companyName: string;
  title: string;
  professionId: ProfessionId;
  contractType: CompanyVacancy['contractType'];
  salaryOrBudgetAzn: number;
  headcount: number;
  actorUid: string;
}): CompanyVacancy {
  const vacancy: CompanyVacancy = {
    id: `vac_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    tenantId: params.tenantId,
    companyName: sanitizeText(params.companyName, 100),
    title: sanitizeText(params.title, 160),
    professionId: params.professionId,
    contractType: params.contractType,
    salaryOrBudgetAzn: Math.max(100, Math.round(params.salaryOrBudgetAzn)),
    headcount: Math.max(1, Math.min(200, Math.round(params.headcount))),
    status: 'open',
    createdAtIso: new Date().toISOString(),
  };

  writeList(VACANCIES_KEY, [vacancy, ...readList<CompanyVacancy>(VACANCIES_KEY)]);
  recordAuditEvent({
    actorUid: params.actorUid,
    action: 'VACANCY_CREATED',
    targetId: vacancy.id,
    tenantId: vacancy.tenantId,
    entityType: 'vacancy',
    summary: `Vacancy "${vacancy.title}" posted (${vacancy.headcount} roles, ${vacancy.salaryOrBudgetAzn} AZN)`,
  });
  return vacancy;
}

export function toggleVacancyStatus(vacancyId: string): CompanyVacancy[] {
  const next = readList<CompanyVacancy>(VACANCIES_KEY).map((v) =>
    v.id === vacancyId
      ? { ...v, status: v.status === 'open' ? ('closed' as const) : ('open' as const) }
      : v
  );
  writeList(VACANCIES_KEY, next);
  return next;
}

export function loadInvoices(tenantId?: string): ElectronicInvoice[] {
  const list = readList<ElectronicInvoice>(INVOICES_KEY);
  return tenantId ? list.filter((i) => i.tenantId === tenantId) : list;
}

export function createElectronicInvoice(params: {
  tenantId: string;
  counterpartyName: string;
  counterpartyVoen: string;
  description: string;
  netAmountAzn: number;
  taxRegime: BusinessTaxRegime;
  paymentMethod: PaymentMethodId;
  actorUid: string;
}): { ok: boolean; invoice?: ElectronicInvoice; error?: string } {
  const cleanVoen = params.counterpartyVoen.replace(/\s+/g, '');
  if (!validateVoen(cleanVoen)) {
    return { ok: false, error: 'Qarşı tərəfin VÖEN nömrəsi etibarsızdır (10 rəqəm, sonu 1 və ya 2).' };
  }
  const amount = Math.max(1, Number(params.netAmountAzn) || 0);
  const tax = calculateAzBusinessTax({ grossAmountAzn: amount, regime: params.taxRegime });
  const existing = readList<ElectronicInvoice>(INVOICES_KEY);
  const seq = existing.length + 1001;

  const invoice: ElectronicInvoice = {
    id: `inv_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    invoiceNumber: `EQ-2026-${seq}`,
    tenantId: params.tenantId,
    counterpartyVoen: cleanVoen,
    counterpartyName: sanitizeText(params.counterpartyName, 100),
    description: sanitizeText(params.description, 220),
    netAmountAzn: tax.grossAmountAzn,
    taxRegime: params.taxRegime,
    taxAmountAzn: tax.taxAmountAzn,
    totalAmountAzn: tax.invoiceTotalWithVatAzn,
    paymentMethod: params.paymentMethod,
    status: 'draft',
    issuedAtIso: new Date().toISOString(),
  };

  writeList(INVOICES_KEY, [invoice, ...existing]);
  recordAuditEvent({
    actorUid: params.actorUid,
    action: 'INVOICE_ISSUED',
    targetId: invoice.id,
    tenantId: invoice.tenantId,
    entityType: 'invoice',
    summary: `e-Qaimə ${invoice.invoiceNumber} issued (${invoice.totalAmountAzn} AZN, tax=${invoice.taxAmountAzn})`,
  });

  return { ok: true, invoice };
}

export function loadAccountingLedger(tenantId?: string): AccountingLedgerEntry[] {
  const list = readList<AccountingLedgerEntry>(ACCOUNTING_LEDGER_KEY);
  return tenantId ? list.filter((e) => e.tenantId === tenantId) : list;
}

function appendLedgerEntries(entries: AccountingLedgerEntry[]): void {
  const existing = readList<AccountingLedgerEntry>(ACCOUNTING_LEDGER_KEY);
  writeList(ACCOUNTING_LEDGER_KEY, [...entries, ...existing].slice(0, 500));
}

export function signElectronicInvoice(params: {
  invoiceId: string;
  signMethod: AzESignProvider;
  actorUid: string;
}): ElectronicInvoice[] {
  const nowIso = new Date().toISOString();
  const next = readList<ElectronicInvoice>(INVOICES_KEY).map((inv) =>
    inv.id === params.invoiceId && inv.status === 'draft'
      ? {
          ...inv,
          status: 'signed' as const,
          signMethod: params.signMethod,
          signedAtIso: nowIso,
        }
      : inv
  );
  writeList(INVOICES_KEY, next);
  recordAuditEvent({
    actorUid: params.actorUid,
    action: 'INVOICE_SIGNED',
    targetId: params.invoiceId,
    entityType: 'invoice',
    summary: `e-Qaimə signed via ${params.signMethod}`,
  });
  return next;
}

export function markInvoicePaid(invoiceId: string, actorUid: string): ElectronicInvoice[] {
  let paidInv: ElectronicInvoice | undefined;
  const next = readList<ElectronicInvoice>(INVOICES_KEY).map((inv) => {
    if (inv.id !== invoiceId || inv.status === 'paid') return inv;
    paidInv = { ...inv, status: 'paid' as const };
    return paidInv;
  });
  writeList(INVOICES_KEY, next);

  if (paidInv) {
    const nowIso = new Date().toISOString();
    appendLedgerEntries([
      {
        id: `led_rev_${Date.now()}`,
        tenantId: paidInv.tenantId,
        accountCode: '601_REVENUE',
        direction: 'credit',
        amountAzn: paidInv.totalAmountAzn,
        taxComponentAzn: paidInv.taxAmountAzn,
        referenceId: paidInv.id,
        description: `${paidInv.invoiceNumber} ödənişi (${paidInv.counterpartyName})`,
        createdAtIso: nowIso,
      },
      {
        id: `led_tax_${Date.now()}_t`,
        tenantId: paidInv.tenantId,
        accountCode: '521_TAX_PAYABLE',
        direction: 'credit',
        amountAzn: paidInv.taxAmountAzn,
        taxComponentAzn: paidInv.taxAmountAzn,
        referenceId: paidInv.id,
        description: `${paidInv.invoiceNumber} üzrə vergi öhdəliyi`,
        createdAtIso: nowIso,
      },
    ]);
    recordAuditEvent({
      actorUid,
      action: 'INVOICE_PAID',
      targetId: paidInv.id,
      tenantId: paidInv.tenantId,
      entityType: 'invoice',
      summary: `e-Qaimə ${paidInv.invoiceNumber} paid (${paidInv.totalAmountAzn} AZN)`,
    });
  }
  return next;
}

export function loadEmasContracts(tenantId?: string): EmasContractRecord[] {
  const list = readList<EmasContractRecord>(EMAS_CONTRACTS_KEY);
  return tenantId ? list.filter((c) => c.tenantId === tenantId) : list;
}

export function createEmasContract(params: {
  tenantId: string;
  employeeName: string;
  employeeUid: string;
  positionTitle: string;
  grossMonthlySalaryAzn: number;
  sector: 'non_oil_private' | 'standard';
  signMethod: AzESignProvider;
  actorUid: string;
}): EmasContractRecord {
  const createdMs = Date.now();
  const expiresMs = createdMs + 48 * 60 * 60 * 1000; // Mandatory 48h ƏMAS confirmation window
  const existing = readList<EmasContractRecord>(EMAS_CONTRACTS_KEY);

  const contract: EmasContractRecord = {
    id: `emas_${createdMs}_${Math.random().toString(36).slice(2, 5)}`,
    contractNumber: `EMAS-2026-${existing.length + 501}`,
    tenantId: params.tenantId,
    employeeName: sanitizeText(params.employeeName, 100),
    employeeUid: params.employeeUid,
    positionTitle: sanitizeText(params.positionTitle, 100),
    grossMonthlySalaryAzn: Math.max(345, Math.round(params.grossMonthlySalaryAzn)),
    sector: params.sector,
    signMethod: params.signMethod,
    status: 'pending_48h_confirmation',
    createdAtIso: new Date(createdMs).toISOString(),
    expiresAtIso: new Date(expiresMs).toISOString(),
  };

  writeList(EMAS_CONTRACTS_KEY, [contract, ...existing]);
  recordAuditEvent({
    actorUid: params.actorUid,
    action: 'EMAS_CONTRACT_CREATED',
    targetId: contract.id,
    tenantId: contract.tenantId,
    entityType: 'emas_contract',
    summary: `ƏMAS ${contract.contractNumber} created (${contract.grossMonthlySalaryAzn} AZN, 48h window)`,
  });
  return contract;
}

export function signEmasContract(
  contractId: string,
  signMethod: AzESignProvider,
  actorUid: string
): EmasContractRecord[] {
  const nowIso = new Date().toISOString();
  const next = readList<EmasContractRecord>(EMAS_CONTRACTS_KEY).map((c) =>
    c.id === contractId
      ? {
          ...c,
          signMethod,
          status: 'active' as const,
          signedAtIso: nowIso,
        }
      : c
  );
  writeList(EMAS_CONTRACTS_KEY, next);
  recordAuditEvent({
    actorUid,
    action: 'EMAS_CONTRACT_SIGNED',
    targetId: contractId,
    entityType: 'emas_contract',
    summary: `ƏMAS contract signed electronically via ${signMethod}`,
  });
  return next;
}

export function loadProjectSmetas(tenantId?: string): ProjectEstimateSmeta[] {
  const list = readList<ProjectEstimateSmeta>(SMETAS_KEY);
  return tenantId ? list.filter((s) => s.tenantId === tenantId) : list;
}

export function createProjectSmeta(params: {
  tenantId: string;
  jobId?: string;
  title: string;
  laborCostAzn: number;
  materialsCostAzn: number;
  deliveryCostAzn: number;
  includeVat18: boolean;
  actorUid: string;
}): ProjectEstimateSmeta {
  const labor = Math.max(0, Math.round(params.laborCostAzn));
  const materials = Math.max(0, Math.round(params.materialsCostAzn));
  const delivery = Math.max(0, Math.round(params.deliveryCostAzn));
  const subtotal = labor + materials + delivery;
  const taxEstimateAzn = params.includeVat18
    ? Math.round(subtotal * 0.18)
    : Math.round(subtotal * 0.02);

  const smeta: ProjectEstimateSmeta = {
    id: `smeta_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    tenantId: params.tenantId,
    jobId: params.jobId,
    title: sanitizeText(params.title, 140),
    laborCostAzn: labor,
    materialsCostAzn: materials,
    deliveryCostAzn: delivery,
    taxEstimateAzn,
    totalEstimateAzn: subtotal + (params.includeVat18 ? taxEstimateAzn : 0),
    status: 'draft',
    createdAtIso: new Date().toISOString(),
  };

  writeList(SMETAS_KEY, [smeta, ...readList<ProjectEstimateSmeta>(SMETAS_KEY)]);
  recordAuditEvent({
    actorUid: params.actorUid,
    action: 'SMETA_CREATED',
    targetId: smeta.id,
    tenantId: smeta.tenantId,
    entityType: 'smeta',
    summary: `Smeta "${smeta.title}" created totaling ${smeta.totalEstimateAzn} AZN`,
  });
  return smeta;
}

export function approveProjectSmeta(smetaId: string, actorUid: string): ProjectEstimateSmeta[] {
  const nowIso = new Date().toISOString();
  const next = readList<ProjectEstimateSmeta>(SMETAS_KEY).map((s) =>
    s.id === smetaId ? { ...s, status: 'approved' as const, approvedAtIso: nowIso } : s
  );
  writeList(SMETAS_KEY, next);
  recordAuditEvent({
    actorUid,
    action: 'SMETA_APPROVED',
    targetId: smetaId,
    entityType: 'smeta',
    summary: `Project smeta ${smetaId} approved`,
  });
  return next;
}

/**
 * Aggregates live operational, tax, document, audit & AI data into the contract consumed by future BigEye.
 */
export function buildBigEyeExecutiveSnapshot(): BigEyeExecutiveSnapshot {
  const companies = loadCompanies();
  const vacancies = loadVacancies();
  const jobs = loadJobs();
  const invoices = loadInvoices();
  const emasContracts = loadEmasContracts();
  const smetas = loadProjectSmetas();
  const ledger = loadAccountingLedger();
  const wallet = loadWallet();
  const auditEntries = readAuditEvents();
  const auditIntegrity = verifyAuditChain(auditEntries);
  const anomalies = readAiAnomalies();
  const policy = getActivePolicy();

  const completedJobsRevenue = jobs
    .filter((j) => j.status === 'completed')
    .reduce((acc, j) => acc + j.price, 0);
  const platformCommissionRevenueAzn = Math.round(
    completedJobsRevenue * (policy.commissionRatePercent / 100)
  );
  const paidInvoicesTotal = invoices
    .filter((i) => i.status === 'paid')
    .reduce((acc, i) => acc + i.totalAmountAzn, 0);
  const totalVatAzn = invoices
    .filter((i) => i.taxRegime === 'vat_18')
    .reduce((acc, i) => acc + i.taxAmountAzn, 0);
  const totalSimplifiedTaxAzn = invoices
    .filter((i) => i.taxRegime !== 'vat_18')
    .reduce((acc, i) => acc + i.taxAmountAzn, 0);

  const totalPayrollLiabilityAzn = emasContracts
    .filter((c) => c.status === 'active')
    .reduce((acc, c) => {
      const payroll = calculateAzPayroll2026(c.grossMonthlySalaryAzn, c.sector);
      return acc + payroll.totalEmployeeDeductions + payroll.totalEmployerContributions;
    }, 0);

  const totalSmetaCommittedAzn = smetas
    .filter((s) => s.status === 'approved')
    .reduce((acc, s) => acc + s.totalEstimateAzn, 0);

  const totalTaxAccruedAzn =
    Math.round((totalVatAzn + totalSimplifiedTaxAzn + totalPayrollLiabilityAzn) * 100) / 100;

  return {
    generatedAtIso: new Date().toISOString(),
    apiContractVersion: 'v1',
    policy,
    counts: {
      companies: companies.length,
      vacancies: vacancies.length,
      jobsTotal: jobs.length,
      invoicesTotal: invoices.length,
      emasContractsTotal: emasContracts.length,
      smetasTotal: smetas.length,
      ledgerEntriesTotal: ledger.length,
      auditEntriesTotal: auditEntries.length,
      aiAnomaliesCount: anomalies.length,
    },
    auditIntegrity,
    statements: {
      periodLabel: '2026 Cari Hesabat Dövrü',
      grossInflowAzn: completedJobsRevenue + paidInvoicesTotal,
      escrowLockedAzn: wallet.escrowLocked,
      platformCommissionRevenueAzn,
      workerPayoutsAzn: wallet.workerNetBalance,
      marketPayablesAzn: wallet.marketPayable,
      totalTaxAccruedAzn,
      totalVatAzn,
      totalSimplifiedTaxAzn,
      totalPayrollLiabilityAzn: Math.round(totalPayrollLiabilityAzn * 100) / 100,
      totalSmetaCommittedAzn,
      netOperatingPositionAzn:
        platformCommissionRevenueAzn + paidInvoicesTotal - totalTaxAccruedAzn,
    },
    recentAuditEntries: auditEntries.slice(0, 20),
    recentAnomalies: anomalies.slice(0, 20),
  };
}
