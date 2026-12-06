import { beforeEach, describe, expect, it } from 'vitest';
import {
  clearAuditLedger,
  exportAuditLedgerJson,
  queryAuditEvents,
  readAuditEvents,
  recordAuditEvent,
  verifyAuditChain,
} from '../../core/auditLedger.ts';

describe('Hash-chained Immutable Audit Ledger (BigEye Readiness)', () => {
  beforeEach(() => {
    clearAuditLedger();
  });

  it('chains audit entries cryptographically and verifies integrity', () => {
    const e1 = recordAuditEvent({
      actorUid: 'usr_1',
      action: 'COMPANY_CREATED',
      targetId: 'cmp_1',
      tenantId: 'cmp_1',
      summary: 'Company A created',
    });
    const e2 = recordAuditEvent({
      actorUid: 'usr_1',
      action: 'INVOICE_ISSUED',
      targetId: 'inv_1',
      tenantId: 'cmp_1',
      severity: 'warning',
      source: 'worklife',
      summary: 'Invoice EQ-2026-1001 issued',
    });

    expect(e2.sequence).toBe(2);
    expect(e2.prevHash).toBe(e1.entryHash);
    expect(verifyAuditChain().valid).toBe(true);
    expect(verifyAuditChain().checkedCount).toBe(2);

    const filtered = queryAuditEvents({ action: 'INVOICE_ISSUED', tenantId: 'cmp_1' });
    expect(filtered).toHaveLength(1);
    expect(filtered[0].targetId).toBe('inv_1');

    const exported = JSON.parse(exportAuditLedgerJson());
    expect(exported.verification.valid).toBe(true);
    expect(exported.entries).toHaveLength(2);
  });

  it('detects tampering if any entry field or link hash is modified', () => {
    recordAuditEvent({
      actorUid: 'usr_1',
      action: 'WALLET_TOPUP',
      targetId: '12345678',
      summary: 'Topup 100 AZN',
    });
    recordAuditEvent({
      actorUid: 'usr_1',
      action: 'WALLET_WITHDRAW',
      targetId: '1111',
      summary: 'Withdraw 50 AZN',
    });

    const entries = readAuditEvents().map((e) => ({ ...e }));
    expect(verifyAuditChain(entries).valid).toBe(true);

    // Tamper with oldest entry summary
    entries[1].summary = 'Topup 99999 AZN';
    const check = verifyAuditChain(entries);
    expect(check.valid).toBe(false);
    expect(check.brokenSequence).toBe(1);
  });
});
