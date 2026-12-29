import { sha256Hex } from './auditLedger.ts';
import type { Coordinates, SubscriptionTierId } from './countryConfig.ts';
import { storageGet, storageSet } from './storage.ts';
export {
  clearAuditLedger,
  computeAuditEntryHash,
  exportAuditLedgerJson,
  queryAuditEvents,
  readAuditEvents,
  recordAuditEvent,
  repairAuditChain,
  verifyAuditChain,
  type AuditAction,
  type AuditLogEntry,
  type AuditSeverity,
  type AuditSource,
  type RecordAuditInput,
} from './auditLedger.ts';

export type AccountType = 'individual' | 'company' | 'admin' | 'super_admin' | 'staff';
export type AccountStatus = 'active' | 'pending' | 'frozen';

export interface PublicUserAccount {
  uid: string;
  userIdCode?: string;
  displayName: string;
  firstName?: string;
  lastName?: string;
  finCode?: string;
  birthDate?: string;
  gender?: 'male' | 'female' | 'other';
  voen?: string;
  smsVerified?: boolean;
  avatarUrl?: string;
  vehicleBrand?: string;
  vehicleColor?: string;
  vehiclePlate?: string;
  vehiclePhotoUrl?: string;
  marketName?: string;
  marketAddress?: string;
  marketHours?: string;
  marketCoords?: Coordinates;
  marketCategories?: string[];
  cityAddress?: string;
  workerProfession?: string;
  workerSkills?: string[];
  workerExperienceYears?: string;
  workerBio?: string;
  categoryOnboardingCompleted?: boolean;
  accountType: AccountType;
  subAdminId?: string;
  staffAccountId?: string;
  staffRoleId?: string;
  accountStatus: AccountStatus;
  verified: boolean;
  rating: number;
  completedJobs: number;
  activePortal: string;
  ownedPortals?: string[];
  roleProfilesSyncedAtIso?: string;
  subscriptionTier: SubscriptionTierId;
  marketSubscriptionTier?: SubscriptionTierId;
  courierSubscriptionTier?: SubscriptionTierId;
  countryCode: string;
  createdAtIso: string;
}

export interface IsolatedPrivateInfo {
  uid: string;
  phoneNumber: string;
  whatsappNumber?: string;
  whatsappBusinessNumber?: string;
  email: string;
  maskedProxyCode: string;
  updatedAtIso: string;
}

const USED_ID_CODES_KEY = 'worklife_used_8digit_id_codes_v1';
const SAFE_ID_REGEX = /^[a-zA-Z0-9_-]{2,96}$/;

export function isValidSafeId(id: string): boolean {
  return SAFE_ID_REGEX.test(id);
}

export function sanitizeText(input: string, maxLen = 240): string {
  return input
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

/**
 * Escapes HTML special characters to prevent Stored/Reflected XSS in Leaflet divIcon HTML.
 */
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function maskPhoneNumber(phone: string): string {
  const digits = phone.replace(/[^\d+]/g, '');
  if (digits.length < 7) return '*** ** **';
  return `${digits.slice(0, 6)} *** ** ${digits.slice(-2)}`;
}

export function generateFourDigitPin(seed?: number): string {
  if (seed !== undefined) {
    const v = ((Math.abs(seed) * 7919) % 9000) + 1000;
    return String(v);
  }
  const arr = new Uint32Array(1);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(arr);
    return String((arr[0] % 9000) + 1000);
  }
  return String(Math.floor(1000 + Math.random() * 9000));
}

export function generateApproximateCoords(exact: Coordinates, seed: number): Coordinates {
  const angle = ((seed * 137.5) % 360) * (Math.PI / 180);
  const offsetMeters = 140 + (seed % 90);
  const dLat = (offsetMeters * Math.cos(angle)) / 111320;
  const dLng =
    (offsetMeters * Math.sin(angle)) /
    (111320 * Math.cos((exact.lat * Math.PI) / 180));
  return {
    lat: Number((exact.lat + dLat).toFixed(5)),
    lng: Number((exact.lng + dLng).toFixed(5)),
  };
}

export function buildRequestIntegrityHeaders(actorUid?: string): Record<string, string> {
  const nonce = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  return {
    'X-WorkLife-Client': 'android-mobile-v1',
    'X-WorkLife-Nonce': nonce,
    ...(actorUid ? { 'X-WorkLife-Actor': actorUid } : {}),
  };
}

