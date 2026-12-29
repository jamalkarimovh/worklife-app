import {
  hashScopedSecret,
  isHashedSecret,
  recordAuditEvent,
  sanitizeText,
} from '../../core/security.ts';
import { storageGet, storageSet } from '../../core/storage.ts';
import {
  CHAT_THREADS_KEY,
  COURIER_CALLOUTS_KEY,
  MARKET_ORDERS_KEY,
  notifyStateChange,
} from './eventBus.ts';
import type { JobChatMessage } from './chatStore.ts';
import { loadPersonalMessageThreads } from './chatStore.ts';
import { loadCourierCallouts } from './courierStore.ts';
import { loadJobs, saveJobs } from './jobsStore.ts';
import { loadMarketOrders } from './marketStore.ts';
import {
  issueEmployerFinalReceiptForJob,
  issueWalletBankReceipt,
  issueWorkerMaterialWaybill,
} from './receiptsStore.ts';
import { loadSupportMessages } from './supportStore.ts';
import type { JobListing, MaterialOrder } from './types.ts';
import { loadWallet, markWalletTransactionReceiptIssued } from './walletStore.ts';

export const ADMIN_CONFIG_KEY = 'worklife_admin_config_v1';
export const EXECUTIVE_LETTERS_KEY = 'worklife_executive_letters_v1';
export const COMPANY_ENTITIES_KEY = 'worklife_company_entities_v1';
export const USER_SANCTIONS_KEY = 'worklife_user_sanctions_v1';
export const SUPPORT_OPERATORS_KEY = 'worklife_support_operators_v1';
export const SYSTEM_ERRORS_KEY = 'worklife_system_errors_v1';

export interface AdminPermissionsConfig {
  canManageUsers: boolean;
  canManageJobs: boolean;
  canManageOrders: boolean;
  canManageReviews: boolean;
  canViewAudit: boolean;
  canEditCompanyOffice: boolean;
  canManagePrices: boolean;
  canEditTexts: boolean;
  canReorderSections: boolean;
  canSendExecutiveLetters: boolean;
  canViewFinance: boolean;
  canViewCouriers: boolean;
  canViewChats: boolean;
  canDeleteUsers: boolean;
  canViewOperators: boolean;
}

export interface AdminSystemSettings {
  freeModeNotice: string;
  maxSearchRadiusKm: number;
  maintenanceBanner: string;
  autoDailyPdfEnabled?: boolean;
  lastAutoPdfDateIso?: string;
  disabledProfessionIds?: string[];
}

export interface AdminCustomBlock {
  id: string;
  title: string;
  description: string;
  targetRole: 'all' | 'employer' | 'worker' | 'market' | 'delivery' | 'company';
  placement: 'home' | 'menu' | 'banner';
  accent: 'amber' | 'emerald' | 'sky' | 'rose' | 'violet';
  active: boolean;
  order: number;
  createdAtIso: string;
}

export interface AdminFeatureControls {
  registrationOpen: boolean;
  jobPublishingOpen: boolean;
  marketOrdersOpen: boolean;
  courierDispatchOpen: boolean;
  chatsOpen: boolean;
  reviewsOpen: boolean;
  commissionPercent: number;
}

export interface SystemErrorLogEntry {
  id: string;
  source: 'receipt' | 'audit' | 'storage' | 'network' | 'system';
  severity: 'critical' | 'warning';
  title: string;
  details: string;
  createdAtIso: string;
  resolved: boolean;
  resolvedByUid?: string;
  resolvedAtIso?: string;
}

export interface SubAdminAccount {
  id: string;
  login: string;
  password: string;
  displayName: string;
  status: 'active' | 'suspended' | 'banned';
  banDurationLabel?: string;
  banReason?: string;
  permissions: AdminPermissionsConfig;
  createdAtIso: string;
  createdByUid: string;
  lastLoginIso?: string;
  lastViewedSection?: string;
  viewedSections?: string[];
}

export type AdminAppThemeId =
  | 'midnight-slate'
  | 'warm-sand'
  | 'emerald-nordic'
  | 'royal-obsidian'
  | 'emerald-gold-ivory'
  | 'titanium-3d-pro';

export interface AdminSystemConfig {
  companyOfficeAddress: string;
  companyOfficePhone: string;
  activeAppTheme: AdminAppThemeId;
  adminPermissions: AdminPermissionsConfig;
  subAdmins: SubAdminAccount[];
  suspendedUserUids: string[];
  textOverrides: Record<string, string>;
  sectionOrder: string[];
  hiddenSections: string[];
  customBlocks: AdminCustomBlock[];
  featureControls: AdminFeatureControls;
  systemSettings: AdminSystemSettings;
  updatedAtIso: string;
  updatedByUid?: string;
}

export const DEFAULT_SECTION_ORDER: string[] = [
  'home',
  'map',
  'operations',
  'notifications',
  'messages',
  'menu',
  'account',
];

export const DEFAULT_ADMIN_CONFIG: AdminSystemConfig = {
  companyOfficeAddress: '',
  companyOfficePhone: '',
  activeAppTheme: 'midnight-slate',
  adminPermissions: {
    canManageUsers: true,
    canManageJobs: true,
    canManageOrders: true,
    canManageReviews: true,
    canViewAudit: true,
    canEditCompanyOffice: true,
    canManagePrices: true,
    canEditTexts: true,
    canReorderSections: true,
    canSendExecutiveLetters: true,
    canViewFinance: true,
    canViewCouriers: true,
    canViewChats: true,
    canDeleteUsers: true,
    canViewOperators: true,
  },
  subAdmins: [],
  suspendedUserUids: [],
  textOverrides: {},
  sectionOrder: DEFAULT_SECTION_ORDER,
  hiddenSections: [],
  customBlocks: [],
  featureControls: {
    registrationOpen: true,
    jobPublishingOpen: true,
    marketOrdersOpen: true,
    courierDispatchOpen: true,
    chatsOpen: true,
    reviewsOpen: true,
    commissionPercent: 5,
  },
  systemSettings: {
    freeModeNotice: 'Abunəlik sistemi deaktivdir — bütün funksiyalar açıqdır',
    maxSearchRadiusKm: 500,
    maintenanceBanner: '',
    autoDailyPdfEnabled: true,
    disabledProfessionIds: [],
  },
  updatedAtIso: new Date(0).toISOString(),
};

