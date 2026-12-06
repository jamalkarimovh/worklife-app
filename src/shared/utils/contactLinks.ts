/**
 * Builds a sanitized tel: URI or returns null if the phone number has fewer than 7 digits.
 */
export function buildSafeTelHref(phone: string | undefined): string | null {
  if (!phone) return null;
  const cleaned = phone.replace(/[^\d+]/g, '');
  const normalized = cleaned.startsWith('+')
    ? `+${cleaned.slice(1).replace(/\+/g, '')}`
    : cleaned.replace(/\+/g, '');
  const digitsCount = normalized.replace(/\D/g, '').length;
  if (digitsCount < 7 || digitsCount > 16) return null;
  return `tel:${normalized}`;
}

/**
 * Normalizes phone numbers into E.164 digits for https://wa.me/ links.
 */
export function buildSafeWhatsAppHref(
  phone: string | undefined,
  defaultDialCode = '994'
): string | null {
  if (!phone) return null;
  let digits = phone.replace(/\D/g, '');
  if (!digits) return null;
  if (digits.startsWith('00')) {
    digits = digits.slice(2);
  } else if (digits.startsWith('0') && digits.length >= 9 && digits.length <= 10) {
    digits = `${defaultDialCode}${digits.slice(1)}`;
  }
  if (digits.length < 9 || digits.length > 15) return null;
  return `https://wa.me/${digits}`;
}
