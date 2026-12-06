import { describe, expect, it } from 'vitest';
import {
  escapeHtml,
  generateApproximateCoords,
  generateFourDigitPin,
  generateSalt,
  generateUnique8DigitIdCode,
  hashPassword,
  isSafeImageUrl,
  isValidSafeId,
  maskPhoneNumber,
  sanitizeText,
  validateLuhnCard,
} from '../../core/security.ts';
import {
  createCalloutStorePinIcon,
  createStorePinIcon,
  createWorkerOrderPinIcon,
} from '../../modules/map/mapIcons.ts';

describe('security primitives & XSS protection', () => {
  it('escapes HTML special characters in escapeHtml and Leaflet divIcon builders', () => {
    const payload = '<img src=x onerror="alert(1)"> & \'test\'';
    const escaped = escapeHtml(payload);
    expect(escaped).not.toContain('<img');
    expect(escaped).toContain('&lt;img');
    expect(escaped).toContain('&amp;');
    expect(escaped).toContain('&#39;test&#39;');

    const storeIcon = createStorePinIcon({
      name: payload,
      badgeText: '<script>evil()</script>',
      promoTitle: '" onclick="alert(1)',
    });
    const html = String(storeIcon.options.html ?? '');
    expect(html).not.toContain('<script>');
    expect(html).not.toContain('<img');
    expect(html).toContain('&lt;script&gt;');

    const workerPin = createWorkerOrderPinIcon({
      workerName: '<b>Evil</b>',
      jobNumber: 101,
      status: 'requested',
      isSelected: false,
    });
    expect(String(workerPin.options.html)).not.toContain('<b>');

    const calloutPin = createCalloutStorePinIcon('<svg onload=alert(1)>', 'calling');
    expect(String(calloutPin.options.html)).not.toContain('<svg');
  });

  it('sanitizes text and validates safe IDs', () => {
    expect(sanitizeText('  <b>Hello</b>   World  ', 20)).toBe('bHello/b World');
    expect(isValidSafeId('usr_device_1-abc')).toBe(true);
    expect(isValidSafeId('bad id!')).toBe(false);
    expect(isValidSafeId('a')).toBe(false);
  });

  it('masks phone numbers and generates 4-digit PINs', () => {
    expect(maskPhoneNumber('+994505551234')).toBe('+99450 *** ** 34');
    expect(maskPhoneNumber('123')).toBe('*** ** **');
    const pin1 = generateFourDigitPin(101);
    const pin2 = generateFourDigitPin(101);
    expect(pin1).toMatch(/^\d{4}$/);
    expect(pin1).toBe(pin2);
    expect(generateFourDigitPin()).toMatch(/^\d{4}$/);
  });

  it('offsets approximate coordinates by ~140-230m safely', () => {
    const exact = { lat: 40.4093, lng: 49.8671 };
    const approx = generateApproximateCoords(exact, 105);
    expect(approx.lat).not.toBe(exact.lat);
    expect(approx.lng).not.toBe(exact.lng);
    expect(Math.abs(approx.lat - exact.lat)).toBeLessThan(0.01);
    expect(Math.abs(approx.lng - exact.lng)).toBeLessThan(0.01);
  });

  it('hashes passwords deterministically with salt', async () => {
    const salt = generateSalt();
    const h1 = await hashPassword('Secret123!', salt);
    const h2 = await hashPassword('Secret123!', salt);
    const h3 = await hashPassword('Other123!', salt);
    expect(h1).toBe(h2);
    expect(h1).not.toBe(h3);
    expect(h1.length).toBeGreaterThanOrEqual(32);
  });

  it('validates card numbers with Luhn check', () => {
    expect(validateLuhnCard('4111 1111 1111 1111')).toBe(true);
    expect(validateLuhnCard('4111 1111 1111 1112')).toBe(false);
    expect(validateLuhnCard('0000 0000 0000 0000')).toBe(false);
    expect(validateLuhnCard('1234')).toBe(false);
  });

  it('allows safe raster/https images and blocks SVG/javascript URIs', () => {
    expect(isSafeImageUrl('https://cdn.worklife.az/photo.jpg')).toBe(true);
    expect(isSafeImageUrl('data:image/jpeg;base64,/9j/4AAQ')).toBe(true);
    expect(isSafeImageUrl('data:image/png;base64,iVBORw0KGgo=')).toBe(true);
    expect(isSafeImageUrl('data:image/svg+xml,<svg onload=alert(1)/>')).toBe(false);
    expect(isSafeImageUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeImageUrl('')).toBe(false);
  });

  it('generates unique 8-digit personal ID codes', () => {
    const codes = new Set<string>();
    for (let i = 0; i < 15; i += 1) {
      const c = generateUnique8DigitIdCode();
      expect(c).toMatch(/^\d{8}$/);
      codes.add(c);
    }
    expect(codes.size).toBe(15);
  });
});
