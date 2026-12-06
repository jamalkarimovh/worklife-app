import { beforeEach, describe, expect, it } from 'vitest';
import { clearAuditLedger } from '../../core/auditLedger.ts';
import { resetPolicyToDefaults } from '../../core/policyEngine.ts';
import {
  approveProjectSmeta,
  buildBigEyeExecutiveSnapshot,
  createCompanyVacancy,
  createElectronicInvoice,
  createEmasContract,
  createProjectSmeta,
  loadAccountingLedger,
  loadThreadMessages,
  markInvoicePaid,
  registerCompanyTenant,
  sendThreadMessage,
  signElectronicInvoice,
  signEmasContract,
} from '../../services/worklifeStore.ts';

describe('Enterprise B2B, e-Qaimə, ƏMAS, Smeta, Chat & BigEye Snapshot Integration', () => {
  beforeEach(() => {
    localStorage.clear();
    clearAuditLedger();
    resetPolicyToDefaults();
  });

  it('executes full B2B lifecycle, double-entry accounting, 48h ƏMAS window, chat, and BigEye snapshot', () => {
    // 1. Invalid VÖEN rejected
    const badCo = registerCompanyTenant({
      ownerUid: 'usr_owner_1',
      name: 'Bad Co',
      voen: '12345',
      categoryId: 'construction_engineering',
      address: 'Bakı',
      preferredESign: 'sima',
      taxRegime: 'vat_18',
    });
    expect(badCo.ok).toBe(false);

    // 2. Valid company created
    const co = registerCompanyTenant({
      ownerUid: 'usr_owner_1',
      name: 'Xəzər İnşaat MMC',
      voen: '1400998811',
      categoryId: 'construction_engineering',
      address: 'Bakı, Nərimanov r.',
      preferredESign: 'sima',
      taxRegime: 'vat_18',
    });
    expect(co.ok).toBe(true);
    const tenantId = co.company!.id;

    // 3. Vacancy posted
    const vacancy = createCompanyVacancy({
      tenantId,
      companyName: co.company!.name,
      title: 'Baş Elektrik Mühəndisi',
      professionId: 'electrician',
      contractType: 'emas_full_time',
      salaryOrBudgetAzn: 2200,
      headcount: 2,
      actorUid: 'usr_owner_1',
    });
    expect(vacancy.status).toBe('open');

    // 4. e-Qaimə -> SİMA Sign -> Mark Paid -> Accounting Ledger entries created
    const invRes = createElectronicInvoice({
      tenantId,
      counterpartyName: 'Bakı Telekom ASC',
      counterpartyVoen: '1700554421',
      description: 'Şəbəkə kabelləşmə işi',
      netAmountAzn: 1000,
      taxRegime: 'vat_18',
      paymentMethod: 'pashabank',
      actorUid: 'usr_owner_1',
    });
    expect(invRes.ok).toBe(true);
    expect(invRes.invoice!.taxAmountAzn).toBe(180);
    expect(invRes.invoice!.totalAmountAzn).toBe(1180);

    signElectronicInvoice({
      invoiceId: invRes.invoice!.id,
      signMethod: 'sima',
      actorUid: 'usr_owner_1',
    });
    markInvoicePaid(invRes.invoice!.id, 'usr_owner_1');
    const ledger = loadAccountingLedger(tenantId);
    expect(ledger).toHaveLength(2);
    expect(ledger.some((l) => l.accountCode === '601_REVENUE' && l.amountAzn === 1180)).toBe(true);
    expect(ledger.some((l) => l.accountCode === '521_TAX_PAYABLE' && l.taxComponentAzn === 180)).toBe(
      true
    );

    // 5. ƏMAS contract with 48h expiry -> signed electronically
    const contract = createEmasContract({
      tenantId,
      employeeName: 'Murad Quliyev',
      employeeUid: 'usr_worker_2',
      positionTitle: 'Elektrik',
      grossMonthlySalaryAzn: 1000,
      sector: 'non_oil_private',
      signMethod: 'asan_imza',
      actorUid: 'usr_owner_1',
    });
    const hoursWindow =
      (new Date(contract.expiresAtIso).getTime() - new Date(contract.createdAtIso).getTime()) /
      3_600_000;
    expect(Math.round(hoursWindow)).toBe(48);
    signEmasContract(contract.id, 'sima', 'usr_worker_2');

    // 6. Project Smeta creation & approval
    const smeta = createProjectSmeta({
      tenantId,
      title: 'Ofis təmiri smetası',
      laborCostAzn: 500,
      materialsCostAzn: 400,
      deliveryCostAzn: 100,
      includeVat18: true,
      actorUid: 'usr_owner_1',
    });
    expect(smeta.taxEstimateAzn).toBe(180);
    expect(smeta.totalEstimateAzn).toBe(1180);
    approveProjectSmeta(smeta.id, 'usr_owner_1');

    // 7. Real-time threaded chat
    sendThreadMessage({
      threadId: 'job_chat_99',
      senderId: 'usr_owner_1',
      senderName: 'Rəşad',
      senderRole: 'employer',
      text: '<script>x</script> Salam, usta nə vaxt gəlirsiniz?',
    });
    const msgs = loadThreadMessages('job_chat_99');
    expect(msgs).toHaveLength(1);
    expect(msgs[0].text).not.toContain('<script>');

    // 8. BigEye Executive Snapshot verification
    const snap = buildBigEyeExecutiveSnapshot();
    expect(snap.counts.companies).toBe(1);
    expect(snap.counts.vacancies).toBe(1);
    expect(snap.counts.invoicesTotal).toBe(1);
    expect(snap.counts.emasContractsTotal).toBe(1);
    expect(snap.counts.smetasTotal).toBe(1);
    expect(snap.counts.ledgerEntriesTotal).toBe(2);
    expect(snap.statements.totalVatAzn).toBe(180);
    expect(snap.statements.totalSmetaCommittedAzn).toBe(1180);
    expect(snap.statements.totalPayrollLiabilityAzn).toBeGreaterThan(0);
    expect(snap.auditIntegrity.valid).toBe(true);
  });
});
