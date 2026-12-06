export type TaxSectorType = 'non_oil_private' | 'standard';
export type BusinessTaxRegime = 'simplified_2' | 'vat_18' | 'horeca_8' | 'horeca_cashless_6';

export interface AzPayroll2026Breakdown {
  taxYear: 2026;
  sector: TaxSectorType;
  grossMonthlyAzn: number;
  incomeTax: number;
  dsmfEmployee: number;
  dsmfEmployer: number;
  itsEmployee: number;
  itsEmployer: number;
  unemploymentEmployee: number;
  unemploymentEmployer: number;
  totalEmployeeDeductions: number;
  totalEmployerContributions: number;
  netSalary: number;
  totalEmployerCost: number;
}

export interface AzBusinessTaxBreakdown {
  regime: BusinessTaxRegime;
  grossAmountAzn: number;
  taxRatePercent: number;
  taxAmountAzn: number;
  netRevenueAzn: number;
  invoiceTotalWithVatAzn: number;
}

function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/**
 * Validates Azerbaijan 10-digit VÖEN:
 * - Strictly 10 digits
 * - Not all identical digits (e.g. 0000000000)
 * - Ends with '1' (legal entity / MMC) or '2' (individual entrepreneur / fərdi sahibkar)
 */
export function validateVoen(rawVoen: string): boolean {
  const cleaned = rawVoen.replace(/\s+/g, '');
  if (!/^\d{10}$/.test(cleaned)) return false;
  if (/^(\d)\1+$/.test(cleaned)) return false;
  const lastDigit = cleaned[9];
  return lastDigit === '1' || lastDigit === '2';
}

/**
 * Computes 2026 Azerbaijan monthly payroll taxes and social contributions:
 * - Non-oil private sector 2026 transition PIT:
 *   <= 2500 AZN: 3% (with 200 AZN primary allowance if gross <= 2500)
 *   2501..8000 AZN: 75 + 10% over 2500
 *   > 8000 AZN: 625 + 14% over 8000
 * - Standard sector PIT: <= 2500 AZN: 14% (200 AZN allowance); > 2500: 350 + 25% over 2500
 * - DSMF: <=200 (emp 3%, er 22%); 200..8000 (emp 6 + 10%, er 44 + 15%); >8000 (emp 786 + 10%, er 1214 + 11%)
 * - ITS (2026 base threshold 2500): <=2500 (2% each); >2500 (50 + 0.5% over 2500 each)
 * - Unemployment insurance: 0.5% employee + 0.5% employer
 */
export function calculateAzPayroll2026(
  grossMonthlyAzn: number,
  sector: TaxSectorType = 'non_oil_private',
  applyPrimaryAllowance = true
): AzPayroll2026Breakdown {
  const gross = Number.isFinite(grossMonthlyAzn) ? Math.max(0, grossMonthlyAzn) : 0;

  let incomeTax: number;
  if (sector === 'non_oil_private') {
    if (gross <= 2500) {
      const taxable = applyPrimaryAllowance ? Math.max(0, gross - 200) : gross;
      incomeTax = taxable * 0.03;
    } else if (gross <= 8000) {
      incomeTax = 75 + (gross - 2500) * 0.1;
    } else {
      incomeTax = 625 + (gross - 8000) * 0.14;
    }
  } else {
    if (gross <= 2500) {
      const taxable = applyPrimaryAllowance ? Math.max(0, gross - 200) : gross;
      incomeTax = taxable * 0.14;
    } else {
      incomeTax = 350 + (gross - 2500) * 0.25;
    }
  }

  let dsmfEmployee: number;
  let dsmfEmployer: number;
  if (gross <= 200) {
    dsmfEmployee = gross * 0.03;
    dsmfEmployer = gross * 0.22;
  } else if (gross <= 8000) {
    dsmfEmployee = 6 + (gross - 200) * 0.1;
    dsmfEmployer = 44 + (gross - 200) * 0.15;
  } else {
    dsmfEmployee = 786 + (gross - 8000) * 0.1;
    dsmfEmployer = 1214 + (gross - 8000) * 0.11;
  }

  const itsSide = gross <= 2500 ? gross * 0.02 : 50 + (gross - 2500) * 0.005;
  const itsEmployee = itsSide;
  const itsEmployer = itsSide;

  const unemploymentEmployee = gross * 0.005;
  const unemploymentEmployer = gross * 0.005;

  const roundedIncomeTax = round2(incomeTax);
  const roundedDsmfEmp = round2(dsmfEmployee);
  const roundedDsmfEr = round2(dsmfEmployer);
  const roundedItsEmp = round2(itsEmployee);
  const roundedItsEr = round2(itsEmployer);
  const roundedUnempEmp = round2(unemploymentEmployee);
  const roundedUnempEr = round2(unemploymentEmployer);

  const totalEmployeeDeductions = round2(
    roundedIncomeTax + roundedDsmfEmp + roundedItsEmp + roundedUnempEmp
  );
  const totalEmployerContributions = round2(roundedDsmfEr + roundedItsEr + roundedUnempEr);

  return {
    taxYear: 2026,
    sector,
    grossMonthlyAzn: round2(gross),
    incomeTax: roundedIncomeTax,
    dsmfEmployee: roundedDsmfEmp,
    dsmfEmployer: roundedDsmfEr,
    itsEmployee: roundedItsEmp,
    itsEmployer: roundedItsEr,
    unemploymentEmployee: roundedUnempEmp,
    unemploymentEmployer: roundedUnempEr,
    totalEmployeeDeductions,
    totalEmployerContributions,
    netSalary: round2(Math.max(0, gross - totalEmployeeDeductions)),
    totalEmployerCost: round2(gross + totalEmployerContributions),
  };
}

export function calculateAzBusinessTax(params: {
  grossAmountAzn: number;
  regime: BusinessTaxRegime;
}): AzBusinessTaxBreakdown {
  const gross = Number.isFinite(params.grossAmountAzn) ? Math.max(0, params.grossAmountAzn) : 0;
  const rates: Record<BusinessTaxRegime, number> = {
    simplified_2: 2,
    horeca_cashless_6: 6,
    horeca_8: 8,
    vat_18: 18,
  };
  const taxRatePercent = rates[params.regime];

  if (params.regime === 'vat_18') {
    const vatAmount = round2(gross * 0.18);
    return {
      regime: params.regime,
      grossAmountAzn: round2(gross),
      taxRatePercent,
      taxAmountAzn: vatAmount,
      netRevenueAzn: round2(gross),
      invoiceTotalWithVatAzn: round2(gross + vatAmount),
    };
  }

  const taxAmountAzn = round2(gross * (taxRatePercent / 100));
  return {
    regime: params.regime,
    grossAmountAzn: round2(gross),
    taxRatePercent,
    taxAmountAzn,
    netRevenueAzn: round2(Math.max(0, gross - taxAmountAzn)),
    invoiceTotalWithVatAzn: round2(gross),
  };
}