export function loadAdminConfig(): AdminSystemConfig {
  const raw = storageGet<Partial<AdminSystemConfig>>(ADMIN_CONFIG_KEY, {});
  const mergedGlobalPerms: AdminPermissionsConfig = {
    ...DEFAULT_ADMIN_CONFIG.adminPermissions,
    ...(raw.adminPermissions && typeof raw.adminPermissions === 'object'
      ? raw.adminPermissions
      : {}),
  };
  return {
    companyOfficeAddress:
      typeof raw.companyOfficeAddress === 'string' ? raw.companyOfficeAddress : '',
    companyOfficePhone:
      typeof raw.companyOfficePhone === 'string' ? raw.companyOfficePhone : '',
    activeAppTheme:
      raw.activeAppTheme === 'warm-sand' ||
      raw.activeAppTheme === 'emerald-nordic' ||
      raw.activeAppTheme === 'royal-obsidian' ||
      raw.activeAppTheme === 'emerald-gold-ivory' ||
      raw.activeAppTheme === 'titanium-3d-pro'
        ? raw.activeAppTheme
        : 'midnight-slate',
    adminPermissions: mergedGlobalPerms,
    textOverrides:
      raw.textOverrides && typeof raw.textOverrides === 'object' ? raw.textOverrides : {},
    subAdmins: Array.isArray(raw.subAdmins)
      ? raw.subAdmins.map((sa) => ({
          ...sa,
          status: sa.status ?? 'active',
          permissions: {
            ...DEFAULT_ADMIN_CONFIG.adminPermissions,
            ...(sa.permissions && typeof sa.permissions === 'object' ? sa.permissions : {}),
          },
        }))
      : [],
    suspendedUserUids: Array.isArray(raw.suspendedUserUids) ? raw.suspendedUserUids : [],
    sectionOrder: (() => {
      if (!Array.isArray(raw.sectionOrder) || raw.sectionOrder.length === 0) {
        return DEFAULT_SECTION_ORDER;
      }
      if (raw.sectionOrder.includes('operations')) {
        return raw.sectionOrder;
      }
      const next = [...raw.sectionOrder];
      const mapIdx = next.indexOf('map');
      next.splice(mapIdx >= 0 ? mapIdx + 1 : 1, 0, 'operations');
      return next;
    })(),
    hiddenSections: Array.isArray(raw.hiddenSections) ? raw.hiddenSections : [],
    customBlocks: Array.isArray(raw.customBlocks) ? raw.customBlocks : [],
    featureControls: {
      ...DEFAULT_ADMIN_CONFIG.featureControls,
      ...(raw.featureControls && typeof raw.featureControls === 'object' ? raw.featureControls : {}),
    },
    systemSettings: {
      ...DEFAULT_ADMIN_CONFIG.systemSettings,
      ...(raw.systemSettings && typeof raw.systemSettings === 'object' ? raw.systemSettings : {}),
    },
    updatedAtIso:
      typeof raw.updatedAtIso === 'string' ? raw.updatedAtIso : DEFAULT_ADMIN_CONFIG.updatedAtIso,
    updatedByUid: raw.updatedByUid,
  };
}

export function saveAdminConfig(next: AdminSystemConfig): void {
  storageSet(ADMIN_CONFIG_KEY, next);
  notifyStateChange();
}

export function updateCompanyOfficeInfo(params: {
  address: string;
  phone: string;
  actorUid: string;
}): AdminSystemConfig {
  const current = loadAdminConfig();
  const next: AdminSystemConfig = {
    ...current,
    companyOfficeAddress: sanitizeText(params.address, 220),
    companyOfficePhone: sanitizeText(params.phone, 40),
    updatedAtIso: new Date().toISOString(),
    updatedByUid: params.actorUid,
  };
  saveAdminConfig(next);
  recordAuditEvent({
    actorUid: params.actorUid,
    action: 'ADMIN_ACTION',
    targetId: 'company_office_info',
    summary: `Şirkət ofis ünvanı/telefonu yeniləndi: ${next.companyOfficeAddress || '-'}`,
  });
  return next;
}

export function updateAdminAppTheme(params: {
  themeId: AdminAppThemeId;
  actorUid: string;
}): AdminSystemConfig {
  const current = loadAdminConfig();
  const next: AdminSystemConfig = {
    ...current,
    activeAppTheme: params.themeId,
    updatedAtIso: new Date().toISOString(),
    updatedByUid: params.actorUid,
  };
  saveAdminConfig(next);
  recordAuditEvent({
    actorUid: params.actorUid,
    action: 'ADMIN_ACTION',
    targetId: 'app_global_theme',
    summary: `Qlobal tətbiq teması dəyişdirildi: ${params.themeId}`,
  });
  return next;
}

export function toggleAdminPermissionBySuperAdmin(params: {
  key: keyof AdminPermissionsConfig;
  enabled: boolean;
  actorUid: string;
}): AdminSystemConfig {
  const current = loadAdminConfig();
  const next: AdminSystemConfig = {
    ...current,
    adminPermissions: {
      ...current.adminPermissions,
      [params.key]: params.enabled,
    },
    updatedAtIso: new Date().toISOString(),
    updatedByUid: params.actorUid,
  };
  saveAdminConfig(next);
  recordAuditEvent({
    actorUid: params.actorUid,
    action: 'ADMIN_ACTION',
    targetId: `admin_perm_${params.key}`,
    summary: `Super Admin icazəsi (${params.key}): ${params.enabled ? 'Açıq' : 'Bağlı'}`,
  });
  return next;
}

export function adminUpdateJobListing(params: {
  jobId: string;
  title?: string;
  price?: number;
  exactAddressNote?: string;
  status?: JobListing['status'];
  actorUid: string;
}): JobListing[] {
  const jobs = loadJobs();
  const next = jobs.map((j) =>
    j.id === params.jobId
      ? {
          ...j,
          title: params.title !== undefined ? sanitizeText(params.title, 180) : j.title,
          price:
            params.price !== undefined && Number.isFinite(params.price) && params.price >= 0
              ? params.price
              : j.price,
          exactAddressNote:
            params.exactAddressNote !== undefined
              ? sanitizeText(params.exactAddressNote, 200)
              : j.exactAddressNote,
          status: params.status ?? j.status,
        }
      : j
  );
  saveJobs(next);
  recordAuditEvent({
    actorUid: params.actorUid,
    action: 'ADMIN_ACTION',
    targetId: params.jobId,
    summary: `Admin elanı yenilədi (${params.jobId})`,
  });
  return next;
}

export function adminDeleteJobListing(jobId: string, actorUid: string): JobListing[] {
  const next = loadJobs().filter((j) => j.id !== jobId);
  saveJobs(next);
  recordAuditEvent({
    actorUid,
    action: 'JOB_CANCELLED',
    targetId: jobId,
    summary: `Admin elanı sildi (${jobId})`,
  });
  return next;
}

export function adminUpdateMaterialOrderStatus(params: {
  orderId: string;
  status: MaterialOrder['status'];
  actorUid: string;
}): MaterialOrder[] {
  const next = loadMarketOrders().map((o) =>
    o.id === params.orderId ? { ...o, status: params.status } : o
  );
  storageSet(MARKET_ORDERS_KEY, next);
  notifyStateChange();
  recordAuditEvent({
    actorUid: params.actorUid,
    action: 'ADMIN_ACTION',
    targetId: params.orderId,
    summary: `Admin sifariş statusunu yenilədi (${params.orderId} -> ${params.status})`,
  });
  return next;
}

export function setAdminTextOverride(params: {
  key: string;
  value: string;
  actorUid: string;
}): AdminSystemConfig {
  const current = loadAdminConfig();
  const cleanKey = sanitizeText(params.key, 100);
  if (!cleanKey) return current;
  const next: AdminSystemConfig = {
    ...current,
    textOverrides: {
      ...current.textOverrides,
      [cleanKey]: sanitizeText(params.value, 500),
    },
    updatedAtIso: new Date().toISOString(),
    updatedByUid: params.actorUid,
  };
  saveAdminConfig(next);
  recordAuditEvent({
    actorUid: params.actorUid,
    action: 'ADMIN_ACTION',
    targetId: `text_override_${cleanKey}`,
    summary: `İdarə heyəti mətn redaktəsi (${cleanKey})`,
  });
  return next;
}

export function removeAdminTextOverride(key: string, actorUid: string): AdminSystemConfig {
  const current = loadAdminConfig();
  const nextOverrides = { ...current.textOverrides };
  delete nextOverrides[key];
  const next: AdminSystemConfig = {
    ...current,
    textOverrides: nextOverrides,
    updatedAtIso: new Date().toISOString(),
    updatedByUid: actorUid,
  };
  saveAdminConfig(next);
  recordAuditEvent({
    actorUid,
    action: 'ADMIN_ACTION',
    targetId: `text_reset_${key}`,
    summary: `İdarə heyəti mətn sıfırlaması (${key})`,
  });
  return next;
}

