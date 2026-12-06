import { describe, expect, it } from 'vitest';
import {
  calculateAzBusinessTax,
  calculateAzPayroll2026,
  validateVoen,
} from '../../core/azTaxEngine.ts';

describe('Azerbaijan Tax & VÖEN Engine (2026)', () => {
  it('validates 10-digit legal entity (1) and individual entrepreneur (2) VÖEN numbers', () => {
    expect(validateVoen('1400998811')).toBe(true);
    expect(validateVoen('1400998812')).toBe(true);
    expect(validateVoen('14009 98811')).toBe(true);
    expect(validateVoen('1400998815')).toBe(false);
    expect(validateVoen('140099881')).toBe(false);
    expect(validateVoen('1111111111')).toBe(false);
    expect(validateVoen('140099881A')).toBe(false);
  });

  it('computes 2026 non-oil private sector payroll across <=2500, 2501-8000, and >8000 brackets', () => {
    const low = calculateAzPayroll2026(1000, 'non_oil_private');
    // PIT: (1000 - 200) * 3% = 24
    // DSMF emp: 6 + (1000 - 200) * 10% = 86; er: 44 + (1000 - 200) * 15% = 164
    // ITS: 2% each = 20; Unemployment: 0.5% each = 5
    expect(low.incomeTax).toBe(24);
    expect(low.dsmfEmployee).toBe(86);
    expect(low.dsmfEmployer).toBe(164);
    expect(low.itsEmployee).toBe(20);
    expect(low.itsEmployer).toBe(20);
    expect(low.unemploymentEmployee).toBe(5);
    expect(low.netSalary).toBe(865);
    expect(low.totalEmployerCost).toBe(1189);

    const mid = calculateAzPayroll2026(4000, 'non_oil_private');
    // PIT: 75 + (4000 - 2500) * 10% = 225
    // ITS: 50 + (4000 - 2500) * 0.5% = 57.5
    expect(mid.incomeTax).toBe(225);
    expect(mid.itsEmployee).toBe(57.5);
    expect(mid.itsEmployer).toBe(57.5);

    const high = calculateAzPayroll2026(10000, 'non_oil_private');
    // PIT: 625 + (10000 - 8000) * 14% = 905
    // DSMF emp: 786 + 2000 * 10% = 986; er: 1214 + 2000 * 11% = 1434
    expect(high.incomeTax).toBe(905);
    expect(high.dsmfEmployee).toBe(986);
    expect(high.dsmfEmployer).toBe(1434);
  });

  it('computes business tax regimes (VAT 18%, Simplified 2%, HoReCa 6% & 8%)', () => {
    const vat = calculateAzBusinessTax({ grossAmountAzn: 1000, regime: 'vat_18' });
    expect(vat.taxAmountAzn).toBe(180);
    expect(vat.invoiceTotalWithVatAzn).toBe(1180);

    const simp = calculateAzBusinessTax({ grossAmountAzn: 1000, regime: 'simplified_2' });
    expect(simp.taxAmountAzn).toBe(20);
    expect(simp.netRevenueAzn).toBe(980);

    const horecaPos = calculateAzBusinessTax({
      grossAmountAzn: 1000,
      regime: 'horeca_cashless_6',
    });
    expect(horecaPos.taxAmountAzn).toBe(60);

    const horecaStd = calculateAzBusinessTax({ grossAmountAzn: 1000, regime: 'horeca_8' });
    expect(horecaStd.taxAmountAzn).toBe(80);
  });
});
