import { beforeEach, describe, expect, it } from 'vitest';
import { readAuditEvents, verifyAuditChain } from '../../core/auditLedger.ts';
import {
  applyBigEyePolicyOverride,
  getActivePolicy,
  isEntitySuspended,
  resetPolicyToDefaults,
  rollbackPolicy,
  setEntitySuspension,
} from '../../core/policyEngine.ts';
import { completeJobWithPin, createJobListing, loadWallet } from '../../services/worklifeStore.ts';

describe('BigEye Policy Engine & Runtime Intervention', () => {
  beforeEach(() => {
    resetPolicyToDefaults();
    localStorage.clear();
  });

  it('applies policy override, clamps commission rate, supports rollback, and logs to audit ledger', () => {
    const p1 = getActivePolicy();
    expect(p1.commissionRatePercent).toBe(10);

    const p2 = applyBigEyePolicyOverride(
      {
        commissionRatePercent: 15,
        maxSingleJobPriceAzn: 5000,
        reason: 'Q4 enterprise pricing adjustment',
      },
      'bigeye-director-ali'
    );
    expect(p2.version).toBe(2);
    expect(p2.commissionRatePercent).toBe(15);
    expect(p2.maxSingleJobPriceAzn).toBe(5000);

    // Clamp >35% down to 35%
    const p3 = applyBigEyePolicyOverride({ commissionRatePercent: 90 }, 'bigeye-director-ali');
    expect(p3.commissionRatePercent).toBe(35);

    const rolled = rollbackPolicy('bigeye-director-ali');
    expect(rolled.ok).toBe(true);
    expect(rolled.policy.commissionRatePercent).toBe(15);

    expect(readAuditEvents().some((e) => e.action === 'POLICY_OVERRIDE_APPLIED')).toBe(true);
    expect(verifyAuditChain().valid).toBe(true);
  });

  it('enforces entity suspension and dynamic commission rate on live WorkLife jobs', () => {
    applyBigEyePolicyOverride({ commissionRatePercent: 20 }, 'bigeye-director');

    const job = createJobListing({
      professionId: 'it_digital',
      title: 'Server sazlaması',
      exactAddressNote: '28 May',
      exactCoords: { lat: 40.379, lng: 49.848 },
      price: 200,
      paymentMethod: 'birbank',
      urgent: false,
      employerId: 'emp_live_1',
      employerName: 'Kamran',
    });

    const completed = completeJobWithPin(job.id, job.handoverPin, 'worker_1');
    expect(completed.ok).toBe(true);
    // 20% commission on 200 AZN => worker net 160 AZN
    expect(loadWallet().workerNetBalance).toBe(160);

    // Now suspend emp_live_1 via BigEye intervention
    setEntitySuspension('emp_live_1', true, 'Suspected fraud', 'bigeye-audit');
    expect(isEntitySuspended('emp_live_1')).toBe(true);

    expect(() =>
      createJobListing({
        professionId: 'electrician',
        title: 'Blocked job',
        exactAddressNote: 'Nərimanov',
        exactCoords: { lat: 40.409, lng: 49.867 },
        price: 50,
        paymentMethod: 'cash',
        urgent: false,
        employerId: 'emp_live_1',
        employerName: 'Kamran',
      })
    ).toThrow(/məhdudlaşdırılıb/);
  });
});
