import { describe, expect, it } from 'vitest';
import { buildSafeTelHref, buildSafeWhatsAppHref } from '../../shared/utils/contactLinks.ts';

describe('contactLinks sanitization', () => {
  it('builds safe tel: links and rejects invalid or injection strings', () => {
    expect(buildSafeTelHref('+994 50 555 12 34')).toBe('tel:+994505551234');
    expect(buildSafeTelHref('+994 50 555;12*34#')).toBe('tel:+994505551234');
    expect(buildSafeTelHref('123')).toBeNull();
    expect(buildSafeTelHref(undefined)).toBeNull();
    expect(buildSafeTelHref('')).toBeNull();
  });

  it('normalizes local 0XX numbers to E.164 WhatsApp links', () => {
    expect(buildSafeWhatsAppHref('050 555 12 34')).toBe('https://wa.me/994505551234');
    expect(buildSafeWhatsAppHref('+994 55 440 88 99')).toBe('https://wa.me/994554408899');
    expect(buildSafeWhatsAppHref('00994 70 111 22 33')).toBe('https://wa.me/994701112233');
    expect(buildSafeWhatsAppHref('12345')).toBeNull();
    expect(buildSafeWhatsAppHref('')).toBeNull();
  });
});