export function generateUnique8DigitIdCode(): string {
  const existing = storageGet<string[]>(USED_ID_CODES_KEY, []);
  const existingSet = new Set<string>(Array.isArray(existing) ? existing : []);

  let candidate = '';
  for (let attempt = 0; attempt < 100; attempt += 1) {
    let num: number;
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
      const buf = new Uint32Array(1);
      crypto.getRandomValues(buf);
      num = 10000000 + (buf[0] % 90000000);
    } else {
      num = 10000000 + Math.floor(Math.random() * 90000000);
    }
    const str = String(num);
    if (!existingSet.has(str)) {
      candidate = str;
      break;
    }
  }
  if (!candidate) {
    candidate = String(10000000 + (Date.now() % 90000000));
  }

  existingSet.add(candidate);
  storageSet(USED_ID_CODES_KEY, Array.from(existingSet));
  return candidate;
}

export function generateSalt(bytes = 12): string {
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const arr = new Uint8Array(bytes);
    crypto.getRandomValues(arr);
    return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('');
  }
  return `${Date.now().toString(16)}${Math.random().toString(16).slice(2, 10)}`;
}

function fallbackDigestHex(input: string): string {
  // Deterministic 256-bit mixing fallback when SubtleCrypto is unavailable (e.g. non-HTTPS local WebView)
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  let h3 = 0x85ebca6b;
  let h4 = 0xc2b2ae35;
  for (let i = 0; i < input.length; i += 1) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ (ch + i), 0x85ebca6b) >>> 0;
    h3 = Math.imul(h3 ^ (ch * 31), 0xc2b2ae35) >>> 0;
    h4 = Math.imul(h4 ^ (ch + 17), 0x27d4eb2f) >>> 0;
  }
  return [h1, h2, h3, h4].map((v) => v.toString(16).padStart(8, '0')).join('');
}

export async function hashPassword(password: string, salt: string): Promise<string> {
  const payload = `${salt}:${password}`;
  if (typeof crypto !== 'undefined' && crypto.subtle && typeof TextEncoder !== 'undefined') {
    try {
      const encoded = new TextEncoder().encode(payload);
      const digest = await crypto.subtle.digest('SHA-256', encoded);
      return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
    } catch {
      // Fallback below
    }
  }
  return fallbackDigestHex(payload);
}

/**
 * Validates a 16-19 digit payment card number using the Luhn check digit algorithm.
 */
export function validateLuhnCard(rawCardNumber: string): boolean {
  const digits = rawCardNumber.replace(/\D/g, '');
  if (digits.length < 16 || digits.length > 19) return false;
  if (/^(\d)\1+$/.test(digits)) return false;
  let sum = 0;
  let shouldDouble = false;
  for (let i = digits.length - 1; i >= 0; i -= 1) {
    let digit = Number(digits[i]);
    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    shouldDouble = !shouldDouble;
  }
  return sum % 10 === 0;
}

/**
 * Allows only safe HTTPS URLs or raster image data URIs (blocks data:image/svg+xml & javascript:).
 */
export function isSafeImageUrl(url: string | undefined): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (/^https:\/\//i.test(trimmed)) return true;
  if (/^data:image\/(jpeg|jpg|png|webp);base64,[a-zA-Z0-9+/=]+$/i.test(trimmed)) {
    return true;
  }
  return false;
}

export function deterministicShortHash(input: string): string {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36);
}

/**
 * Returns true if the stored credential is already a scoped SHA-256 digest.
 */
export function isHashedSecret(value: string | undefined): boolean {
  return typeof value === 'string' && value.startsWith('sha256$') && value.length === 71;
}

/**
 * Computes a deterministic, scope-salted SHA-256 digest for internal account credentials
 * so plaintext passwords never need to live in client bundles or localStorage.
 */
export function hashScopedSecret(scope: string, secret: string): string {
  const normalizedScope = scope.trim().toLowerCase();
  const normalizedSecret = secret.trim();
  return `sha256$${sha256Hex(`wl_sec_v1:${normalizedScope}:${normalizedSecret}`)}`;
}

/**
 * Verifies a candidate secret against either a scoped SHA-256 digest or a legacy plaintext entry.
 */
export function verifyScopedSecret(scope: string, candidate: string, stored: string): boolean {
  if (!stored) return false;
  if (isHashedSecret(stored)) {
    return hashScopedSecret(scope, candidate) === stored;
  }
  return candidate.trim() === stored.trim();
}
