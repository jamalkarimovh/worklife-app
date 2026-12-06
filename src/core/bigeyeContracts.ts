import type { AiTelemetryEvent } from './aiControlBus.ts';
import type { AuditLogEntry } from './auditLedger.ts';
import type { AzESignProvider, ProfessionId } from './azMarketCatalog.ts';
import type { BusinessTaxRegime } from './azTaxEngine.ts';
import type { PaymentMethodId } from './countryConfig.ts';
import type { WorkLifeRuntimePolicy } from './policyEngine.ts';

/**
 * Relational & executive data contracts designed for future BigEye integration.
 * BigEye will connect to these 9 executive profiles without changing WorkLife internals:
 * Director, Accounting, Documents, Payments, Tax, Revenue, Smeta, Statements, Audit.
 */
export type BigEyeRole =
  | 'director'
  | 'accounting'
  | 'documents'
  | 'payments'
  | 'tax'
  | 'revenue'
  | 'smeta'
  | 'statements'
  | 'audit';

export const ALL_BIGEYE_ROLES: BigEyeRole[] = [
  'director',
  'accounting',
  'documents',
  'payments',
  'tax',
  'revenue',
  'smeta',
  'statements',
  'audit',
];

export interface CompanyTenant {
  id: string;
  ownerUid: string;
  name: string;
  voen: string;
  categoryId: string;
  address: string;
  preferredESign: AzESignProvider;
  taxRegime: BusinessTaxRegime;
  status: 'active' | 'pending_verification' | 'suspended';
  createdAtIso: string;
}

export interface CompanyVacancy {
  id: string;
  tenantId: string;
  companyName: string;
  title: string;
  professionId: ProfessionId;
  contractType: 'emas_full_time' | 'emas_project' | 'service_b2b';
  salaryOrBudgetAzn: number;
  headcount: number;
  status: 'open' | 'closed';
  createdAtIso: string;
}

export interface ElectronicInvoice {
  id: string;
  invoiceNumber: string;
  tenantId: string;
  counterpartyVoen: string;
  counterpartyName: string;
  description: string;
  netAmountAzn: number;
  taxRegime: BusinessTaxRegime;
  taxAmountAzn: number;
  totalAmountAzn: number;
  paymentMethod: PaymentMethodId;
  signMethod?: AzESignProvider;
  signedAtIso?: string;
  status: 'draft' | 'signed' | 'paid' | 'cancelled';
  issuedAtIso: string;
}

export interface EmasContractRecord {
  id: string;
  contractNumber: string;
  tenantId: string;
  employeeName: string;
  employeeUid: string;
  positionTitle: string;
  grossMonthlySalaryAzn: number;
  sector: 'non_oil_private' | 'standard';
  signMethod: AzESignProvider;
  status: 'pending_48h_confirmation' | 'active' | 'expired' | 'terminated';
  createdAtIso: string;
  expiresAtIso: string; // 48-hour mandatory ƏMAS confirmation window
  signedAtIso?: string;
}

export interface ProjectEstimateSmeta {
  id: string;
  tenantId: string;
  jobId?: string;
  title: string;
  laborCostAzn: number;
  materialsCostAzn: number;
  deliveryCostAzn: number;
  taxEstimateAzn: number;
  totalEstimateAzn: number;
  status: 'draft' | 'approved' | 'rejected';
  createdAtIso: string;
  approvedAtIso?: string;
}

export interface AccountingLedgerEntry {
  id: string;
  tenantId: string;
  accountCode: '101_BANK' | '202_ESCROW' | '521_TAX_PAYABLE' | '601_REVENUE' | '701_EXPENSE';
  direction: 'debit' | 'credit';
  amountAzn: number;
  taxComponentAzn: number;
  referenceId: string;
  description: string;
  createdAtIso: string;
}

export interface StatementSummary {
  periodLabel: string;
  grossInflowAzn: number;
  escrowLockedAzn: number;
  platformCommissionRevenueAzn: number;
  workerPayoutsAzn: number;
  marketPayablesAzn: number;
  totalTaxAccruedAzn: number;
  totalVatAzn: number;
  totalSimplifiedTaxAzn: number;
  totalPayrollLiabilityAzn: number;
  totalSmetaCommittedAzn: number;
  netOperatingPositionAzn: number;
}

export interface BigEyeExecutiveSnapshot {
  generatedAtIso: string;
  apiContractVersion: 'v1';
  policy: WorkLifeRuntimePolicy;
  counts: {
    companies: number;
    vacancies: number;
    jobsTotal: number;
    invoicesTotal: number;
    emasContractsTotal: number;
    smetasTotal: number;
    ledgerEntriesTotal: number;
    auditEntriesTotal: number;
    aiAnomaliesCount: number;
  };
  auditIntegrity: {
    valid: boolean;
    checkedCount: number;
    brokenSequence?: number;
  };
  statements: StatementSummary;
  recentAuditEntries: AuditLogEntry[];
  recentAnomalies: AiTelemetryEvent[];
}
