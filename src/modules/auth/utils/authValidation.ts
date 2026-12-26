export interface PasswordRuleStatus {
  minLength: boolean;
  hasUppercase: boolean;
  hasDigit: boolean;
  hasSymbol: boolean;
  isValid: boolean;
}

/**
 * Keeps only digits from input and strictly caps at 7 local Azerbaijan mobile digits (XXX XX XX).
 */
export function sanitizeAz7Digits(raw: string): string {
  return raw.replace(/\D/g, '').slice(0, 7);
}

/**
 * Formats 7 local Azerbaijan phone digits as 3-2-2 (XXX XX XX).
 */
export function formatAz7Digits(raw: string): string {
  const digits = sanitizeAz7Digits(raw);
  if (digits.length <= 3) return digits;
  if (digits.length <= 5) return `${digits.slice(0, 3)} ${digits.slice(3)}`;
  return `${digits.slice(0, 3)} ${digits.slice(3, 5)} ${digits.slice(5, 7)}`;
}

/**
 * Normalizes a full or partial phone string into a canonical key for cross-account duplicate checks.
 */
export function extractPhoneDigitsKey(raw: string | undefined): string {
  if (!raw) return '';
  const digits = raw.replace(/\D/g, '');
  if (digits.length >= 9) return `994${digits.slice(-9)}`;
  if (digits.length >= 7) return digits;
  return '';
}

/**
 * Evaluates password strength against WorkLife security rules:
 * minimum 8 characters, >= 1 uppercase letter, >= 1 digit, and >= 1 symbol.
 */
export function evaluatePasswordRules(password: string): PasswordRuleStatus {
  const minLength = password.length >= 8;
  const hasUppercase = /[A-ZƏÜÖĞÇŞİ]/.test(password);
  const hasDigit = /\d/.test(password);
  const hasSymbol = /[^A-Za-z0-9ƏÜÖĞÇŞİəüöğçşı\s]/.test(password);
  return {
    minLength,
    hasUppercase,
    hasDigit,
    hasSymbol,
    isValid: minLength && hasUppercase && hasDigit && hasSymbol,
  };
}

export function getPasswordValidationError(password: string): string | null {
  const r = evaluatePasswordRules(password);
  if (r.isValid) return null;
  const missing: string[] = [];
  if (!r.minLength) missing.push('minimum 8 simvol');
  if (!r.hasUppercase) missing.push('minimum 1 böyük hərf');
  if (!r.hasDigit) missing.push('minimum 1 rəqəm');
  if (!r.hasSymbol) missing.push('minimum 1 simvol (!@#$%)');
  return `Şifrə tələbləri ödənilməlidir: ${missing.join(', ')}.`;
}

export function isValidEmailAddress(val: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val.trim());
}
