import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import {
  getActiveCountry,
  type Coordinates,
  type PortalId,
  type SubscriptionTierId,
} from '../../core/countryConfig.ts';
import {
  deterministicShortHash,
  generateSalt,
  generateUnique8DigitIdCode,
  hashPassword,
  isSafeImageUrl,
  maskPhoneNumber,
  recordAuditEvent,
  sanitizeText,
  verifyScopedSecret,
  type IsolatedPrivateInfo,
  type PublicUserAccount,
} from '../../core/security.ts';
import { storageGet, storageRemove, storageSet } from '../../core/storage.ts';
import {
  findStaffAccountByLogin,
  getActiveBlockingSanctionForUser,
  isUserSuspendedByAdmin,
  loadAdminConfig,
  recoverSelfLockedAdminAccount,
  touchStaffLastLogin,
  touchSubAdminLastLogin,
  updateCourierProfileSession,
  upsertRegisteredMarketStore,
} from '../../services/worklifeStore.ts';
import {
  buildLocalAvatarSvgDataUri,
  buildLocalVehicleSvgDataUri,
} from '../../shared/utils/avatarFallback.ts';

import {
  formatMarketCategoriesSummary,
  sanitizeStringSelection,
} from '../../core/registrationCatalogs.ts';
import {
  evaluatePasswordRules,
  extractPhoneDigitsKey,
  getPasswordValidationError,
} from './utils/authValidation.ts';

interface StoredCredentialRecord {
  identifier: string;
  salt: string;
  passwordHash: string;
  displayName: string;
  phone: string;
  whatsappPhone?: string;
  whatsappBusinessPhone?: string;
  ownedPortals?: PortalId[];
  updatedAtIso: string;
}

export const DEMO_USER_EMAIL = 'demo.user@worklife.az';
export const DEMO_UNLOCKED_PORTALS: PortalId[] = ['employer', 'worker', 'market', 'delivery'];

export function isDemoUserIdentifier(identifier?: string | null): boolean {
  return (identifier || '').trim().toLowerCase() === DEMO_USER_EMAIL;
}

export function normalizeUserOwnedPortals(source: readonly PortalId[]): PortalId[] {
  const uniqueExtras = source.filter((p): p is PortalId => p !== 'employer');
  return Array.from(new Set<PortalId>(['employer', ...uniqueExtras])).slice(0, 2);
}

export interface PublicUserDirectoryEntry {
  uid: string;
  userIdCode: string;
  displayName: string;
  avatarUrl?: string;
  phone?: string;
  whatsappNumber?: string;
  whatsappBusinessNumber?: string;
  email?: string;
  cityAddress?: string;
  finCode?: string;
  voen?: string;
  birthDate?: string;
  gender?: 'male' | 'female' | 'other';
  workerProfession?: string;
  workerSkills?: string[];
  marketName?: string;
  marketAddress?: string;
  marketHours?: string;
  marketCoords?: Coordinates;
  marketCategories?: string[];
  activePortal: PortalId;
  ownedPortals?: PortalId[];
  accountType?: string;
  accountStatus?: string;
  createdAtIso?: string;
  updatedAtIso: string;
  lastSeenAtIso?: string;
}

export const ONLINE_PRESENCE_KEY = 'worklife_online_presence_v1';
export const ONLINE_HEARTBEAT_TTL_MS = 90_000;

export interface OnlinePresenceRecord {
  uid: string;
  userIdCode?: string;
  displayName: string;
  avatarUrl?: string;
  email?: string;
  phone?: string;
  cityAddress?: string;
  workerProfession?: string;
  workerSkills?: string[];
  marketName?: string;
  marketAddress?: string;
  marketHours?: string;
  marketCoords?: Coordinates;
  marketCategories?: string[];
  activePortal: PortalId;
  ownedPortals?: PortalId[];
  accountType?: string;
  online: boolean;
  lastSeenAtMs: number;
}

const MANAGEMENT_NAMES = new Set(['*admin*', '*superadmin*', 'admin', 'super admin', 'superadmin']);
const MANAGEMENT_EMAILS = new Set(['admin@worklife.az', 'superadmin@worklife.az']);

export function isManagementDirectoryEntry(entry: {
  uid?: string;
  displayName?: string;
  email?: string;
  accountType?: string;
}): boolean {
  const acctType = (entry.accountType || '').trim().toLowerCase();
  if (acctType === 'admin' || acctType === 'super_admin' || acctType === 'staff') return true;
  const name = (entry.displayName || '').trim().toLowerCase();
  if (MANAGEMENT_NAMES.has(name)) return true;
  const email = (entry.email || '').trim().toLowerCase();
  if (MANAGEMENT_EMAILS.has(email)) return true;
  const uid = (entry.uid || '').trim().toLowerCase();
  if (
    uid === 'usr_admin' ||
    uid === 'usr_super' ||
    uid.startsWith('subadmin_') ||
    uid.startsWith('staff_')
  ) {
    return true;
  }
  return false;
}

function getDeletedSanctionUidSet(): Set<string> {
  const raw = storageGet<Array<{ active?: boolean; kind?: string; targetUid?: string }>>(
    'worklife_user_sanctions_v1',
    []
  );
  const deleted = new Set<string>();
  if (!Array.isArray(raw)) return deleted;
  for (const s of raw) {
    if (s && s.active && s.kind === 'deleted' && typeof s.targetUid === 'string') {
      deleted.add(s.targetUid);
    }
  }
  return deleted;
}

const CREDENTIALS_KEY = 'worklife_credentials_v1';
const BIOMETRIC_ENROLLED_KEY = 'worklife_biometric_enrolled_user_v1';
export const USER_DIRECTORY_KEY = 'worklife_user_directory_v1';
const ALL_5_PORTALS: PortalId[] = ['employer', 'worker', 'market', 'delivery', 'company'];

function separatePhoneAndEmail(rawPhone: string, rawEmail: string): {
  phone: string;
  email: string;
} {
  let cleanPhone = (rawPhone || '').trim();
  let cleanEmail = (rawEmail || '').trim().toLowerCase();

  if (cleanPhone.includes('@')) {
    if (!cleanEmail) cleanEmail = cleanPhone.toLowerCase();
    cleanPhone = '';
  }
  if (cleanEmail && !cleanEmail.includes('@')) {
    const digits = cleanEmail.replace(/\D/g, '');
    if (!cleanPhone && digits.length >= 7) {
      cleanPhone = cleanEmail;
    }
    cleanEmail = '';
  }

  return { phone: cleanPhone, email: cleanEmail };
}

export function loadRegisteredUserDirectory(): PublicUserDirectoryEntry[] {
  const list = storageGet<unknown>(USER_DIRECTORY_KEY, []);
  if (!Array.isArray(list)) return [];
  const deletedUids = getDeletedSanctionUidSet();
  return (list as PublicUserDirectoryEntry[]).filter(
    (u) =>
      Boolean(u && typeof u.uid === 'string' && typeof u.displayName === 'string') &&
      !isManagementDirectoryEntry(u) &&
      u.accountStatus !== 'deleted' &&
      !deletedUids.has(u.uid)
  );
}

export function loadOnlinePresenceMap(): Record<string, OnlinePresenceRecord> {
  const raw = storageGet<unknown>(ONLINE_PRESENCE_KEY, {});
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const deletedUids = getDeletedSanctionUidSet();
  const result: Record<string, OnlinePresenceRecord> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (!v || typeof v !== 'object') continue;
    const rec = v as OnlinePresenceRecord;
    const uid = rec.uid || k;
    if (!uid || deletedUids.has(uid) || isManagementDirectoryEntry(rec)) continue;
    result[uid] = { ...rec, uid };
  }
  return result;
}