export function updateAdminSectionLayout(params: {
  sectionOrder?: string[];
  hiddenSections?: string[];
  actorUid: string;
}): AdminSystemConfig {
  const current = loadAdminConfig();
  const next: AdminSystemConfig = {
    ...current,
    sectionOrder: params.sectionOrder ?? current.sectionOrder,
    hiddenSections: params.hiddenSections ?? current.hiddenSections,
    updatedAtIso: new Date().toISOString(),
    updatedByUid: params.actorUid,
  };
  saveAdminConfig(next);
  recordAuditEvent({
    actorUid: params.actorUid,
    action: 'ADMIN_ACTION',
    targetId: 'section_layout',
    summary: `Bölmə sırası/görünürlüyü yeniləndi`,
  });
  return next;
}

export function updateAdminSystemSettings(params: {
  settings: Partial<AdminSystemSettings>;
  actorUid: string;
}): AdminSystemConfig {
  const current = loadAdminConfig();
  const next: AdminSystemConfig = {
    ...current,
    systemSettings: {
      ...current.systemSettings,
      ...params.settings,
    },
    updatedAtIso: new Date().toISOString(),
    updatedByUid: params.actorUid,
  };
  saveAdminConfig(next);
  recordAuditEvent({
    actorUid: params.actorUid,
    action: 'ADMIN_ACTION',
    targetId: 'system_settings',
    summary: `Sistem ayarları yeniləndi`,
  });
  return next;
}

export interface ExecutiveLetter {
  id: string;
  title: string;
  body: string;
  kind: 'letter' | 'offer' | 'warning';
  targetScope: 'all' | 'role' | 'user' | 'board';
  targetRole?: string;
  targetUserUid?: string;
  boardOnly?: boolean;
  targetBoardRole?: string;
  senderName: string;
  senderRole: 'admin' | 'super_admin';
  createdAtIso: string;
  readByUids: string[];
}

export function loadExecutiveLetters(): ExecutiveLetter[] {
  const list = storageGet<ExecutiveLetter[]>(EXECUTIVE_LETTERS_KEY, []);
  return Array.isArray(list) ? list : [];
}

export function sendExecutiveLetter(params: {
  title: string;
  body: string;
  kind: ExecutiveLetter['kind'];
  targetScope: ExecutiveLetter['targetScope'];
  targetRole?: string;
  targetUserUid?: string;
  boardOnly?: boolean;
  targetBoardRole?: string;
  senderName: string;
  senderRole: 'admin' | 'super_admin';
  actorUid: string;
}): ExecutiveLetter {
  const isBoardLetter = Boolean(params.boardOnly || params.targetScope === 'board');
  const letter: ExecutiveLetter = {
    id: `exec_ltr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    title: sanitizeText(params.title, 120),
    body: sanitizeText(params.body, 1000),
    kind: params.kind,
    targetScope: isBoardLetter ? 'board' : params.targetScope,
    targetRole: isBoardLetter ? undefined : params.targetRole,
    targetUserUid: isBoardLetter ? undefined : params.targetUserUid,
    boardOnly: isBoardLetter || undefined,
    targetBoardRole: isBoardLetter ? params.targetBoardRole || 'all_board' : undefined,
    senderName: sanitizeText(params.senderName, 80) || 'WorkLife İdarə Heyəti',
    senderRole: params.senderRole,
    createdAtIso: new Date().toISOString(),
    readByUids: [],
  };
  const next = [letter, ...loadExecutiveLetters()];
  storageSet(EXECUTIVE_LETTERS_KEY, next);
  notifyStateChange();
  recordAuditEvent({
    actorUid: params.actorUid,
    action: 'ADMIN_ACTION',
    targetId: letter.id,
    summary: isBoardLetter
      ? `İdarə Heyəti daxili məktubu/göstərişi göndərildi: ${letter.title}`
      : `İdarə Heyəti məktubu/təklifi göndərildi: ${letter.title}`,
  });
  return letter;
}

export function markExecutiveLetterRead(letterId: string, userUid: string): void {
  if (!userUid) return;
  const list = loadExecutiveLetters();
  const next = list.map((l) =>
    l.id === letterId && !l.readByUids.includes(userUid)
      ? { ...l, readByUids: [...l.readByUids, userUid] }
      : l
  );
  storageSet(EXECUTIVE_LETTERS_KEY, next);
  notifyStateChange();
}

export function deleteExecutiveLetter(letterId: string, actorUid: string): void {
  const next = loadExecutiveLetters().filter((l) => l.id !== letterId);
  storageSet(EXECUTIVE_LETTERS_KEY, next);
  notifyStateChange();
  recordAuditEvent({
    actorUid,
    action: 'ADMIN_ACTION',
    targetId: letterId,
    summary: `İdarə Heyəti məktubu silindi (${letterId})`,
  });
}

export function getExecutiveLettersForUser(params: {
  userUid?: string;
  portal?: string;
  isManagementBoard?: boolean;
  boardRole?: string;
}): ExecutiveLetter[] {
  return loadExecutiveLetters().filter((l) => {
    const isBoardOnly = Boolean(l.boardOnly || l.targetScope === 'board');
    if (isBoardOnly) {
      if (!params.isManagementBoard) return false;
      if (
        !l.targetBoardRole ||
        l.targetBoardRole === 'all_board' ||
        params.boardRole === 'super_admin' ||
        params.boardRole === 'admin' ||
        params.boardRole === 'director'
      ) {
        return true;
      }
      return Boolean(params.boardRole && l.targetBoardRole === params.boardRole);
    }
    if (l.targetScope === 'all') return true;
    if (l.targetScope === 'role') return !l.targetRole || l.targetRole === params.portal;
    if (l.targetScope === 'user') return Boolean(params.userUid && l.targetUserUid === params.userUid);
    return false;
  });
}

export function getBoardExecutiveLetters(boardRole?: string): ExecutiveLetter[] {
  return loadExecutiveLetters().filter((l) => {
    const isBoardOnly = Boolean(l.boardOnly || l.targetScope === 'board');
    if (!isBoardOnly) return false;
    if (
      !boardRole ||
      boardRole === 'super_admin' ||
      boardRole === 'admin' ||
      boardRole === 'director'
    ) {
      return true;
    }
    return !l.targetBoardRole || l.targetBoardRole === 'all_board' || l.targetBoardRole === boardRole;
  });
}

export type CompanyEntityCategory = 'objects' | 'markets' | 'services';

export interface CompanyEntityRecord {
  id: string;
  category: CompanyEntityCategory;
  name: string;
  voen: string;
  address: string;
  mapLink?: string;
  leaderOrManager: string;
  leaderFin?: string;
  phone: string;
  email?: string;
  workHours?: string;
  specialtyOrTariff?: string;
  ownerUid?: string;
  createdAtIso: string;
}

export function loadCompanyEntities(): CompanyEntityRecord[] {
  const list = storageGet<CompanyEntityRecord[]>(COMPANY_ENTITIES_KEY, []);
  return Array.isArray(list) ? list : [];
}

export function upsertCompanyEntity(
  entity: Omit<CompanyEntityRecord, 'id' | 'createdAtIso'> & { id?: string },
  actorUid?: string
): CompanyEntityRecord {
  const list = loadCompanyEntities();
  const now = new Date().toISOString();
  const record: CompanyEntityRecord = {
    id: entity.id || `comp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    category: entity.category,
    name: sanitizeText(entity.name, 120),
    voen: sanitizeText(entity.voen, 30),
    address: sanitizeText(entity.address, 220),
    mapLink: entity.mapLink ? sanitizeText(entity.mapLink, 300) : undefined,
    leaderOrManager: sanitizeText(entity.leaderOrManager, 100),
    leaderFin: entity.leaderFin ? sanitizeText(entity.leaderFin, 20).toUpperCase() : undefined,
    phone: sanitizeText(entity.phone, 40),
    email: entity.email ? sanitizeText(entity.email, 100) : undefined,
    workHours: entity.workHours ? sanitizeText(entity.workHours, 60) : undefined,
    specialtyOrTariff: entity.specialtyOrTariff
      ? sanitizeText(entity.specialtyOrTariff, 160)
      : undefined,
    ownerUid: entity.ownerUid || actorUid,
    createdAtIso: now,
  };
  const exists = list.some((item) => item.id === record.id);
  const next = exists
    ? list.map((item) => (item.id === record.id ? record : item))
    : [record, ...list];
  storageSet(COMPANY_ENTITIES_KEY, next);
  notifyStateChange();
  return record;
}

