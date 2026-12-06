export const AZ_PHONE_OPERATORS = [
  { code: '050', label: '050 (Azercell)' },
  { code: '051', label: '051 (Azercell)' },
  { code: '055', label: '055 (Bakcell)' },
  { code: '099', label: '099 (Bakcell)' },
  { code: '070', label: '070 (Nar)' },
  { code: '077', label: '077 (Nar)' },
  { code: '010', label: '010 (Azercell)' },
] as const;

export type AzOperatorCode = (typeof AZ_PHONE_OPERATORS)[number]['code'];