export function isUserCurrentlyOnline(
  uid: string,
  presenceMap: Record<string, OnlinePresenceRecord>,
  entry?: PublicUserDirectoryEntry,
  nowMs = Date.now()
): boolean {
  const rec = presenceMap[uid];
  if (rec) {
    if (rec.online === false) return false;
    return nowMs - rec.lastSeenAtMs <= ONLINE_HEARTBEAT_TTL_MS;
  }
  if (entry?.lastSeenAtIso) {
    const ts = Date.parse(entry.lastSeenAtIso);
    if (Number.isFinite(ts)) {
      return nowMs - ts <= ONLINE_HEARTBEAT_TTL_MS;
    }
  }
  return false;
}

export function upsertUserDirectoryEntry(entry: PublicUserDirectoryEntry): void {
  const existing = loadRegisteredUserDirectory();
  if (isManagementDirectoryEntry(entry)) {
    if (existing.some((u) => u.uid === entry.uid)) {
      storageSet(
        USER_DIRECTORY_KEY,
        existing.filter((u) => u.uid !== entry.uid)
      );
    }
    return;
  }
  const prev = existing.find((u) => u.uid === entry.uid);
  const merged: PublicUserDirectoryEntry = prev
    ? {
        ...prev,
        ...entry,
        avatarUrl: entry.avatarUrl || prev.avatarUrl,
        createdAtIso: prev.createdAtIso || entry.createdAtIso,
        lastSeenAtIso: entry.lastSeenAtIso || prev.lastSeenAtIso,
      }
    : entry;
  const list = existing.filter((u) => u.uid !== entry.uid);
  storageSet(USER_DIRECTORY_KEY, [merged, ...list.slice(0, 499)]);
}

function removeUserDirectoryEntry(uid: string): void {
  const list = loadRegisteredUserDirectory().filter((u) => u.uid !== uid);
  storageSet(USER_DIRECTORY_KEY, list);
  const presence = loadOnlinePresenceMap();
  if (presence[uid]) {
    const nextPresence = { ...presence };
    delete nextPresence[uid];
    storageSet(ONLINE_PRESENCE_KEY, nextPresence);
  }
}

export function publishUserPresence(
  acct: PublicUserAccount | null,
  priv: IsolatedPrivateInfo | null,
  online: boolean
): void {
  if (!acct) return;
  if (
    isManagementDirectoryEntry({
      uid: acct.uid,
      displayName: acct.displayName,
      email: priv?.email,
      accountType: acct.accountType,
    })
  ) {
    return;
  }
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const map = loadOnlinePresenceMap();
  map[acct.uid] = {
    uid: acct.uid,
    userIdCode: acct.userIdCode ?? '',
    displayName: acct.displayName,
    avatarUrl: acct.avatarUrl || undefined,
    email: priv?.email || undefined,
    phone: priv?.phoneNumber || undefined,
    cityAddress: acct.cityAddress || undefined,
    workerProfession: acct.workerProfession || undefined,
    workerSkills: acct.workerSkills && acct.workerSkills.length > 0 ? acct.workerSkills : undefined,
    marketName: acct.marketName || undefined,
    marketAddress: acct.marketAddress || undefined,
    marketHours: acct.marketHours || undefined,
    marketCoords: acct.marketCoords || undefined,
    marketCategories:
      acct.marketCategories && acct.marketCategories.length > 0 ? acct.marketCategories : undefined,
    activePortal: acct.activePortal as PortalId,
    ownedPortals: acct.ownedPortals as PortalId[],
    accountType: acct.accountType,
    online,
    lastSeenAtMs: nowMs,
  };
  storageSet(ONLINE_PRESENCE_KEY, map);

  if (online) {
    upsertUserDirectoryEntry({
      uid: acct.uid,
      userIdCode: acct.userIdCode ?? '',
      displayName: acct.displayName,
      avatarUrl: acct.avatarUrl || undefined,
      phone: priv?.phoneNumber || undefined,
      whatsappNumber: priv?.whatsappNumber || undefined,
      whatsappBusinessNumber: priv?.whatsappBusinessNumber || undefined,
      email: priv?.email || undefined,
      cityAddress: acct.cityAddress || undefined,
      finCode: acct.finCode || undefined,
      voen: acct.voen || undefined,
      birthDate: acct.birthDate || undefined,
      gender: acct.gender,
      workerProfession: acct.workerProfession || undefined,
      workerSkills: acct.workerSkills && acct.workerSkills.length > 0 ? acct.workerSkills : undefined,
      marketName: acct.marketName || undefined,
      marketAddress: acct.marketAddress || undefined,
      marketHours: acct.marketHours || undefined,
      marketCoords: acct.marketCoords || undefined,
      marketCategories:
        acct.marketCategories && acct.marketCategories.length > 0
          ? acct.marketCategories
          : undefined,
      activePortal: acct.activePortal as PortalId,
      ownedPortals: acct.ownedPortals as PortalId[],
      accountType: acct.accountType,
      accountStatus: acct.accountStatus,
      createdAtIso: acct.createdAtIso,
      updatedAtIso: nowIso,
      lastSeenAtIso: nowIso,
    });
  }
}