export function deleteCompanyEntity(id: string): void {
  const next = loadCompanyEntities().filter((e) => e.id !== id);
  storageSet(COMPANY_ENTITIES_KEY, next);
  notifyStateChange();
}

export function createSubAdminAccount(params: {
  displayName: string;
  login: string;
  password: string;
  permissions?: Partial<AdminPermissionsConfig>;
  actorUid: string;
}): { ok: boolean; account?: SubAdminAccount; error?: string } {
  const current = loadAdminConfig();
  if (current.subAdmins.length >= 20) {
    return { ok: false, error: 'Maksimum 20 admin hesabı yaradıla bilər.' };
  }
  const cleanLogin = sanitizeText(params.login, 60).toLowerCase();
  const cleanPassword = params.password.trim();
  const cleanName = sanitizeText(params.displayName, 80);
  if (!cleanLogin || cleanPassword.length < 4 || !cleanName) {
    return { ok: false, error: 'Ad, loqin və ən azı 4 simvollu parol daxil edin.' };
  }
  if (
    cleanLogin === '*admin*' ||
    cleanLogin === '*superadmin*' ||
    cleanLogin === 'admin@worklife.az' ||
    cleanLogin === 'superadmin@worklife.az' ||
    current.subAdmins.some((s) => s.login === cleanLogin)
  ) {
    return { ok: false, error: 'Bu loqin artıq mövcuddur.' };
  }

  const created: SubAdminAccount = {
    id: `subadm_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    login: cleanLogin,
    password: isHashedSecret(cleanPassword) ? cleanPassword : hashScopedSecret(cleanLogin, cleanPassword),
    displayName: cleanName,
    status: 'active',
    permissions: {
      ...current.adminPermissions,
      ...(params.permissions ?? {}),
    },
    createdAtIso: new Date().toISOString(),
    createdByUid: params.actorUid,
    viewedSections: [],
  };

  saveAdminConfig({
    ...current,
    subAdmins: [...current.subAdmins, created],
    updatedAtIso: new Date().toISOString(),
    updatedByUid: params.actorUid,
  });
  recordAuditEvent({
    actorUid: params.actorUid,
    action: 'ADMIN_ACTION',
    targetId: created.id,
    summary: `Super Admin yeni admin yaratdı: ${created.displayName} (${created.login})`,
  });
  return { ok: true, account: created };
}

export function updateSubAdminPermission(params: {
  adminId: string;
  key: keyof AdminPermissionsConfig;
  enabled: boolean;
  actorUid: string;
}): AdminSystemConfig {
  const current = loadAdminConfig();
  const next: AdminSystemConfig = {
    ...current,
    subAdmins: current.subAdmins.map((sa) =>
      sa.id === params.adminId
        ? {
            ...sa,
            permissions: {
              ...sa.permissions,
              [params.key]: params.enabled,
            },
          }
        : sa
    ),
    updatedAtIso: new Date().toISOString(),
    updatedByUid: params.actorUid,
  };
  saveAdminConfig(next);
  recordAuditEvent({
    actorUid: params.actorUid,
    action: 'ADMIN_ACTION',
    targetId: params.adminId,
    summary: `Super Admin admin icazəsini dəyişdi (${params.adminId}: ${params.key}=${params.enabled})`,
  });
  return next;
}

export function setSubAdminStatus(params: {
  adminId: string;
  status: 'active' | 'suspended' | 'banned';
  banDurationLabel?: string;
  banReason?: string;
  actorUid: string;
}): AdminSystemConfig {
  const current = loadAdminConfig();
  const next: AdminSystemConfig = {
    ...current,
    subAdmins: current.subAdmins.map((sa) =>
      sa.id === params.adminId
        ? {
            ...sa,
            status: params.status,
            banDurationLabel: params.status === 'banned' ? params.banDurationLabel : undefined,
            banReason: params.status === 'banned' ? params.banReason : undefined,
          }
        : sa
    ),
    updatedAtIso: new Date().toISOString(),
    updatedByUid: params.actorUid,
  };
  saveAdminConfig(next);
  recordAuditEvent({
    actorUid: params.actorUid,
    action: 'ADMIN_ACTION',
    targetId: params.adminId,
    summary: `Super Admin admin statusunu dəyişdi (${params.adminId} -> ${params.status}${
      params.banDurationLabel ? `, ${params.banDurationLabel}` : ''
    })`,
  });
  return next;
}

export function banSubAdminAccount(params: {
  adminId: string;
  durationLabel: SanctionDurationLabel;
  reason: string;
  actorUid: string;
}): AdminSystemConfig {
  return setSubAdminStatus({
    adminId: params.adminId,
    status: 'banned',
    banDurationLabel: params.durationLabel,
    banReason: sanitizeText(params.reason, 220) || 'Super Admin qərarı',
    actorUid: params.actorUid,
  });
}

export function trackSubAdminSectionVisit(adminId: string, sectionLabel: string): void {
  if (!adminId || !sectionLabel) return;
  const current = loadAdminConfig();
  const existing = current.subAdmins.find((s) => s.id === adminId);
  if (!existing) return;
  const cleanLabel = sanitizeText(sectionLabel, 60);
  const visited = [cleanLabel, ...(existing.viewedSections ?? []).filter((v) => v !== cleanLabel)].slice(0, 10);
  saveAdminConfig({
    ...current,
    subAdmins: current.subAdmins.map((sa) =>
      sa.id === adminId ? { ...sa, lastViewedSection: cleanLabel, viewedSections: visited } : sa
    ),
  });
}

export function deleteSubAdminAccount(params: {
  adminId: string;
  actorUid: string;
}): AdminSystemConfig {
  const current = loadAdminConfig();
  const next: AdminSystemConfig = {
    ...current,
    subAdmins: current.subAdmins.filter((sa) => sa.id !== params.adminId),
    updatedAtIso: new Date().toISOString(),
    updatedByUid: params.actorUid,
  };
  saveAdminConfig(next);
  recordAuditEvent({
    actorUid: params.actorUid,
    action: 'ADMIN_ACTION',
    targetId: params.adminId,
    summary: `Super Admin admin hesabını sildi (${params.adminId})`,
  });
  return next;
}

export function touchSubAdminLastLogin(adminId: string): void {
  const current = loadAdminConfig();
  if (!current.subAdmins.some((s) => s.id === adminId)) return;
  saveAdminConfig({
    ...current,
    subAdmins: current.subAdmins.map((sa) =>
      sa.id === adminId ? { ...sa, lastLoginIso: new Date().toISOString() } : sa
    ),
  });
}

export function isUserSuspendedByAdmin(uid?: string): boolean {
  if (!uid) return false;
  return loadAdminConfig().suspendedUserUids.includes(uid);
}

export function setUserSuspendedByAdmin(params: {
  uid: string;
  suspended: boolean;
  actorUid: string;
}): AdminSystemConfig {
  const current = loadAdminConfig();
  const suspendedUserUids = params.suspended
    ? Array.from(new Set([...current.suspendedUserUids, params.uid]))
    : current.suspendedUserUids.filter((id) => id !== params.uid);
  const next: AdminSystemConfig = {
    ...current,
    suspendedUserUids,
    updatedAtIso: new Date().toISOString(),
    updatedByUid: params.actorUid,
  };
  saveAdminConfig(next);
  recordAuditEvent({
    actorUid: params.actorUid,
    action: 'ADMIN_ACTION',
    targetId: params.uid,
    summary: `İstifadəçi hesabı ${params.suspended ? 'bloklandı' : 'aktivləşdirildi'} (${params.uid})`,
  });
  return next;
}

export function adminReissueMissingReceipt(params: {
  entityType: 'job' | 'order' | 'wallet_tx';
  entityId: string;
  actorUid: string;
}): boolean {
  if (params.entityType === 'job') {
    issueEmployerFinalReceiptForJob(params.entityId);
    recordAuditEvent({
      actorUid: params.actorUid,
      action: 'ADMIN_ACTION',
      targetId: params.entityId,
      summary: `Admin itmiş/göndərilməmiş iş çekini yaratdı və göndərdi (${params.entityId})`,
    });
    return true;
  }
  if (params.entityType === 'order') {
    const order = loadMarketOrders().find((o) => o.id === params.entityId);
    if (!order) return false;
    issueWorkerMaterialWaybill({
      orderId: order.id,
      jobId: order.jobId,
      jobNumber: order.jobNumber,
      storeName: order.storeName,
      courierName: order.courierName,
      workerName: order.workerName,
      workerId: order.workerId,
      itemsSummary: order.itemsSummary,
    });
    recordAuditEvent({
      actorUid: params.actorUid,
      action: 'ADMIN_ACTION',
      targetId: params.entityId,
      summary: `Admin material qaiməsini təkrar göndərdi (${params.entityId})`,
    });
    return true;
  }
  const tx = loadWallet().transactions.find((t) => t.id === params.entityId);
  if (!tx) return false;
  const doc = issueWalletBankReceipt({
    txId: tx.id,
    title: tx.title,
    amountAzn: Math.abs(tx.amount),
    bankName: tx.bankName || tx.method.toUpperCase(),
    cardLast4: tx.cardLast4,
    actorUid: tx.actorUid,
    actorName: tx.actorName,
    actorIdCode: tx.actorIdCode,
  });
  markWalletTransactionReceiptIssued(tx.id, doc.docNumber);
  recordAuditEvent({
    actorUid: params.actorUid,
    action: 'ADMIN_ACTION',
    targetId: tx.id,
    summary: `Admin bank köçürməsi qaiməsini bərpa etdi (${doc.docNumber})`,
  });
  return true;
}

export type SanctionKind =
  | 'block'
  | 'ban_timed'
  | 'ban_permanent'
  | 'warning'
  | 'complaint'
  | 'deleted';

export type SanctionDurationLabel =
  | '1 saat'
  | '24 saat'
  | '7 gün'
  | '30 gün'
  | 'Ömürlük'
  | 'Xəbərdarlıq';

export interface UserSanctionRecord {
  id: string;
  targetUid: string;
  targetName: string;
  targetIdCode?: string;
  kind: SanctionKind;
  durationLabel: SanctionDurationLabel;
  reason: string;
  createdAtIso: string;
  expiresAtIso?: string;
  active: boolean;
  actorUid: string;
}

function durationLabelToMs(label: SanctionDurationLabel): number | null {
  if (label === '1 saat') return 3600 * 1000;
  if (label === '24 saat') return 24 * 3600 * 1000;
  if (label === '7 gün') return 7 * 24 * 3600 * 1000;
  if (label === '30 gün') return 30 * 24 * 3600 * 1000;
  return null;
}

export function loadUserSanctions(): UserSanctionRecord[] {
  const raw = storageGet<unknown>(USER_SANCTIONS_KEY, []);
  return Array.isArray(raw) ? (raw as UserSanctionRecord[]) : [];
}

export function getActiveBlockingSanctionForUser(uid?: string): UserSanctionRecord | null {
  if (!uid) return null;
  const now = Date.now();
  const list = loadUserSanctions();
  for (const s of list) {
    if (!s.active || s.targetUid !== uid) continue;
    // Never allow an admin self-delete or self-ban record to lock out an account
    if (s.actorUid && s.actorUid === s.targetUid) continue;
    if (s.kind === 'warning' || s.kind === 'complaint') continue;
    if (s.expiresAtIso && new Date(s.expiresAtIso).getTime() <= now) continue;
    return s;
  }
  return null;
}

export function recoverSelfLockedAdminAccount(uid?: string): void {
  if (!uid) return;
  const sanctions = loadUserSanctions();
  const hasSelfLock = sanctions.some(
    (s) => s.active && s.targetUid === uid && s.actorUid === uid && s.kind !== 'warning'
  );
  if (hasSelfLock) {
    const cleaned = sanctions.map((s) =>
      s.active && s.targetUid === uid && s.actorUid === uid ? { ...s, active: false } : s
    );
    storageSet(USER_SANCTIONS_KEY, cleaned);
  }
  const hasExternalBlock = sanctions.some(
    (s) =>
      s.active &&
      s.targetUid === uid &&
      s.actorUid !== uid &&
      (s.kind === 'block' || s.kind === 'ban_timed' || s.kind === 'ban_permanent' || s.kind === 'deleted')
  );
  if (!hasExternalBlock && isUserSuspendedByAdmin(uid)) {
    setUserSuspendedByAdmin({ uid, suspended: false, actorUid: 'system_self_recovery' });
  }
}

export function adminApplyUserSanction(params: {
  targetUid: string;
  targetName: string;
  targetIdCode?: string;
  kind: SanctionKind;
  durationLabel: SanctionDurationLabel;
  reason: string;
  actorUid: string;
}): UserSanctionRecord {
  const now = Date.now();
  // Hard protection: an admin cannot block, ban, or delete their own account
  if (params.targetUid === params.actorUid && params.kind !== 'warning' && params.kind !== 'complaint') {
    recordAuditEvent({
      actorUid: params.actorUid,
      action: 'ADMIN_ACTION',
      targetId: params.targetUid,
      summary: `Öz hesabını silmək/bloklamaq cəhdi sistem tərəfindən bloklandı`,
    });
    return {
      id: `snc_blocked_${now}`,
      targetUid: params.targetUid,
      targetName: sanitizeText(params.targetName, 80) || params.targetUid,
      targetIdCode: params.targetIdCode,
      kind: params.kind,
      durationLabel: params.durationLabel,
      reason: 'Admin öz hesabını silə və ya bloklaya bilməz',
      createdAtIso: new Date(now).toISOString(),
      active: false,
      actorUid: params.actorUid,
    };
  }
  const durationMs = durationLabelToMs(params.durationLabel);
  const record: UserSanctionRecord = {
    id: `snc_${now}_${Math.random().toString(36).slice(2, 6)}`,
    targetUid: params.targetUid,
    targetName: sanitizeText(params.targetName, 80) || params.targetUid,
    targetIdCode: params.targetIdCode,
    kind: params.kind,
    durationLabel: params.durationLabel,
    reason: sanitizeText(params.reason, 280) || 'İdarə Heyəti qərarı',
    createdAtIso: new Date(now).toISOString(),
    expiresAtIso:
      params.kind === 'ban_timed' && durationMs
        ? new Date(now + durationMs).toISOString()
        : undefined,
    active: true,
    actorUid: params.actorUid,
  };

  const next = [record, ...loadUserSanctions()];
  storageSet(USER_SANCTIONS_KEY, next.slice(0, 500));

  if (
    params.kind === 'block' ||
    params.kind === 'ban_timed' ||
    params.kind === 'ban_permanent' ||
    params.kind === 'deleted'
  ) {
    setUserSuspendedByAdmin({
      uid: params.targetUid,
      suspended: true,
      actorUid: params.actorUid,
    });
  } else {
    notifyStateChange();
  }

  if (params.kind === 'warning' || params.kind === 'complaint') {
    sendExecutiveLetter({
      title:
        params.kind === 'warning'
          ? 'İdarə Heyəti Xəbərdarlığı'
          : 'Qeydə Alınmış Şikayət Bildirişi',
      body: `Səbəb: ${record.reason}`,
      kind: 'warning',
      targetScope: 'user',
      targetUserUid: params.targetUid,
      senderName: 'WorkLife İdarə Heyəti',
      senderRole: 'admin',
      actorUid: params.actorUid,
    });
  }

  recordAuditEvent({
    actorUid: params.actorUid,
    action: 'ADMIN_ACTION',
    targetId: params.targetUid,
    summary: `Sanksiya (${params.kind} · ${params.durationLabel}): ${record.targetName} — ${record.reason}`,
  });

  return record;
}

export function adminLiftUserSanction(
  sanctionId: string,
  actorUid: string
): UserSanctionRecord[] {
  const list = loadUserSanctions();
  const target = list.find((s) => s.id === sanctionId);
  const next = list.map((s) => (s.id === sanctionId ? { ...s, active: false } : s));
  storageSet(USER_SANCTIONS_KEY, next);
  if (target) {
    const stillBlocked = next.some(
      (s) =>
        s.active &&
        s.targetUid === target.targetUid &&
        (s.kind === 'block' || s.kind === 'ban_timed' || s.kind === 'ban_permanent' || s.kind === 'deleted')
    );
    if (!stillBlocked) {
      setUserSuspendedByAdmin({
        uid: target.targetUid,
        suspended: false,
        actorUid,
      });
    }
    recordAuditEvent({
      actorUid,
      action: 'ADMIN_ACTION',
      targetId: target.targetUid,
      summary: `Sanksiya ləğv edildi (${sanctionId})`,
    });
  }
  notifyStateChange();
  return next;
}

export function adminDeleteUserAccountPermanently(
  uid: string,
  displayName: string,
  actorUid: string,
  reason = 'İdarə Heyəti tərəfindən qeydiyyat silindi'
): void {
  if (uid === actorUid) {
    recordAuditEvent({
      actorUid,
      action: 'ADMIN_ACTION',
      targetId: uid,
      summary: `Öz admin hesabını silmək cəhdi rədd edildi (${displayName})`,
    });
    return;
  }
  adminApplyUserSanction({
    targetUid: uid,
    targetName: displayName,
    kind: 'deleted',
    durationLabel: 'Ömürlük',
    reason,
    actorUid,
  });
  const dirKey = 'worklife_user_directory_v1';
  const raw = storageGet<Array<{ uid: string }>>(dirKey, []);
  if (Array.isArray(raw)) {
    storageSet(
      dirKey,
      raw.filter((u) => u.uid !== uid)
    );
  }
  const presenceKey = 'worklife_online_presence_v1';
  const presenceRaw = storageGet<Record<string, unknown>>(presenceKey, {});
  if (presenceRaw && typeof presenceRaw === 'object' && uid in presenceRaw) {
    const nextPresence = { ...presenceRaw };
    delete nextPresence[uid];
    storageSet(presenceKey, nextPresence);
  }
  recordAuditEvent({
    actorUid,
    action: 'ADMIN_ACTION',
    targetId: uid,
    summary: `İstifadəçi qeydiyyatı silindi: ${displayName} (${uid})`,
  });
  notifyStateChange();
}

export interface AdminUserChatRecord {
  id: string;
  source: 'job_chat' | 'direct_chat' | 'market_chat' | 'support';
  threadLabel: string;
  senderName: string;
  senderRole: string;
  text: string;
  timeIso: string;
}

export function adminLoadAllChatsForUser(
  uid: string,
  displayName?: string
): AdminUserChatRecord[] {
  const results: AdminUserChatRecord[] = [];
  const cleanName = (displayName || '').trim().toLowerCase();
  const userJobs = loadJobs().filter(
    (j) =>
      j.employerId === uid ||
      j.selectedWorkerId === uid ||
      j.reservations.some((r) => r.workerId === uid)
  );
  const userJobThreadIds = new Set(userJobs.map((j) => j.id));

  // 1. Job threads
  const threadsMap = storageGet<Record<string, JobChatMessage[]>>(CHAT_THREADS_KEY, {});
  if (threadsMap && typeof threadsMap === 'object') {
    for (const [threadId, msgs] of Object.entries(threadsMap)) {
      if (!Array.isArray(msgs)) continue;
      const involvesUser =
        userJobThreadIds.has(threadId) ||
        msgs.some(
          (m) =>
            m.senderId === uid ||
            (cleanName && m.senderName.toLowerCase() === cleanName)
        );
      if (!involvesUser) continue;
      for (const m of msgs) {
        results.push({
          id: m.id,
          source: 'job_chat',
          threadLabel: `Elan Çatı (${threadId})`,
          senderName: m.senderName,
          senderRole: m.senderRole,
          text: m.deleted ? '[Silinib]' : m.text,
          timeIso: m.createdAtIso,
        });
      }
    }
  }

  // 2. Direct personal messages
  for (const thread of loadPersonalMessageThreads()) {
    const involvesUser =
      thread.peerId === uid ||
      (cleanName && thread.peerName.toLowerCase() === cleanName) ||
      thread.messages.some(
        (m) =>
          m.senderId === uid ||
          (cleanName && m.senderName.toLowerCase() === cleanName)
      );
    if (!involvesUser) continue;
    for (const m of thread.messages) {
      results.push({
        id: m.id,
        source: 'direct_chat',
        threadLabel: `Şəxsi Yazışma · ${thread.peerName}`,
        senderName: m.senderName,
        senderRole: thread.peerRoleLabel || 'İstifadəçi',
        text: m.deleted ? '[Silinib]' : m.text,
        timeIso: m.createdAtIso,
      });
    }
  }

  // 3. Market order chats
  for (const ord of loadMarketOrders()) {
    const involvesUser =
      ord.workerId === uid ||
      (cleanName &&
        (ord.workerName.toLowerCase() === cleanName ||
          ord.employerName.toLowerCase() === cleanName));
    if (!involvesUser) continue;
    for (let i = 0; i < ord.messages.length; i++) {
      const m = ord.messages[i];
      results.push({
        id: `${ord.id}_msg_${i}`,
        source: 'market_chat',
        threadLabel: `Market Çatı · ${ord.storeName}`,
        senderName: m.sender,
        senderRole: m.sender,
        text: m.text,
        timeIso: ord.createdAtIso,
      });
    }
  }

  // 4. Support chat messages
  const supMsgs = loadSupportMessages();
  if (supMsgs.length > 0 && uid) {
    for (const s of supMsgs) {
      if (s.id === 'sup-init-1') continue;
      results.push({
        id: s.id,
        source: 'support',
        threadLabel: `Canlı Dəstək${s.ticketId ? ` (#${s.ticketId})` : ''}`,
        senderName: s.from === 'user' ? displayName || uid : 'Operator',
        senderRole: s.from,
        text: s.text,
        timeIso: s.time,
      });
    }
  }

  return results;
}

export function adminUpdateCourierCalloutStatus(
  calloutId: string,
  action: 'stop' | 'delete',
  actorUid: string
): void {
  const list = loadCourierCallouts();
  const target = list.find((c) => c.id === calloutId);
  const next =
    action === 'delete'
      ? list.filter((c) => c.id !== calloutId)
      : list.map((c) => (c.id === calloutId ? { ...c, status: 'arrived' as const } : c));
  storageSet(COURIER_CALLOUTS_KEY, next);
  notifyStateChange();
  recordAuditEvent({
    actorUid,
    action: 'ADMIN_ACTION',
    targetId: calloutId,
    summary: `Kuryer çağırışı ${action === 'delete' ? 'silindi' : 'dayandırıldı'}: ${target?.courierName || calloutId}`,
  });
}

export interface OperatorInternalNote {
  id: string;
  text: string;
  author: string;
  createdAtIso: string;
}

export interface SupportOperatorRecord {
  id: string;
  name: string;
  login: string;
  status: 'online' | 'busy' | 'offline' | 'suspended';
  answeredCount: number;
  avgResponseSec: number;
  lastActiveIso: string;
  assignedTickets: string[];
  internalNotes: OperatorInternalNote[];
}

export function loadSupportOperators(): SupportOperatorRecord[] {
  const raw = storageGet<unknown>(SUPPORT_OPERATORS_KEY, []);
  return Array.isArray(raw) ? (raw as SupportOperatorRecord[]) : [];
}

function saveSupportOperators(next: SupportOperatorRecord[]): void {
  storageSet(SUPPORT_OPERATORS_KEY, next);
  notifyStateChange();
}

export function createSupportOperator(params: {
  name: string;
  login: string;
  actorUid: string;
}): { ok: boolean; operator?: SupportOperatorRecord; error?: string } {
  const cleanName = sanitizeText(params.name, 70);
  const cleanLogin = sanitizeText(params.login, 50).toLowerCase();
  if (!cleanName || !cleanLogin) {
    return { ok: false, error: 'Operator adı və loqin daxil edin.' };
  }
  const current = loadSupportOperators();
  if (current.some((op) => op.login === cleanLogin)) {
    return { ok: false, error: 'Bu operator loqini artıq mövcuddur.' };
  }
  const created: SupportOperatorRecord = {
    id: `opr_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    name: cleanName,
    login: cleanLogin,
    status: 'online',
    answeredCount: 0,
    avgResponseSec: 28,
    lastActiveIso: new Date().toISOString(),
    assignedTickets: [],
    internalNotes: [],
  };
  saveSupportOperators([created, ...current]);
  recordAuditEvent({
    actorUid: params.actorUid,
    action: 'ADMIN_ACTION',
    targetId: created.id,
    summary: `Super Admin operator əlavə etdi: ${created.name} (${created.login})`,
  });
  return { ok: true, operator: created };
}

