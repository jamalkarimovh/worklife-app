import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import {
  SUBSCRIPTION_TIERS,
  getActiveCountry,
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
  type IsolatedPrivateInfo,
  type PublicUserAccount,
} from '../../core/security.ts';
import { storageGet, storageRemove, storageSet } from '../../core/storage.ts';
import { updateCourierProfileSession } from '../../services/worklifeStore.ts';
import {
  buildLocalAvatarSvgDataUri,
  buildLocalVehicleSvgDataUri,
} from '../../shared/utils/avatarFallback.ts';

interface StoredCredentialRecord {
  identifier: string;
  salt: string;
  passwordHash: string;
  displayName: string;
  phone: string;
  updatedAtIso: string;
}

const CREDENTIALS_KEY = 'worklife_credentials_v1';
const ALL_5_PORTALS: PortalId[] = ['employer', 'worker', 'market', 'delivery', 'company'];

export interface AuthContextValue {
  account: PublicUserAccount | null;
  contactPhone: string;
  whatsappPhone: string;
  email: string;
  maskedPhone: string;
  signInWithCredentials: (params: {
    identifier: string;
    fullName?: string;
    phone?: string;
    password?: string;
    isRegister?: boolean;
    portal?: PortalId;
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

    const tier = nextAccount.subscriptionTier ?? 'standart';
    const maxPortals = SUBSCRIPTION_TIERS[tier]?.maxOwnedPortals ?? 1;
    const rawOwned =
      nextAccount.ownedPortals && nextAccount.ownedPortals.length > 0
        ? nextAccount.ownedPortals
        : [nextAccount.activePortal || defaultPresetPortal];

    if (rawOwned.length > maxPortals) {
      const kept = rawOwned.includes(nextAccount.activePortal)
        ? [nextAccount.activePortal, ...rawOwned.filter((p) => p !== nextAccount.activePortal)].slice(
            0,
            maxPortals
          )
        : rawOwned.slice(0, maxPortals);
      nextAccount = {
        ...nextAccount,
        ownedPortals: kept,
        activePortal: kept[0],
      };
      changed = true;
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
    return storageGet<IsolatedPrivateInfo | null>(privKey, null);
  });

  const contactPhone = privateInfo?.phoneNumber ?? '+994 55 440 88 99';
  const whatsappPhone = privateInfo?.whatsappNumber ?? '';
  const email = privateInfo?.email ?? '';
  const maskedPhone = maskPhoneNumber(contactPhone);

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
      phone,
      password,
      isRegister,
      portal,
    }: {
      identifier: string;
      fullName?: string;
      phone?: string;
      password?: string;
      isRegister?: boolean;
      portal?: PortalId;
    }): Promise<{ ok: boolean; error?: string }> => {
      const country = getActiveCountry('AZ');
      const cleanIdentifier = sanitizeText(identifier, 100).toLowerCase();
      const cleanName = sanitizeText(fullName || '', 60);
      const cleanPhone = sanitizeText(phone || '', 30) || '+994 55 440 88 99';

      if (password !== undefined) {
        const registry = storageGet<Record<string, StoredCredentialRecord>>(CREDENTIALS_KEY, {});
        const existingCred = registry[cleanIdentifier];

        if (isRegister) {
          if (!cleanIdentifier || password.length < 4) {
            return { ok: false, error: 'Loqin və ən azı 4 simvollu parol daxil edin.' };
          }
          const salt = generateSalt();
          const passwordHash = await hashPassword(password, salt);
          registry[cleanIdentifier] = {
            identifier: cleanIdentifier,
            salt,
            passwordHash,
            displayName: cleanName || cleanIdentifier.split('@')[0] || 'WorkLife İstifadəçi',
            phone: cleanPhone,
            updatedAtIso: new Date().toISOString(),
          };
          storageSet(CREDENTIALS_KEY, registry);
        } else if (existingCred) {
          const candidateHash = await hashPassword(password, existingCred.salt);
          if (candidateHash !== existingCred.passwordHash) {
            return { ok: false, error: 'Loqin və ya parol yanlışdır.' };
          }
        }
      }

      const derivedName =
        cleanName ||
        defaultPresetName ||
        (cleanIdentifier.includes('@')
          ? cleanIdentifier.split('@')[0]
          : cleanIdentifier) ||
        'Elvin Məmmədov';

      const uidSuffix = deterministicShortHash(`${instanceId}:${cleanIdentifier || derivedName}`);
      const uid = `usr_${instanceId}_${uidSuffix}`;
      const digits = cleanPhone.replace(/\D/g, '');
      const initialPortal: PortalId = portal || defaultPresetPortal;
      const initialTier: SubscriptionTierId = allowMultiPortalDemo ? 'ultra' : 'standart';
      const initialOwned = allowMultiPortalDemo ? [...ALL_5_PORTALS] : [initialPortal];

      const existing = storageGet<PublicUserAccount | null>(pubKey, null);
      const userIdCode =
        existing?.uid === uid && existing?.userIdCode && /^\d{8}$/.test(existing.userIdCode)
          ? existing.userIdCode
          : generateUnique8DigitIdCode();

      const nextAccount: PublicUserAccount = {
        uid,
        userIdCode,
        displayName: derivedName,
        avatarUrl: existing?.uid === uid ? existing.avatarUrl : buildLocalAvatarSvgDataUri(derivedName),
        vehicleBrand: existing?.vehicleBrand || 'Toyota Prius',
        vehicleColor: existing?.vehicleColor || 'Ağ',
        vehiclePlate: existing?.vehiclePlate || '99-WL-206',
        vehiclePhotoUrl: existing?.vehiclePhotoUrl || buildLocalVehicleSvgDataUri('99-WL-206'),
        accountType: 'individual',
        accountStatus: 'active',
        verified: true,
        rating: existing?.rating ?? 4.9,
        completedJobs: existing?.completedJobs ?? 64,
        activePortal: initialPortal,
        ownedPortals: initialOwned,
        roleProfilesSyncedAtIso: new Date().toISOString(),
        subscriptionTier: existing?.subscriptionTier ?? initialTier,
        marketSubscriptionTier: existing?.marketSubscriptionTier ?? 'standart',
        courierSubscriptionTier: existing?.courierSubscriptionTier ?? 'standart',
        countryCode: country.code,
        createdAtIso: existing?.createdAtIso ?? new Date().toISOString(),
      };

      const nextPriv: IsolatedPrivateInfo = {
        uid,
        phoneNumber: cleanPhone,
        whatsappNumber: '',
        email: cleanIdentifier.includes('@') ? cleanIdentifier : '',
        maskedProxyCode: `WL-USR-${digits.slice(-4) || '7788'}`,
        updatedAtIso: new Date().toISOString(),
      };

      const saved = persistAccount(nextAccount);
      if (!saved.ok) return saved;
      storageSet(privKey, nextPriv);
      setPrivateInfo(nextPriv);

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

  const signOut = useCallback(() => {
    storageRemove(pubKey);
    setAccount(null);
    setPrivateInfo(null);
  }, [pubKey]);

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
      const owned = (account.ownedPortals ?? [account.activePortal]) as PortalId[];
      if (!owned.includes(portal)) {
        return {
          ok: false,
          error: 'Bu bölməyə keçid üçün əvvəlcə Profil bölməsindən aktivləşdirin.',
        };
      }
      const next: PublicUserAccount = {
        ...account,
        activePortal: portal,
        roleProfilesSyncedAtIso: new Date().toISOString(),
      };
      return persistAccount(next);
    },
    [account, persistAccount]
  );

  const toggleOwnedPortal = useCallback(
    (portal: PortalId): { ok: boolean; error?: string } => {
      if (!account) return { ok: false, error: 'Hesab tapılmadı' };
      const tierCfg = SUBSCRIPTION_TIERS[account.subscriptionTier ?? 'standart'];
      const currentOwned = (account.ownedPortals ?? [account.activePortal]) as PortalId[];
      const alreadyOwned = currentOwned.includes(portal);

      if (alreadyOwned) {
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
        return persistAccount(next);
      }

      if (currentOwned.length >= tierCfg.maxOwnedPortals) {
        return {
          ok: false,
          error: `${tierCfg.title} paketində maksimum ${tierCfg.maxOwnedPortals} bölmə aktivləşdirə bilərsiniz. Daha çox bölmə üçün paketinizi yüksəldin.`,
        };
      }

      const nextOwned = [...currentOwned, portal];
      const next: PublicUserAccount = {
        ...account,
        ownedPortals: nextOwned,
        roleProfilesSyncedAtIso: new Date().toISOString(),
      };
      return persistAccount(next);
    },
    [account, persistAccount]
  );

  const setSubscriptionTier = useCallback(
    (tier: SubscriptionTierId) => {
      if (!account) return;
      const tierCfg = SUBSCRIPTION_TIERS[tier];
      const currentOwned = (account.ownedPortals ?? [account.activePortal]) as PortalId[];
      let nextOwned = currentOwned;
      if (currentOwned.length > tierCfg.maxOwnedPortals) {
        const active = account.activePortal as PortalId;
        nextOwned = [active, ...currentOwned.filter((p) => p !== active)].slice(
          0,
          tierCfg.maxOwnedPortals
        );
      }
      const next: PublicUserAccount = {
        ...account,
        subscriptionTier: tier,
        ownedPortals: nextOwned,
        activePortal: nextOwned.includes(account.activePortal as PortalId)
          ? account.activePortal
          : nextOwned[0],
        roleProfilesSyncedAtIso: new Date().toISOString(),
      };
      persistAccount(next);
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
    }): { ok: boolean; error?: string } => {
      if (!account) return { ok: false, error: 'Hesab tapılmadı' };
      const cleanName = sanitizeText(params.displayName, 60) || account.displayName;
      const cleanPhone = sanitizeText(params.phone, 30) || contactPhone;
      const cleanWa =
        params.whatsapp !== undefined ? sanitizeText(params.whatsapp, 30) : whatsappPhone;
      const cleanEmail = params.email !== undefined ? sanitizeText(params.email, 80) : email;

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
          vehicleBrand: nextAccount.vehicleBrand || 'Toyota Prius',
          vehicleColor: nextAccount.vehicleColor || 'Ağ',
          vehiclePlate: nextAccount.vehiclePlate || '99-WL-206',
          vehiclePhotoUrl: nextAccount.vehiclePhotoUrl,
        });
      }

      const nextPriv: IsolatedPrivateInfo = {
        uid: account.uid,
        phoneNumber: cleanPhone,
        whatsappNumber: cleanWa,
        email: cleanEmail,
        maskedProxyCode:
          privateInfo?.maskedProxyCode ||
          `WL-USR-${cleanPhone.replace(/\D/g, '').slice(-4) || '7788'}`,
        updatedAtIso: new Date().toISOString(),
      };
      storageSet(privKey, nextPriv);
      setPrivateInfo(nextPriv);
      return { ok: true };
    },
    [account, contactPhone, email, persistAccount, privKey, privateInfo, whatsappPhone]
  );

  return (
    <AuthContext.Provider
      value={{
        account,
        contactPhone,
        whatsappPhone,
        email,
        maskedPhone,
        signInWithCredentials,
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