export interface AuthContextValue {
  account: PublicUserAccount | null;
  contactPhone: string;
  whatsappPhone: string;
  whatsappBusinessPhone: string;
  email: string;
  maskedPhone: string;
  signInWithCredentials: (params: {
    identifier: string;
    fullName?: string;
    firstName?: string;
    lastName?: string;
    phone?: string;
    whatsappPhone?: string;
    whatsappBusinessPhone?: string;
    email?: string;
    finCode?: string;
    birthDate?: string;
    gender?: 'male' | 'female' | 'other';
    voen?: string;
    cityAddress?: string;
    workerExperienceYears?: string;
    workerSkills?: string[];
    marketCategories?: string[];
    smsVerified?: boolean;
    ownedPortals?: PortalId[];
    avatarUrl?: string;
    password?: string;
    isRegister?: boolean;
    portal?: PortalId;
  }) => Promise<{ ok: boolean; error?: string; field?: string }>;
  changePassword: (
    currentPassword: string,
    newPassword: string
  ) => Promise<{ ok: boolean; error?: string }>;
  resetPasswordWithPhone: (params: {
    identifier: string;
    phone: string;
    newPassword: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  signOut: () => void;
  deleteAccount: () => void;
  setActivePortal: (portal: PortalId) => { ok: boolean; error?: string };
  toggleOwnedPortal: (portal: PortalId) => { ok: boolean; error?: string };
  setSubscriptionTier: (tier: SubscriptionTierId) => void;
  setMarketSubscriptionTier: (tier: SubscriptionTierId) => void;
  setCourierSubscriptionTier: (tier: SubscriptionTierId) => void;
  updateProfileInfo: (params: {
    displayName: string;
    phone: string;
    whatsapp?: string;
    whatsappBusiness?: string;
    email?: string;
    avatarUrl?: string;
    clearAvatar?: boolean;
    vehicleBrand?: string;
    vehicleColor?: string;
    vehiclePlate?: string;
    vehiclePhotoUrl?: string;
    marketName?: string;
    marketAddress?: string;
    marketHours?: string;
    marketCoords?: Coordinates;
    cityAddress?: string;
    workerProfession?: string;
    workerSkills?: string[];
    workerExperienceYears?: string;
    workerBio?: string;
    marketCategories?: string[];
    categoryOnboardingCompleted?: boolean;
  }) => { ok: boolean; error?: string };
}

const AuthContext = createContext<AuthContextValue | null>(null);

interface AuthProviderProps {
  instanceId?: string;
  defaultPresetPortal?: PortalId;
  defaultPresetName?: string;
  allowMultiPortalDemo?: boolean;
  children: ReactNode;
}

export function AuthProvider({
  instanceId = 'main',
  defaultPresetPortal = 'worker',
  defaultPresetName,
  allowMultiPortalDemo = false,
  children,
}: AuthProviderProps) {
  const pubKey = `worklife_public_account_${instanceId}_v3`;
  const privKey = `worklife_private_pii_vault_${instanceId}_v3`;

  const [account, setAccount] = useState<PublicUserAccount | null>(() => {
    const parsed = storageGet<PublicUserAccount | null>(pubKey, null);
    if (!parsed) return null;

    let changed = false;
    let nextAccount = parsed;

    if (!nextAccount.userIdCode || !/^\d{8}$/.test(nextAccount.userIdCode)) {
      nextAccount = {
        ...nextAccount,
        userIdCode: generateUnique8DigitIdCode(),
      };
      changed = true;
    }

    const isMgmt =
      nextAccount.accountType === 'admin' ||
      nextAccount.accountType === 'super_admin' ||
      nextAccount.accountType === 'staff';
    const storedPriv = storageGet<IsolatedPrivateInfo | null>(privKey, null);
    const isDemoAcct = isDemoUserIdentifier(storedPriv?.email);
    if (!isMgmt) {
      const currentOwned: PortalId[] = Array.isArray(nextAccount.ownedPortals)
        ? (nextAccount.ownedPortals as PortalId[])
        : [((nextAccount.activePortal as PortalId) || 'employer')];
      const normalizedOwned = isDemoAcct
        ? [...DEMO_UNLOCKED_PORTALS]
        : allowMultiPortalDemo
          ? Array.from(new Set<PortalId>(['employer', ...currentOwned]))
          : normalizeUserOwnedPortals(currentOwned);
      const nextActive = normalizedOwned.includes(nextAccount.activePortal as PortalId)
        ? nextAccount.activePortal
        : 'employer';
      if (
        JSON.stringify(normalizedOwned) !== JSON.stringify(currentOwned) ||
        nextActive !== nextAccount.activePortal
      ) {
        nextAccount = {
          ...nextAccount,
          ownedPortals: normalizedOwned,
          activePortal: nextActive,
        };
        changed = true;
      }
    }

    if (changed) {
      storageSet(pubKey, nextAccount);
    }
    return nextAccount;
  });

  const [privateInfo, setPrivateInfo] = useState<IsolatedPrivateInfo | null>(() => {
    if (!storageGet<PublicUserAccount | null>(pubKey, null)) {
      return null;
    }
    const stored = storageGet<IsolatedPrivateInfo | null>(privKey, null);
    if (!stored) return null;
    const cleaned = separatePhoneAndEmail(stored.phoneNumber ?? '', stored.email ?? '');
    const waClean = (stored.whatsappNumber ?? '').includes('@') ? '' : (stored.whatsappNumber ?? '');
    if (cleaned.phone !== (stored.phoneNumber ?? '') || cleaned.email !== (stored.email ?? '')) {
      const normalized = { ...stored, phoneNumber: cleaned.phone, whatsappNumber: waClean, email: cleaned.email };
      storageSet(privKey, normalized);
      return normalized;
    }
    return stored;
  });

  const contactPhone = privateInfo?.phoneNumber ?? '';
  const whatsappPhone = privateInfo?.whatsappNumber ?? '';
  const whatsappBusinessPhone = privateInfo?.whatsappBusinessNumber ?? '';
  const email = privateInfo?.email ?? '';
  const maskedPhone = contactPhone ? maskPhoneNumber(contactPhone) : '';

  const persistAccount = useCallback(
    (next: PublicUserAccount): { ok: boolean; error?: string } => {
      const res = storageSet(pubKey, next);
      if (!res.ok) {
        return {
          ok: false,
          error: res.quotaExceeded
            ? 'Cihaz yaddaşı doludur. Daha kiçik şəkil seçin.'
            : 'Məlumat yadda saxlanılmadı.',
        };
      }
      setAccount(next);
      return { ok: true };
    },
    [pubKey]
  );

  const signInWithCredentials = useCallback(
    async ({
      identifier,
      fullName,
      firstName,
      lastName,
      phone,
      whatsappPhone,
      whatsappBusinessPhone,
      email: emailOverride,
      finCode,
      birthDate,
      gender,
      voen,
      cityAddress,
      workerExperienceYears,
      workerSkills,
      marketCategories,
      smsVerified,
      ownedPortals: requestedOwnedPortals,
      avatarUrl,
      password,
      isRegister,
      portal,
    }: {
      identifier: string;
      fullName?: string;
      firstName?: string;
      lastName?: string;
      phone?: string;
      whatsappPhone?: string;
      whatsappBusinessPhone?: string;
      email?: string;
      finCode?: string;
      birthDate?: string;
      gender?: 'male' | 'female' | 'other';
      voen?: string;
      cityAddress?: string;
      workerExperienceYears?: string;
      workerSkills?: string[];
      marketCategories?: string[];
      smsVerified?: boolean;
      ownedPortals?: PortalId[];
      avatarUrl?: string;
      password?: string;
      isRegister?: boolean;
      portal?: PortalId;
    }): Promise<{ ok: boolean; error?: string; field?: string }> => {
      const country = getActiveCountry('AZ');
      const cleanIdentifier = sanitizeText(identifier, 100).toLowerCase();
      const combinedName =
        fullName || [firstName, lastName].filter(Boolean).join(' ').trim();
      const cleanName = sanitizeText(combinedName, 60);
      const rawPhoneInput = sanitizeText(phone || '', 30);
      const cleanWhatsapp = sanitizeText(whatsappPhone || '', 30);
      const cleanWhatsappBusiness = sanitizeText(whatsappBusinessPhone || '', 30);
      const rawEmailInput = sanitizeText(
        emailOverride || (cleanIdentifier.includes('@') ? cleanIdentifier : ''),
        100
      ).toLowerCase();
      const { phone: cleanPhone, email: resolvedEmail } = separatePhoneAndEmail(
        rawPhoneInput,
        rawEmailInput
      );

      // Dedicated Management Credentials (verified via scoped SHA-256 digests — no plaintext secrets in bundle)
      const MGMT_SECRET_DIGESTS: Record<string, string> = {
        '*admin*': 'sha256$06a38d80a01163b98ad2c58730dc864befd9f531de0f9995a91b2ddfb0ac0a47',
        '*superadmin*': 'sha256$19ece7ac2c418bac3eceb25eacfb23a86197b894eb0cf27fc2801c66e9180955',
      };
      const matchedSubAdmin = loadAdminConfig().subAdmins.find(
        (sa) => sa.login === cleanIdentifier
      );
      const matchedStaff =
        !matchedSubAdmin && cleanIdentifier !== '*admin*' && cleanIdentifier !== '*superadmin*'
          ? findStaffAccountByLogin(cleanIdentifier)
          : null;
      const cleanSecret = (password ?? '').trim();
      if (matchedSubAdmin) {
        if (matchedSubAdmin.status === 'suspended') {
          return { ok: false, error: 'Bu admin hesabı Super Admin tərəfindən dayandırılıb.' };
        }
        if (matchedSubAdmin.status === 'banned') {
          return {
            ok: false,
            error: `Bu admin hesabı ban edilib (${matchedSubAdmin.banDurationLabel || 'Məhdud'}): ${matchedSubAdmin.banReason || 'Super Admin qərarı'}`,
          };
        }
        if (!verifyScopedSecret(matchedSubAdmin.login, cleanSecret, matchedSubAdmin.password)) {
          return { ok: false, error: 'İdarə heyəti loqini və ya parol yanlışdır.' };
        }
        touchSubAdminLastLogin(matchedSubAdmin.id);
      } else if (cleanIdentifier === '*admin*' || cleanIdentifier === '*superadmin*') {
        if (!verifyScopedSecret(cleanIdentifier, cleanSecret, MGMT_SECRET_DIGESTS[cleanIdentifier])) {
          return { ok: false, error: 'İdarə heyəti loqini və ya parol yanlışdır.' };
        }
      } else if (matchedStaff) {
        if (matchedStaff.status === 'suspended') {
          return { ok: false, error: 'Bu vəzifə hesabı İdarə Heyəti tərəfindən dayandırılıb.' };
        }
        if (!verifyScopedSecret(matchedStaff.login, cleanSecret, matchedStaff.password)) {
          return { ok: false, error: 'Vəzifə loqini və ya parol yanlışdır.' };
        }
        touchStaffLastLogin(matchedStaff.id);
      } else if (!isRegister && cleanIdentifier.startsWith('*') && cleanIdentifier.endsWith('*')) {
        return {
          ok: false,
          error: 'Bu vəzifə loqini tapılmadı. Zəhmət olmasa düzgün loqini daxil edin.',
        };
      }

      let matchedCred: StoredCredentialRecord | undefined;
      if (
        password !== undefined &&
        !matchedSubAdmin &&
        !matchedStaff &&
        cleanIdentifier !== '*admin*' &&
        cleanIdentifier !== '*superadmin*'
      ) {
        const registry = storageGet<Record<string, StoredCredentialRecord>>(CREDENTIALS_KEY, {});
        const existingCred = registry[cleanIdentifier];

        if (isRegister) {
          if (!cleanIdentifier) {
            return {
              ok: false,
              field: 'identifier',
              error: 'Zəhmət olmasa elektron poçt ünvanını daxil edin.',
            };
          }
          if (existingCred) {
            return {
              ok: false,
              field: 'identifier',
              error: 'Bu elektron poçt artıq qeydiyyatdan keçirilib.',
            };
          }
          const pwdErr = getPasswordValidationError(password);
          if (pwdErr) {
            return { ok: false, field: 'password', error: pwdErr };
          }
          const takenKeys = new Set<string>();
          for (const [credKey, rec] of Object.entries(registry)) {
            if (credKey.toLowerCase() === cleanIdentifier) continue;
            for (const cand of [rec.phone, rec.whatsappPhone, rec.whatsappBusinessPhone]) {
              const normKey = extractPhoneDigitsKey(cand);
              if (normKey) takenKeys.add(normKey);
            }
          }
          for (const dirEntry of loadRegisteredUserDirectory()) {
            for (const cand of [
              dirEntry.phone,
              dirEntry.whatsappNumber,
              dirEntry.whatsappBusinessNumber,
            ]) {
              const normKey = extractPhoneDigitsKey(cand);
              if (normKey) takenKeys.add(normKey);
            }
          }
          const regPhoneKey = extractPhoneDigitsKey(cleanPhone);
          if (regPhoneKey && takenKeys.has(regPhoneKey)) {
            return {
              ok: false,
              field: 'phone',
              error: 'Bu mobil nömrə sistemdə artıq başqa hesabda qeydiyyatdadır.',
            };
          }
          const waKey = extractPhoneDigitsKey(cleanWhatsapp);
          if (waKey && takenKeys.has(waKey)) {
            return {
              ok: false,
              field: 'whatsapp',
              error: 'Bu WhatsApp nömrəsi sistemdə artıq başqa hesabda qeydiyyatdadır.',
            };
          }
          const waBizKey = extractPhoneDigitsKey(cleanWhatsappBusiness);
          if (waBizKey && takenKeys.has(waBizKey)) {
            return {
              ok: false,
              field: 'whatsappBusiness',
              error: 'Bu WhatsApp Business nömrəsi sistemdə artıq başqa hesabda qeydiyyatdadır.',
            };
          }

          const salt = generateSalt();
          const passwordHash = await hashPassword(password, salt);
          const requestedNorm =
            requestedOwnedPortals && requestedOwnedPortals.length > 0
              ? normalizeUserOwnedPortals(requestedOwnedPortals)
              : normalizeUserOwnedPortals([portal || defaultPresetPortal]);
          registry[cleanIdentifier] = {
            identifier: cleanIdentifier,
            salt,
            passwordHash,
            displayName: cleanName || cleanIdentifier.split('@')[0] || 'WorkLife İstifadəçi',
            phone: cleanPhone,
            whatsappPhone: cleanWhatsapp || undefined,
            whatsappBusinessPhone: cleanWhatsappBusiness || undefined,
            ownedPortals: requestedNorm,
            updatedAtIso: new Date().toISOString(),
          };
          storageSet(CREDENTIALS_KEY, registry);
          matchedCred = registry[cleanIdentifier];
        } else if (existingCred) {
          const candidateHash = await hashPassword(password, existingCred.salt);
          if (candidateHash !== existingCred.passwordHash) {
            return { ok: false, error: 'Elektron poçt və ya parol yanlışdır.' };
          }
          matchedCred = existingCred;
        }
      }

      const derivedName =
        cleanName ||
        matchedCred?.displayName ||
        defaultPresetName ||
        (cleanIdentifier.includes('@')
          ? cleanIdentifier
              .split('@')[0]
              .replace(/[._-]+/g, ' ')
              .replace(/\b\w/g, (c) => c.toUpperCase())
          : cleanIdentifier) ||
        'İstifadəçi';
      const effectivePhone = cleanPhone || matchedCred?.phone || '';

      const uidSuffix = deterministicShortHash(`${instanceId}:${cleanIdentifier || derivedName}`);
      const uid = matchedStaff ? `staff_${matchedStaff.id}` : `usr_${instanceId}_${uidSuffix}`;
      const digits = cleanPhone.replace(/\D/g, '');
      const initialPortal: PortalId = portal || defaultPresetPortal;
      const initialTier: SubscriptionTierId = allowMultiPortalDemo ? 'ultra' : 'standart';
      const resolvedAccountType =
        cleanIdentifier === 'superadmin@worklife.az' || cleanIdentifier === '*superadmin*'
          ? 'super_admin'
          : cleanIdentifier === 'admin@worklife.az' ||
              cleanIdentifier === '*admin*' ||
              Boolean(matchedSubAdmin)
            ? 'admin'
            : matchedStaff
              ? 'staff'
              : initialPortal === 'company'
                ? 'company'
                : 'individual';

      if (resolvedAccountType === 'admin' && !matchedSubAdmin) {
        recoverSelfLockedAdminAccount(uid);
      }

      const existing = storageGet<PublicUserAccount | null>(pubKey, null);
      const existingPriv = storageGet<IsolatedPrivateInfo | null>(privKey, null);
      const isDemoUser =
        isDemoUserIdentifier(identifier) || isDemoUserIdentifier(existingPriv?.email);

      if (resolvedAccountType !== 'super_admin' && resolvedAccountType !== 'staff' && !isDemoUser) {
        const activeSanction = getActiveBlockingSanctionForUser(uid);
        if (activeSanction) {
          return {
            ok: false,
            error: `Hesabınız məhdudlaşdırılıb (${activeSanction.durationLabel}): ${activeSanction.reason}`,
          };
        }
        if (isUserSuspendedByAdmin(uid)) {
          return { ok: false, error: 'Hesabınız İdarə Heyəti tərəfindən müvəqqəti bloklanıb.' };
        }
      }

      const isManagement =
        resolvedAccountType === 'admin' ||
        resolvedAccountType === 'super_admin' ||
        resolvedAccountType === 'staff';
      const sourceOwned: PortalId[] =
        requestedOwnedPortals && requestedOwnedPortals.length > 0
          ? requestedOwnedPortals
          : matchedCred?.ownedPortals && matchedCred.ownedPortals.length > 0
            ? matchedCred.ownedPortals
            : existing?.uid === uid && Array.isArray(existing.ownedPortals) && existing.ownedPortals.length > 0
              ? (existing.ownedPortals as PortalId[])
              : [initialPortal];

      const initialOwned: PortalId[] = isManagement
        ? [...ALL_5_PORTALS]
        : isDemoUser
          ? [...DEMO_UNLOCKED_PORTALS]
          : allowMultiPortalDemo && !(requestedOwnedPortals && requestedOwnedPortals.length > 0)
            ? [...ALL_5_PORTALS]
            : normalizeUserOwnedPortals(sourceOwned);

      const resolvedActivePortal: PortalId = initialOwned.includes(initialPortal)
        ? initialPortal
        : initialOwned[initialOwned.length - 1] ?? 'employer';

      const userIdCode =
        existing?.uid === uid && existing?.userIdCode && /^\d{8}$/.test(existing.userIdCode)
          ? existing.userIdCode
          : generateUnique8DigitIdCode();

      const resolvedAvatar =
        avatarUrl && isSafeImageUrl(avatarUrl)
          ? avatarUrl
          : existing?.uid === uid && existing.avatarUrl
            ? existing.avatarUrl
            : buildLocalAvatarSvgDataUri(derivedName);

      const nextAccount: PublicUserAccount = {
        uid,
        userIdCode,
        displayName: matchedStaff?.fullName || matchedSubAdmin?.displayName || derivedName,
        firstName: firstName ? sanitizeText(firstName, 40) : existing?.firstName,
        lastName: lastName ? sanitizeText(lastName, 40) : existing?.lastName,
        finCode: finCode ? sanitizeText(finCode, 12).toUpperCase() : existing?.finCode,
        birthDate: birthDate ? sanitizeText(birthDate, 20) : existing?.birthDate,
        gender: gender ?? existing?.gender,
        voen: voen ? sanitizeText(voen, 20) : existing?.voen,
        smsVerified: smsVerified ?? existing?.smsVerified ?? false,
        avatarUrl: resolvedAvatar,
        vehicleBrand: existing?.uid === uid ? existing.vehicleBrand || '' : '',
        vehicleColor: existing?.uid === uid ? existing.vehicleColor || '' : '',
        vehiclePlate: existing?.uid === uid ? existing.vehiclePlate || '' : '',
        vehiclePhotoUrl:
          existing?.uid === uid && existing.vehiclePhotoUrl
            ? existing.vehiclePhotoUrl
            : buildLocalVehicleSvgDataUri('WL'),
        cityAddress:
          cityAddress !== undefined
            ? sanitizeText(cityAddress, 180)
            : existing?.uid === uid
              ? existing.cityAddress
              : undefined,
        workerProfession: existing?.uid === uid ? existing.workerProfession : undefined,
        workerSkills:
          workerSkills !== undefined
            ? sanitizeStringSelection(workerSkills)
            : existing?.uid === uid
              ? existing.workerSkills
              : undefined,
        workerExperienceYears:
          workerExperienceYears !== undefined
            ? sanitizeText(workerExperienceYears, 24)
            : existing?.uid === uid
              ? existing.workerExperienceYears
              : undefined,
        workerBio: existing?.uid === uid ? existing.workerBio : undefined,
        marketCategories:
          marketCategories !== undefined
            ? sanitizeStringSelection(marketCategories)
            : existing?.uid === uid
              ? existing.marketCategories
              : undefined,
        categoryOnboardingCompleted: isRegister
          ? false
          : existing?.uid === uid
            ? (existing.categoryOnboardingCompleted ?? true)
            : true,
        accountType: resolvedAccountType,
        subAdminId: matchedSubAdmin?.id,
        staffAccountId: matchedStaff?.id,
        staffRoleId: matchedStaff?.roleId,
        accountStatus: 'active',
        verified: true,
        rating: existing?.uid === uid ? existing.rating : 0,
        completedJobs: existing?.uid === uid ? existing.completedJobs : 0,
        activePortal: resolvedActivePortal,
        ownedPortals: initialOwned,
        roleProfilesSyncedAtIso: new Date().toISOString(),
        subscriptionTier: existing?.subscriptionTier ?? initialTier,
        marketSubscriptionTier: existing?.marketSubscriptionTier ?? 'standart',
        courierSubscriptionTier: existing?.courierSubscriptionTier ?? 'standart',
        countryCode: country.code,
        createdAtIso: existing?.createdAtIso ?? new Date().toISOString(),
      };

      const prevPriv = storageGet<IsolatedPrivateInfo | null>(privKey, null);
      const nextPriv: IsolatedPrivateInfo = {
        uid,
        phoneNumber: effectivePhone || (prevPriv?.uid === uid ? prevPriv.phoneNumber : ''),
        whatsappNumber:
          cleanWhatsapp || (prevPriv?.uid === uid ? prevPriv.whatsappNumber ?? '' : ''),
        whatsappBusinessNumber:
          cleanWhatsappBusiness ||
          (prevPriv?.uid === uid ? prevPriv.whatsappBusinessNumber ?? '' : ''),
        email: resolvedEmail || (prevPriv?.uid === uid ? prevPriv.email ?? '' : ''),
        maskedProxyCode: `WL-USR-${digits.slice(-4) || userIdCode.slice(-4)}`,
        updatedAtIso: new Date().toISOString(),
      };

      const saved = persistAccount(nextAccount);
      if (!saved.ok) return saved;
      storageSet(privKey, nextPriv);
      setPrivateInfo(nextPriv);
      storageSet(BIOMETRIC_ENROLLED_KEY, {
        identifier: cleanIdentifier || resolvedEmail || effectivePhone,
        fullName: derivedName,
        phone: effectivePhone,
        portal: initialPortal,
        updatedAtIso: new Date().toISOString(),
      });

      upsertUserDirectoryEntry({
        uid: nextAccount.uid,
        userIdCode: nextAccount.userIdCode ?? '',
        displayName: nextAccount.displayName,
        avatarUrl: nextAccount.avatarUrl || undefined,
        phone: nextPriv.phoneNumber || undefined,
        whatsappNumber: nextPriv.whatsappNumber || undefined,
        whatsappBusinessNumber: nextPriv.whatsappBusinessNumber || undefined,
        email: nextPriv.email || undefined,
        cityAddress: nextAccount.cityAddress || undefined,
        finCode: nextAccount.finCode || undefined,
        voen: nextAccount.voen || undefined,
        birthDate: nextAccount.birthDate || undefined,
        gender: nextAccount.gender,
        workerProfession: nextAccount.workerProfession || undefined,
        workerSkills:
          nextAccount.workerSkills && nextAccount.workerSkills.length > 0
            ? nextAccount.workerSkills
            : undefined,
        marketName: nextAccount.marketName || undefined,
        marketAddress: nextAccount.marketAddress || undefined,
        marketHours: nextAccount.marketHours || undefined,
        marketCoords: nextAccount.marketCoords || undefined,
        marketCategories:
          nextAccount.marketCategories && nextAccount.marketCategories.length > 0
            ? nextAccount.marketCategories
            : undefined,
        activePortal: nextAccount.activePortal as PortalId,
        ownedPortals: nextAccount.ownedPortals as PortalId[],
        accountType: nextAccount.accountType,
        accountStatus: nextAccount.accountStatus,
        createdAtIso: nextAccount.createdAtIso,
        updatedAtIso: new Date().toISOString(),
        lastSeenAtIso: new Date().toISOString(),
      });
      publishUserPresence(nextAccount, nextPriv, true);

      if (
        (nextAccount.activePortal === 'market' ||
          (nextAccount.ownedPortals ?? []).includes('market')) &&
        !nextAccount.uid.startsWith('demo_') &&
        nextAccount.accountType !== 'admin' &&
        nextAccount.accountType !== 'super_admin' &&
        nextAccount.accountType !== 'staff'
      ) {
        upsertRegisteredMarketStore({
          ownerUid: nextAccount.uid,
          name: nextAccount.marketName || nextAccount.displayName,
          address: nextAccount.marketAddress || nextAccount.cityAddress || 'Bakı, Azərbaycan',
          coords: nextAccount.marketCoords,
          categories: nextAccount.marketCategories,
          specialtyAz:
            formatMarketCategoriesSummary(nextAccount.marketCategories) ||
            'Qeydiyyatdan keçmiş market',
          phone: nextPriv.phoneNumber || undefined,
          whatsapp: nextPriv.whatsappBusinessNumber || nextPriv.whatsappNumber || nextPriv.phoneNumber || undefined,
          workHours: nextAccount.marketHours,
        });
      }

      recordAuditEvent({
        actorUid: uid,
        action: 'AUTH_LOGIN',
        targetId: uid,
        summary: `Authenticated as ${derivedName} (${initialPortal})`,
      });
      return { ok: true };
    },
    [allowMultiPortalDemo, defaultPresetName, defaultPresetPortal, instanceId, persistAccount, privKey, pubKey]
  );

  const changePassword = useCallback(
    async (
      currentPassword: string,
      newPassword: string
    ): Promise<{ ok: boolean; error?: string }> => {
      if (!account) return { ok: false, error: 'Aktiv hesab tapılmadı.' };
      if (!newPassword || newPassword.length < 4) {
        return { ok: false, error: 'Yeni şifrə ən azı 4 simvol olmalıdır.' };
      }
      const registry = storageGet<Record<string, StoredCredentialRecord>>(CREDENTIALS_KEY, {});
      const emailKey = (privateInfo?.email ?? '').trim().toLowerCase();
      const phoneDigits = (privateInfo?.phoneNumber ?? '').replace(/\D/g, '');
      const matchedKey =
        (emailKey && registry[emailKey] ? emailKey : null) ??
        Object.keys(registry).find((k) => {
          const rec = registry[k];
          return (
            (emailKey && k.toLowerCase() === emailKey) ||
            (phoneDigits && rec.phone.replace(/\D/g, '') === phoneDigits) ||
            rec.displayName.toLowerCase() === account.displayName.toLowerCase()
          );
        }) ??
        (emailKey || account.displayName.toLowerCase());

      const existing = registry[matchedKey];
      if (existing) {
        if (!currentPassword) {
          return { ok: false, error: 'Hazırkı şifrənizi daxil edin.' };
        }
        const checkHash = await hashPassword(currentPassword, existing.salt);
        if (checkHash !== existing.passwordHash) {
          return { ok: false, error: 'Hazırkı şifrə yanlışdır.' };
        }
      }

      const salt = generateSalt();
      const passwordHash = await hashPassword(newPassword, salt);
      registry[matchedKey] = {
        identifier: matchedKey,
        salt,
        passwordHash,
        displayName: account.displayName,
        phone: privateInfo?.phoneNumber ?? existing?.phone ?? '',
        updatedAtIso: new Date().toISOString(),
      };
      storageSet(CREDENTIALS_KEY, registry);
      recordAuditEvent({
        actorUid: account.uid,
        action: 'PASSWORD_CHANGED',
        targetId: account.uid,
        summary: 'User updated account password',
      });
      return { ok: true };
    },
    [account, privateInfo?.email, privateInfo?.phoneNumber]
  );

  const resetPasswordWithPhone = useCallback(
    async ({
      identifier,
      phone,
      newPassword,
    }: {
      identifier: string;
      phone: string;
      newPassword: string;
    }): Promise<{ ok: boolean; error?: string }> => {
      const cleanId = sanitizeText(identifier, 100).toLowerCase();
      const cleanPhoneDigits = phone.replace(/\D/g, '');
      if (!cleanId || cleanPhoneDigits.length < 7) {
        return { ok: false, error: 'Elektron poçt və qeydiyyatlı mobil nömrəni daxil edin.' };
      }
      const pwdRules = evaluatePasswordRules(newPassword);
      if (!pwdRules.isValid) {
        return {
          ok: false,
          error:
            getPasswordValidationError(newPassword) ||
            'Yeni şifrə təhlükəsizlik tələblərinə uyğun deyil.',
        };
      }
      const registry = storageGet<Record<string, StoredCredentialRecord>>(CREDENTIALS_KEY, {});
      const existing = registry[cleanId];
      if (!existing) {
        return { ok: false, error: 'Bu elektron poçt ilə qeydiyyatlı hesab tapılmadı.' };
      }
      const storedDigits = (existing.phone ?? '').replace(/\D/g, '');
      const inputTail = cleanPhoneDigits.slice(-7);
      const storedTail = storedDigits.slice(-7);
      if (storedTail && inputTail !== storedTail) {
        return { ok: false, error: 'Daxil edilən mobil nömrə bu hesabla uyğun gəlmir.' };
      }

      const salt = generateSalt();
      const passwordHash = await hashPassword(newPassword, salt);
      registry[cleanId] = {
        ...existing,
        salt,
        passwordHash,
        updatedAtIso: new Date().toISOString(),
      };
      storageSet(CREDENTIALS_KEY, registry);
      recordAuditEvent({
        actorUid: cleanId,
        action: 'PASSWORD_RESET',
        targetId: cleanId,
        summary: 'User reset password via registered phone verification',
      });
      return { ok: true };
    },
    []
  );

  const signOut = useCallback(() => {
    publishUserPresence(account, privateInfo, false);
    storageRemove(pubKey);
    setAccount(null);
    setPrivateInfo(null);
  }, [account, privateInfo, pubKey]);

  const deleteAccount = useCallback(() => {
    const uidToRemove = account?.uid ?? instanceId;
    const phoneDigits = (privateInfo?.phoneNumber ?? '').replace(/\D/g, '');
    const emailLower = (privateInfo?.email ?? '').trim().toLowerCase();
    const creds = storageGet<Record<string, StoredCredentialRecord>>(CREDENTIALS_KEY, {});
    const remainingCreds: Record<string, StoredCredentialRecord> = {};
    for (const [k, rec] of Object.entries(creds)) {
      const recPhone = (rec.phone ?? '').replace(/\D/g, '');
      const matches =
        (emailLower && k.toLowerCase() === emailLower) ||
        (phoneDigits && recPhone === phoneDigits);
      if (!matches) {
        remainingCreds[k] = rec;
      }
    }
    storageSet(CREDENTIALS_KEY, remainingCreds);
    removeUserDirectoryEntry(uidToRemove);
    storageRemove(pubKey);
    storageRemove(privKey);
    setAccount(null);
    setPrivateInfo(null);
    recordAuditEvent({
      actorUid: uidToRemove,
      action: 'ACCOUNT_DELETED',
      targetId: uidToRemove,
      entityType: 'user_account',
      severity: 'warning',
      source: 'worklife',
      summary: 'User initiated full account and PII deletion (Play Store compliance)',
    });
  }, [account?.uid, instanceId, privateInfo?.email, privateInfo?.phoneNumber, pubKey, privKey]);

  const setActivePortal = useCallback(
    (portal: PortalId): { ok: boolean; error?: string } => {
      if (!account) return { ok: false, error: 'Hesab tapılmadı' };
      if (portal === 'company') {
        return { ok: false, error: 'Şirkətlər və obyekt bölməsi gələcəkdə mümkün olacaq.' };
      }
      const isMgmt = account.accountType === 'admin' || account.accountType === 'super_admin';
      const isDemoUser = isDemoUserIdentifier(privateInfo?.email);
      const rawOwned = Array.isArray(account.ownedPortals)
        ? (account.ownedPortals as PortalId[])
        : [account.activePortal as PortalId];
      const owned = isMgmt
        ? [...ALL_5_PORTALS]
        : isDemoUser
          ? [...DEMO_UNLOCKED_PORTALS]
          : allowMultiPortalDemo
            ? rawOwned
            : normalizeUserOwnedPortals(rawOwned);
      if (!isMgmt && !owned.includes(portal)) {
        return { ok: false, error: 'Bu bölmə hesabınızda aktiv deyil.' };
      }
      const next: PublicUserAccount = {
        ...account,
        ownedPortals: owned,
        activePortal: portal,
        roleProfilesSyncedAtIso: new Date().toISOString(),
      };
      const res = persistAccount(next);
      if (res.ok && !isMgmt) {
        publishUserPresence(next, privateInfo, true);
      }
      return res;
    },
    [account, allowMultiPortalDemo, persistAccount, privateInfo]
  );

  const toggleOwnedPortal = useCallback(
    (portal: PortalId): { ok: boolean; error?: string } => {
      if (!account) return { ok: false, error: 'Hesab tapılmadı' };
      if (portal === 'company') {
        return { ok: false, error: 'Şirkətlər və obyekt bölməsi gələcəkdə mümkün olacaq.' };
      }
      const isMgmt = account.accountType === 'admin' || account.accountType === 'super_admin';
      const currentOwned = (account.ownedPortals ?? [account.activePortal]) as PortalId[];
      const alreadyOwned = currentOwned.includes(portal);

      if (alreadyOwned) {
        if (!isMgmt && portal === 'employer') {
          return {
            ok: false,
            error: 'İşsahibi bölməsi bütün istifadəçilər üçün həmişə aktivdir.',
          };
        }
        if (currentOwned.length <= 1) {
          return { ok: false, error: 'Ən azı 1 aktiv bölmə saxlanılmalıdır.' };
        }
        const nextOwned = currentOwned.filter((p) => p !== portal);
        const nextActive = account.activePortal === portal ? nextOwned[0] : account.activePortal;
        const next: PublicUserAccount = {
          ...account,
          ownedPortals: nextOwned,
          activePortal: nextActive,
          roleProfilesSyncedAtIso: new Date().toISOString(),
        };
        const res = persistAccount(next);
        if (res.ok && !isMgmt) publishUserPresence(next, privateInfo, true);
        return res;
      }

      if (!isMgmt && currentOwned.length >= 2) {
        return {
          ok: false,
          error: 'İşsahibi ilə birlikdə maksimum 2 bölmə aktiv ola bilər.',
        };
      }
      const nextOwned = [...currentOwned, portal];
      const next: PublicUserAccount = {
        ...account,
        ownedPortals: nextOwned,
        roleProfilesSyncedAtIso: new Date().toISOString(),
      };
      const res = persistAccount(next);
      if (res.ok && !isMgmt) publishUserPresence(next, privateInfo, true);
      return res;
    },
    [account, persistAccount, privateInfo]
  );

  const setSubscriptionTier = useCallback(
    (tier: SubscriptionTierId) => {
      if (!account) return;
      persistAccount({
        ...account,
        subscriptionTier: tier,
        roleProfilesSyncedAtIso: new Date().toISOString(),
      });
    },
    [account, persistAccount]
  );

  const setMarketSubscriptionTier = useCallback(
    (tier: SubscriptionTierId) => {
      if (!account) return;
      persistAccount({
        ...account,
        marketSubscriptionTier: tier,
        roleProfilesSyncedAtIso: new Date().toISOString(),
      });
    },
    [account, persistAccount]
  );

  const setCourierSubscriptionTier = useCallback(
    (tier: SubscriptionTierId) => {
      if (!account) return;
      persistAccount({
        ...account,
        courierSubscriptionTier: tier,
        roleProfilesSyncedAtIso: new Date().toISOString(),
      });
    },
    [account, persistAccount]
  );

  const updateProfileInfo = useCallback(
    (params: {
      displayName: string;
      phone: string;
      whatsapp?: string;
      whatsappBusiness?: string;
      email?: string;
      avatarUrl?: string;
      clearAvatar?: boolean;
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
    }): { ok: boolean; error?: string } => {
      if (!account) return { ok: false, error: 'Hesab tapılmadı' };
      const cleanName = sanitizeText(params.displayName, 60) || account.displayName;
      const rawPhone = sanitizeText(params.phone, 30) || contactPhone;
      const cleanWaRaw =
        params.whatsapp !== undefined ? sanitizeText(params.whatsapp, 30) : whatsappPhone;
      const cleanWa = cleanWaRaw.includes('@') ? '' : cleanWaRaw;
      const cleanWaBizRaw =
        params.whatsappBusiness !== undefined
          ? sanitizeText(params.whatsappBusiness, 30)
          : whatsappBusinessPhone;
      const cleanWaBusiness = cleanWaBizRaw.includes('@') ? '' : cleanWaBizRaw;
      const rawEmail = params.email !== undefined ? sanitizeText(params.email, 80) : email;
      const { phone: cleanPhone, email: cleanEmail } = separatePhoneAndEmail(rawPhone, rawEmail);

      // Duplicate number check across other registered accounts
      const otherTakenKeys = new Set<string>();
      for (const dirEntry of loadRegisteredUserDirectory()) {
        if (dirEntry.uid === account.uid) continue;
        for (const cand of [
          dirEntry.phone,
          dirEntry.whatsappNumber,
          dirEntry.whatsappBusinessNumber,
        ]) {
          const normKey = extractPhoneDigitsKey(cand);
          if (normKey) otherTakenKeys.add(normKey);
        }
      }
      const registry = storageGet<Record<string, StoredCredentialRecord>>(CREDENTIALS_KEY, {});
      for (const [credKey, rec] of Object.entries(registry)) {
        const recEmail = credKey.trim().toLowerCase();
        if (email && recEmail === email.trim().toLowerCase()) continue;
        if (account.uid.endsWith(deterministicShortHash(recEmail))) continue;
        for (const cand of [rec.phone, rec.whatsappPhone, rec.whatsappBusinessPhone]) {
          const normKey = extractPhoneDigitsKey(cand);
          if (normKey) otherTakenKeys.add(normKey);
        }
      }
      for (const cand of [cleanPhone, cleanWa, cleanWaBusiness]) {
        const normKey = extractPhoneDigitsKey(cand);
        if (normKey && otherTakenKeys.has(normKey)) {
          return {
            ok: false,
            error: 'Bu nömrə artıq başqa hesabda istifadə olunur.',
          };
        }
      }

      let resolvedAvatar = account.avatarUrl;
      if (params.clearAvatar) {
        resolvedAvatar = '';
      } else if (params.avatarUrl !== undefined) {
        resolvedAvatar = isSafeImageUrl(params.avatarUrl) ? params.avatarUrl : account.avatarUrl;
      }

      const resolvedVehiclePhoto =
        params.vehiclePhotoUrl !== undefined
          ? isSafeImageUrl(params.vehiclePhotoUrl)
            ? params.vehiclePhotoUrl
            : account.vehiclePhotoUrl
          : account.vehiclePhotoUrl;

      const nextAccount: PublicUserAccount = {
        ...account,
        displayName: cleanName,
        avatarUrl: resolvedAvatar,
        vehicleBrand:
          params.vehicleBrand !== undefined
            ? sanitizeText(params.vehicleBrand, 50)
            : account.vehicleBrand,
        vehicleColor:
          params.vehicleColor !== undefined
            ? sanitizeText(params.vehicleColor, 30)
            : account.vehicleColor,
        vehiclePlate:
          params.vehiclePlate !== undefined
            ? sanitizeText(params.vehiclePlate, 24).toUpperCase()
            : account.vehiclePlate,
        vehiclePhotoUrl: resolvedVehiclePhoto,
        marketName:
          params.marketName !== undefined
            ? sanitizeText(params.marketName, 80)
            : account.marketName,
        marketAddress:
          params.marketAddress !== undefined
            ? sanitizeText(params.marketAddress, 140)
            : account.marketAddress,
        marketHours:
          params.marketHours !== undefined
            ? sanitizeText(params.marketHours, 40)
            : account.marketHours,
        marketCoords:
          params.marketCoords !== undefined ? params.marketCoords : account.marketCoords,
        marketCategories:
          params.marketCategories !== undefined
            ? sanitizeStringSelection(params.marketCategories)
            : account.marketCategories,
        cityAddress:
          params.cityAddress !== undefined
            ? sanitizeText(params.cityAddress, 140)
            : account.cityAddress,
        workerProfession:
          params.workerProfession !== undefined
            ? sanitizeText(params.workerProfession, 60)
            : account.workerProfession,
        workerSkills:
          params.workerSkills !== undefined
            ? sanitizeStringSelection(params.workerSkills)
            : account.workerSkills,
        workerExperienceYears:
          params.workerExperienceYears !== undefined
            ? sanitizeText(params.workerExperienceYears, 24)
            : account.workerExperienceYears,
        workerBio:
          params.workerBio !== undefined
            ? sanitizeText(params.workerBio, 240)
            : account.workerBio,
        categoryOnboardingCompleted:
          params.categoryOnboardingCompleted !== undefined
            ? params.categoryOnboardingCompleted
            : account.categoryOnboardingCompleted,
        roleProfilesSyncedAtIso: new Date().toISOString(),
      };

      const saved = persistAccount(nextAccount);
      if (!saved.ok) return saved;

      if ((nextAccount.ownedPortals ?? [nextAccount.activePortal]).includes('delivery')) {
        updateCourierProfileSession({
          courierName: cleanName,
          courierPhone: cleanPhone,
          courierAvatarUrl: params.clearAvatar ? undefined : resolvedAvatar,
          clearAvatar: params.clearAvatar,
          vehicleBrand: nextAccount.vehicleBrand || '',
          vehicleColor: nextAccount.vehicleColor || '',
          vehiclePlate: nextAccount.vehiclePlate || '',
          vehiclePhotoUrl: nextAccount.vehiclePhotoUrl,
        });
      }

      if (
        (nextAccount.activePortal === 'market' ||
          (nextAccount.ownedPortals ?? []).includes('market')) &&
        !nextAccount.uid.startsWith('demo_') &&
        nextAccount.accountType !== 'admin' &&
        nextAccount.accountType !== 'super_admin' &&
        nextAccount.accountType !== 'staff'
      ) {
        upsertRegisteredMarketStore({
          ownerUid: nextAccount.uid,
          name: nextAccount.marketName || nextAccount.displayName,
          address: nextAccount.marketAddress || nextAccount.cityAddress || 'Bakı, Azərbaycan',
          coords: nextAccount.marketCoords,
          categories: nextAccount.marketCategories,
          specialtyAz:
            formatMarketCategoriesSummary(nextAccount.marketCategories) ||
            'Qeydiyyatdan keçmiş market',
          phone: cleanPhone || undefined,
          whatsapp: cleanWaBusiness || cleanWa || cleanPhone || undefined,
          workHours: nextAccount.marketHours,
        });
      }

      const nextPriv: IsolatedPrivateInfo = {
        uid: account.uid,
        phoneNumber: cleanPhone,
        whatsappNumber: cleanWa,
        whatsappBusinessNumber: cleanWaBusiness,
        email: cleanEmail,
        maskedProxyCode:
          privateInfo?.maskedProxyCode ||
          `WL-USR-${cleanPhone.replace(/\D/g, '').slice(-4) || '7788'}`,
        updatedAtIso: new Date().toISOString(),
      };
      storageSet(privKey, nextPriv);
      setPrivateInfo(nextPriv);
      upsertUserDirectoryEntry({
        uid: nextAccount.uid,
        userIdCode: nextAccount.userIdCode ?? '',
        displayName: nextAccount.displayName,
        avatarUrl: nextAccount.avatarUrl || undefined,
        phone: nextPriv.phoneNumber || undefined,
        whatsappNumber: nextPriv.whatsappNumber || undefined,
        whatsappBusinessNumber: nextPriv.whatsappBusinessNumber || undefined,
        email: nextPriv.email || undefined,
        cityAddress: nextAccount.cityAddress || undefined,
        finCode: nextAccount.finCode || undefined,
        voen: nextAccount.voen || undefined,
        birthDate: nextAccount.birthDate || undefined,
        gender: nextAccount.gender,
        workerProfession: nextAccount.workerProfession || undefined,
        workerSkills:
          nextAccount.workerSkills && nextAccount.workerSkills.length > 0
            ? nextAccount.workerSkills
            : undefined,
        marketName: nextAccount.marketName || undefined,
        marketAddress: nextAccount.marketAddress || undefined,
        marketHours: nextAccount.marketHours || undefined,
        marketCoords: nextAccount.marketCoords || undefined,
        marketCategories:
          nextAccount.marketCategories && nextAccount.marketCategories.length > 0
            ? nextAccount.marketCategories
            : undefined,
        activePortal: nextAccount.activePortal as PortalId,
        ownedPortals: nextAccount.ownedPortals as PortalId[],
        accountType: nextAccount.accountType,
        accountStatus: nextAccount.accountStatus,
        createdAtIso: nextAccount.createdAtIso,
        updatedAtIso: new Date().toISOString(),
        lastSeenAtIso: new Date().toISOString(),
      });
      publishUserPresence(nextAccount, nextPriv, true);
      return { ok: true };
    },
    [
      account,
      contactPhone,
      email,
      persistAccount,
      privKey,
      privateInfo,
      whatsappBusinessPhone,
      whatsappPhone,
    ]
  );

  // Real-time online presence heartbeat across physical phones (skipped in vitest to avoid spurious act warnings)
  useEffect(() => {
    const isTestMode =
      typeof import.meta !== 'undefined' && import.meta.env?.MODE === 'test';
    if (isTestMode || !account) return;
    if (
      isManagementDirectoryEntry({
        uid: account.uid,
        displayName: account.displayName,
        email: privateInfo?.email,
        accountType: account.accountType,
      })
    ) {
      return;
    }

    publishUserPresence(account, privateInfo, true);
    const heartbeat = window.setInterval(() => {
      if (document.visibilityState !== 'hidden') {
        publishUserPresence(account, privateInfo, true);
      }
    }, 25_000);

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        publishUserPresence(account, privateInfo, true);
      }
    };
    const onOnline = () => publishUserPresence(account, privateInfo, true);

    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('online', onOnline);
    return () => {
      window.clearInterval(heartbeat);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('online', onOnline);
    };
  }, [account, privateInfo]);

  return (
    <AuthContext.Provider
      value={{
        account,
        contactPhone,
        whatsappPhone,
        whatsappBusinessPhone,
        email,
        maskedPhone,
        signInWithCredentials,
        changePassword,
        resetPasswordWithPhone,
        signOut,
        deleteAccount,
        setActivePortal,
        toggleOwnedPortal,
        setSubscriptionTier,
        setMarketSubscriptionTier,
        setCourierSubscriptionTier,
        updateProfileInfo,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

export function useOptionalAuth(): AuthContextValue | null {
  return useContext(AuthContext);
}