export function updateSupportOperatorStatus(params: {
  operatorId: string;
  status: SupportOperatorRecord['status'];
  actorUid: string;
}): SupportOperatorRecord[] {
  const next = loadSupportOperators().map((op) =>
    op.id === params.operatorId
      ? { ...op, status: params.status, lastActiveIso: new Date().toISOString() }
      : op
  );
  saveSupportOperators(next);
  recordAuditEvent({
    actorUid: params.actorUid,
    action: 'ADMIN_ACTION',
    targetId: params.operatorId,
    summary: `Super Admin operator statusunu dəyişdi (${params.operatorId} -> ${params.status})`,
  });
  return next;
}

export function deleteSupportOperator(params: {
  operatorId: string;
  actorUid: string;
}): SupportOperatorRecord[] {
  const next = loadSupportOperators().filter((op) => op.id !== params.operatorId);
  saveSupportOperators(next);
  recordAuditEvent({
    actorUid: params.actorUid,
    action: 'ADMIN_ACTION',
    targetId: params.operatorId,
    summary: `Super Admin operatoru sildi (${params.operatorId})`,
  });
  return next;
}

export function addOperatorInternalNote(params: {
  operatorId: string;
  text: string;
  author: string;
  actorUid: string;
}): SupportOperatorRecord[] {
  const clean = sanitizeText(params.text, 240);
  if (!clean) return loadSupportOperators();
  const note: OperatorInternalNote = {
    id: `opnote_${Date.now()}`,
    text: clean,
    author: sanitizeText(params.author, 50) || 'Super Admin',
    createdAtIso: new Date().toISOString(),
  };
  const next = loadSupportOperators().map((op) =>
    op.id === params.operatorId
      ? { ...op, internalNotes: [note, ...op.internalNotes].slice(0, 20) }
      : op
  );
  saveSupportOperators(next);
  recordAuditEvent({
    actorUid: params.actorUid,
    action: 'ADMIN_ACTION',
    targetId: params.operatorId,
    summary: `Super Admin operatora daxili təlimat qeydi yazdı (${params.operatorId})`,
  });
  return next;
}

