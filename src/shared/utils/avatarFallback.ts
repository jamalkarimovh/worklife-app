import { escapeHtml } from '../../core/security.ts';

const PALETTE = ['#0D9488', '#4F46E5', '#D97706', '#0284C7', '#059669', '#7C3AED'];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'WL';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase();
}

function pickColor(seed: string): string {
  let sum = 0;
  for (let i = 0; i < seed.length; i += 1) {
    sum = (sum + seed.charCodeAt(i)) % PALETTE.length;
  }
  return PALETTE[sum] ?? PALETTE[0];
}

/**
 * Generates an offline-safe, zero-tracking local SVG data URI avatar with user initials.
 */
export function buildLocalAvatarSvgDataUri(name: string): string {
  const initials = escapeHtml(getInitials(name));
  const bg = pickColor(name || 'WorkLife');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96"><rect width="96" height="96" rx="24" fill="${bg}"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" fill="#FFFFFF" font-family="system-ui,sans-serif" font-size="34" font-weight="800">${initials}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

/**
 * Generates an offline-safe local SVG data URI placeholder for courier vehicle cards.
 */
export function buildLocalVehicleSvgDataUri(plate = 'WL-2026'): string {
  const safePlate = escapeHtml(plate.slice(0, 14));
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="96" viewBox="0 0 160 96"><rect width="160" height="96" rx="16" fill="#0F172A"/><path d="M26 56h108l-10-20c-3-6-9-10-16-10H52c-7 0-13 4-16 10L26 56z" fill="#38BDF8"/><rect x="20" y="54" width="120" height="16" rx="6" fill="#E2E8F0"/><circle cx="44" cy="72" r="10" fill="#1E293B" stroke="#94A3B8" stroke-width="3"/><circle cx="116" cy="72" r="10" fill="#1E293B" stroke="#94A3B8" stroke-width="3"/><text x="80" y="20" text-anchor="middle" fill="#94A3B8" font-family="monospace" font-size="10" font-weight="700">${safePlate}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