export function reassignSupportTicket(params: {
  operatorId: string;
  ticketId: string;
  actorUid: string;
}): SupportOperatorRecord[] {
  const next = loadSupportOperators().map((op) =>
    op.id === params.operatorId
      ? {
          ...op,
          assignedTickets: Array.from(new Set([params.ticketId, ...op.assignedTickets])),
          answeredCount: op.answeredCount + 1,
          lastActiveIso: new Date().toISOString(),
        }
      : op
  );
  saveSupportOperators(next);
  recordAuditEvent({
    actorUid: params.actorUid,
    action: 'ADMIN_ACTION',
    targetId: params.operatorId,
    summary: `Müraciət operatora yönləndirildi (${params.ticketId} -> ${params.operatorId})`,
  });
  return next;
}

export function toggleMaintenanceBanner(params: {
  enabled: boolean;
  message?: string;
  actorUid: string;
}): AdminSystemConfig {
  return updateAdminSystemSettings({
    settings: {
      maintenanceBanner: params.enabled
        ? sanitizeText(params.message || 'Sistemdə qısa texniki baxım işləri aparılır.', 200)
        : '',
    },
    actorUid: params.actorUid,
  });
}

export function toggleProfessionEnabledByAdmin(params: {
  professionId: string;
  enabled: boolean;
  actorUid: string;
}): AdminSystemConfig {
  const current = loadAdminConfig();
  const prevDisabled = Array.isArray(current.systemSettings.disabledProfessionIds)
    ? current.systemSettings.disabledProfessionIds
    : [];
  const nextDisabled = params.enabled
    ? prevDisabled.filter((id) => id !== params.professionId)
    : Array.from(new Set([...prevDisabled, params.professionId]));
  const next = updateAdminSystemSettings({
    settings: { disabledProfessionIds: nextDisabled },
    actorUid: params.actorUid,
  });
  recordAuditEvent({
    actorUid: params.actorUid,
    action: 'ADMIN_ACTION',
    targetId: `profession_${params.professionId}`,
    summary: `Peşə paneli (${params.professionId}): ${params.enabled ? 'Aktiv' : 'Deaktiv'}`,
  });
  return next;
}

export function resetAllAdminTextOverrides(actorUid: string): AdminSystemConfig {
  const current = loadAdminConfig();
  const next: AdminSystemConfig = {
    ...current,
    textOverrides: {},
    updatedAtIso: new Date().toISOString(),
    updatedByUid: actorUid,
  };
  saveAdminConfig(next);
  recordAuditEvent({
    actorUid,
    action: 'ADMIN_ACTION',
    targetId: 'text_overrides_reset_all',
    summary: 'İdarə heyəti bütün xüsusi mətn dəyişikliklərini sıfırladı',
  });
  return next;
}

export function saveAdminCustomBlock(params: {
  id?: string;
  title: string;
  description: string;
  targetRole: AdminCustomBlock['targetRole'];
  placement: AdminCustomBlock['placement'];
  accent: AdminCustomBlock['accent'];
  active?: boolean;
  actorUid: string;
}): AdminSystemConfig {
  const current = loadAdminConfig();
  const cleanTitle = sanitizeText(params.title, 120);
  const cleanDesc = sanitizeText(params.description, 320);
  if (!cleanTitle) return current;

  const existing = params.id
    ? current.customBlocks.find((b) => b.id === params.id)
    : undefined;

  let nextBlocks: AdminCustomBlock[];
  if (existing) {
    nextBlocks = current.customBlocks.map((b) =>
      b.id === existing.id
        ? {
            ...b,
            title: cleanTitle,
            description: cleanDesc,
            targetRole: params.targetRole,
            placement: params.placement,
            accent: params.accent,
            active: params.active ?? b.active,
          }
        : b
    );
  } else {
    const maxOrder = current.customBlocks.reduce((m, b) => Math.max(m, b.order), 0);
    const created: AdminCustomBlock = {
      id: `blk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      title: cleanTitle,
      description: cleanDesc,
      targetRole: params.targetRole,
      placement: params.placement,
      accent: params.accent,
      active: params.active ?? true,
      order: maxOrder + 1,
      createdAtIso: new Date().toISOString(),
    };
    nextBlocks = [...current.customBlocks, created];
  }

  const next: AdminSystemConfig = {
    ...current,
    customBlocks: nextBlocks,
    updatedAtIso: new Date().toISOString(),
    updatedByUid: params.actorUid,
  };
  saveAdminConfig(next);
  recordAuditEvent({
    actorUid: params.actorUid,
    action: 'ADMIN_ACTION',
    targetId: existing?.id || 'custom_block_new',
    summary: `${existing ? 'Dinamik blok yeniləndi' : 'Yeni dinamik blok yaradıldı'}: ${cleanTitle}`,
  });
  return next;
}

export function toggleAdminCustomBlock(params: {
  blockId: string;
  actorUid: string;
}): AdminSystemConfig {
  const current = loadAdminConfig();
  const nextBlocks = current.customBlocks.map((b) =>
    b.id === params.blockId ? { ...b, active: !b.active } : b
  );
  const next: AdminSystemConfig = {
    ...current,
    customBlocks: nextBlocks,
    updatedAtIso: new Date().toISOString(),
    updatedByUid: params.actorUid,
  };
  saveAdminConfig(next);
  recordAuditEvent({
    actorUid: params.actorUid,
    action: 'ADMIN_ACTION',
    targetId: params.blockId,
    summary: `Dinamik blok statusu dəyişdirildi (${params.blockId})`,
  });
  return next;
}

export function reorderAdminCustomBlock(params: {
  blockId: string;
  direction: -1 | 1;
  actorUid: string;
}): AdminSystemConfig {
  const current = loadAdminConfig();
  const sorted = [...current.customBlocks].sort((a, b) => a.order - b.order);
  const idx = sorted.findIndex((b) => b.id === params.blockId);
  const targetIdx = idx + params.direction;
  if (idx === -1 || targetIdx < 0 || targetIdx >= sorted.length) return current;
  [sorted[idx], sorted[targetIdx]] = [sorted[targetIdx], sorted[idx]];
  const normalized = sorted.map((b, i) => ({ ...b, order: i + 1 }));
  const next: AdminSystemConfig = {
    ...current,
    customBlocks: normalized,
    updatedAtIso: new Date().toISOString(),
    updatedByUid: params.actorUid,
  };
  saveAdminConfig(next);
  recordAuditEvent({
    actorUid: params.actorUid,
    action: 'ADMIN_ACTION',
    targetId: params.blockId,
    summary: `Dinamik blok sırası yeniləndi (${params.blockId})`,
  });
  return next;
}

export function deleteAdminCustomBlock(params: {
  blockId: string;
  actorUid: string;
}): AdminSystemConfig {
  const current = loadAdminConfig();
  const nextBlocks = current.customBlocks
    .filter((b) => b.id !== params.blockId)
    .sort((a, b) => a.order - b.order)
    .map((b, i) => ({ ...b, order: i + 1 }));
  const next: AdminSystemConfig = {
    ...current,
    customBlocks: nextBlocks,
    updatedAtIso: new Date().toISOString(),
    updatedByUid: params.actorUid,
  };
  saveAdminConfig(next);
  recordAuditEvent({
    actorUid: params.actorUid,
    action: 'ADMIN_ACTION',
    targetId: params.blockId,
    summary: `Dinamik blok silindi (${params.blockId})`,
  });
  return next;
}

export function updateAdminFeatureControls(params: {
  controls: Partial<AdminFeatureControls>;
  actorUid: string;
}): AdminSystemConfig {
  const current = loadAdminConfig();
  const rawPct =
    params.controls.commissionPercent !== undefined
      ? Number(params.controls.commissionPercent)
      : current.featureControls.commissionPercent;
  const clampedPct = Number.isFinite(rawPct) ? Math.min(50, Math.max(0, rawPct)) : 5;
  const next: AdminSystemConfig = {
    ...current,
    featureControls: {
      ...current.featureControls,
      ...params.controls,
      commissionPercent: clampedPct,
    },
    updatedAtIso: new Date().toISOString(),
    updatedByUid: params.actorUid,
  };
  saveAdminConfig(next);
  recordAuditEvent({
    actorUid: params.actorUid,
    action: 'ADMIN_ACTION',
    targetId: 'feature_controls',
    summary: `Qlobal funksiya idarəetməsi yeniləndi`,
  });
  return next;
}

export function loadSystemErrors(): SystemErrorLogEntry[] {
  const list = storageGet<SystemErrorLogEntry[]>(SYSTEM_ERRORS_KEY, []);
  return Array.isArray(list) ? list : [];
}

export function recordSystemError(params: {
  source: SystemErrorLogEntry['source'];
  severity: SystemErrorLogEntry['severity'];
  title: string;
  details: string;
}): SystemErrorLogEntry[] {
  const current = loadSystemErrors();
  const entry: SystemErrorLogEntry = {
    id: `syserr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    source: params.source,
    severity: params.severity,
    title: sanitizeText(params.title, 140) || 'Sistem Xətası',
    details: sanitizeText(params.details, 400) || '',
    createdAtIso: new Date().toISOString(),
    resolved: false,
  };
  const next = [entry, ...current].slice(0, 120);
  storageSet(SYSTEM_ERRORS_KEY, next);
  notifyStateChange();
  return next;
}

export function resolveSystemError(params: {
  errorId: string;
  actorUid: string;
}): SystemErrorLogEntry[] {
  const nowIso = new Date().toISOString();
  const next = loadSystemErrors().map((err) =>
    err.id === params.errorId
      ? { ...err, resolved: true, resolvedByUid: params.actorUid, resolvedAtIso: nowIso }
      : err
  );
  storageSet(SYSTEM_ERRORS_KEY, next);
  notifyStateChange();
  recordAuditEvent({
    actorUid: params.actorUid,
    action: 'ADMIN_ACTION',
    targetId: params.errorId,
    summary: `Sistem xətası həll edildi (${params.errorId})`,
  });
  return next;
}

export function clearResolvedSystemErrors(actorUid: string): SystemErrorLogEntry[] {
  const next = loadSystemErrors().filter((err) => !err.resolved);
  storageSet(SYSTEM_ERRORS_KEY, next);
  notifyStateChange();
  recordAuditEvent({
    actorUid,
    action: 'ADMIN_ACTION',
    targetId: 'system_errors_cleanup',
    summary: 'Həll edilmiş sistem xətaları arxivdən təmizləndi',
  });
  return next;
}
