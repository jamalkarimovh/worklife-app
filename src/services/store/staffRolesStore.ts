import {
  hashScopedSecret,
  isHashedSecret,
  recordAuditEvent,
  sanitizeText,
} from '../../core/security.ts';
import { storageGet, storageSet } from '../../core/storage.ts';
import { loadAdminConfig, sendExecutiveLetter } from './adminStore.ts';
import { notifyStateChange } from './eventBus.ts';

export const STAFF_ACCOUNTS_KEY = 'worklife_staff_accounts_v1';
export const STAFF_KYC_KEY = 'worklife_staff_kyc_v1';
export const STAFF_CAMPAIGNS_KEY = 'worklife_staff_campaigns_v1';
export const STAFF_DISPUTES_KEY = 'worklife_staff_disputes_v1';

export type StaffRoleId =
  | 'operator_dispatch_tech'
  | 'partner_kyc'
  | 'marketing_analytics'
  | 'hr_manager'
  | 'director'
  | 'finance_accounting'
  | 'moderation_safety'
  | 'dispute_legal'
  | 'security_cyber';

export interface StaffPermissionsMap {
  viewOverviewKpis: boolean;
  viewLiveSupportChats: boolean;
  replySupportChats: boolean;
  dispatchCouriersWorkers: boolean;
  viewSystemTelemetryErrors: boolean;
  toggleMaintenanceMode: boolean;
  viewUsersDirectory: boolean;
  verifyKycDocuments: boolean;
  manageMarketsCompanies: boolean;
  viewAnalyticsReports: boolean;
  sendMarketingCampaigns: boolean;
  exportPdfReports: boolean;
  viewFinanceTransfers: boolean;
  reissueReceipts: boolean;
  moderateJobsReviews: boolean;
  applyUserSanctions: boolean;
  resolveDisputesArbitration: boolean;
  manageStaffShiftsHr: boolean;
  viewExecutiveSummary: boolean;
  viewAuditLogs: boolean;
  manageCyberSecuritySoc: boolean;
}

export interface StaffPermissionMeta {
  key: keyof StaffPermissionsMap;
  label: string;
  desc: string;
  group: 'ops' | 'users' | 'finance' | 'governance';
}

export const STAFF_PERMISSION_META: StaffPermissionMeta[] = [
  {
    key: 'viewOverviewKpis',
    label: 'Əsas KPI və Sayğaclar',
    desc: 'Aktiv istifadəçi, elan və gündəlik göstəricilərə baxış',
    group: 'ops',
  },
  {
    key: 'viewLiveSupportChats',
    label: 'Canlı Dəstək Çatlarına Baxış',
    desc: 'İstifadəçi və usta müraciət növbəsini oxumaq',
    group: 'ops',
  },
  {
    key: 'replySupportChats',
    label: 'Dəstək Müraciətinə Cavab',
    desc: 'Canlı dəstək çatlarında istifadəçilərə cavab yazmaq',
    group: 'ops',
  },
  {
    key: 'dispatchCouriersWorkers',
    label: 'Kuryer & Usta Dispetçer Nəzarəti',
    desc: 'Aktiv çağırışları, yolda olan kuryerləri və elan yönləndirməsini idarə etmək',
    group: 'ops',
  },
  {
    key: 'viewSystemTelemetryErrors',
    label: 'Server Ping (ms) & Xəta Jurnalı',
    desc: 'Sistem yükü, gecikmə və xətaları izləmək/həll etmək',
    group: 'ops',
  },
  {
    key: 'toggleMaintenanceMode',
    label: 'Texniki Baxım Rejimi İdarəsi',
    desc: 'Tətbiq daxilində texniki baxım elanını açıb-bağlamaq',
    group: 'ops',
  },
  {
    key: 'viewUsersDirectory',
    label: 'İstifadəçi Kataloqu & Profillər',
    desc: 'İşsahibi, usta, kuryer profillərinə və əlaqə xanalarına baxmaq',
    group: 'users',
  },
  {
    key: 'verifyKycDocuments',
    label: 'KYC Sənəd & VÖEN Verifikasiyası',
    desc: 'Usta, kuryer və şirkət profillərinə "Təsdiqli ✓" vermək və ya rədd etmək',
    group: 'users',
  },
  {
    key: 'manageMarketsCompanies',
    label: 'Market, Satış Nöqtəsi & Şirkətlər',
    desc: 'Tərəfdaş obyektləri, marketləri və material sifarişlərini idarə etmək',
    group: 'users',
  },
  {
    key: 'viewAnalyticsReports',
    label: 'Tələb & Böyümə Analitikası',
    desc: 'Peşə, şəhər və aktivlik göstəricilərini təhlil etmək',
    group: 'users',
  },
  {
    key: 'sendMarketingCampaigns',
    label: 'Kampaniya & Bildiriş Göndərmə',
    desc: 'Rol və şəhərə görə hədəfli kampaniya/təklif məktubu yaymaq',
    group: 'users',
  },
  {
    key: 'exportPdfReports',
    label: 'PDF & JSON Hesabat İxracı',
    desc: 'Gündəlik və ya bölmə hesabatlarını PDF formatında yükləmək',
    group: 'finance',
  },
  {
    key: 'viewFinanceTransfers',
    label: 'Maliyyə, Balans & Çek Tarixçəsi',
    desc: 'Bank köçürmələri, cüzdan dövriyyəsi və çeklərə baxış',
    group: 'finance',
  },
  {
    key: 'reissueReceipts',
    label: 'Çatışmayan Qaimə & Çek Bərpası',
    desc: 'Xətalı və ya çatışmayan qaimələri yenidən yaratmaq',
    group: 'finance',
  },
  {
    key: 'moderateJobsReviews',
    label: 'Elan & Rəy Moderasiyası',
    desc: 'Uyğunsuz elanları və rəyləri düzəltmək və ya silmək',
    group: 'governance',
  },
  {
    key: 'applyUserSanctions',
    label: 'Xəbərdarlıq, Blok & Ban Sanksiyası',
    desc: 'Qayda pozan istifadəçilərə sanksiya və blok tətbiq etmək',
    group: 'governance',
  },
  {
    key: 'resolveDisputesArbitration',
    label: 'Mübahisə & Arbitraj Həlli',
    desc: 'Şikayət və ödəniş mübahisələri üzrə rəsmi qərar çıxarmaq',
    group: 'governance',
  },
  {
    key: 'manageStaffShiftsHr',
    label: 'HR Növbə & Heyət Performansı',
    desc: 'Əməkdaş növbələrini, KPI icra sayını və qeydləri idarə etmək',
    group: 'governance',
  },
  {
    key: 'viewExecutiveSummary',
    label: 'Direktor İcra Xülasəsi',
    desc: 'Bütün şöbələrin ümumi gəlir, böyümə və risk icmalı',
    group: 'governance',
  },
  {
    key: 'viewAuditLogs',
    label: 'Audit & Hərəkət Tarixçəsi',
    desc: 'Kriptoqrafik sistem audit qeydlərinə baxmaq',
    group: 'governance',
  },
  {
    key: 'manageCyberSecuritySoc',
    label: 'Kiber Təhlükəsizlik & SOC Müdafiəsi',
    desc: 'Kiber hücum monitorinqi, IP bloklama, audit zəncir təmiri və fövqəladə kilid idarəsi',
    group: 'governance',
  },
];

export interface StaffModuleDef {
  id: string;
  label: string;
  requiredPerm: keyof StaffPermissionsMap;
  accentHex: string;
}

export const STAFF_MODULE_DEFS: StaffModuleDef[] = [
  { id: 'support_chats', label: 'Canlı Dəstək', requiredPerm: 'viewLiveSupportChats', accentHex: '#38BDF8' },
  { id: 'dispatch', label: 'Dispetçer & Marşrut', requiredPerm: 'dispatchCouriersWorkers', accentHex: '#06B6D4' },
  { id: 'telemetry', label: 'Sistem & Xətalar', requiredPerm: 'viewSystemTelemetryErrors', accentHex: '#0EA5E9' },
  { id: 'kyc', label: 'KYC Yoxlama', requiredPerm: 'verifyKycDocuments', accentHex: '#F97316' },
  { id: 'partners', label: 'Market & Şirkət', requiredPerm: 'manageMarketsCompanies', accentHex: '#F59E0B' },
  { id: 'analytics', label: 'Analitika & PDF', requiredPerm: 'viewAnalyticsReports', accentHex: '#EC4899' },
  { id: 'campaigns', label: 'Kampaniyalar', requiredPerm: 'sendMarketingCampaigns', accentHex: '#D946EF' },
  { id: 'finance', label: 'Maliyyə & Çeklər', requiredPerm: 'viewFinanceTransfers', accentHex: '#10B981' },
  { id: 'moderation', label: 'Elan & Moderasiya', requiredPerm: 'moderateJobsReviews', accentHex: '#EF4444' },
  { id: 'disputes', label: 'Mübahisə & Arbitraj', requiredPerm: 'resolveDisputesArbitration', accentHex: '#A855F7' },
  { id: 'hr', label: 'HR & Növbələr', requiredPerm: 'manageStaffShiftsHr', accentHex: '#14B8A6' },
  { id: 'executive', label: 'Direktor İcmalı', requiredPerm: 'viewExecutiveSummary', accentHex: '#FACC15' },
  { id: 'security_soc', label: 'Kiber Təhlükəsizlik (SOC)', requiredPerm: 'manageCyberSecuritySoc', accentHex: '#22D3EE' },
];

export interface StaffRoleTemplate {
  roleId: StaffRoleId;
  title: string;
  shortTitle: string;
  deptName: string;
  accentHex: string;
  mergedFrom?: string;
  summary: string;
  defaultLogin: string;
  defaultPasswordHash: string;
  defaultFullName: string;
  defaultShift: string;
  defaultPerms: Array<keyof StaffPermissionsMap>;
  defaultModules: string[];
}

export const LEGACY_DEMO_STAFF_NAMES: Record<string, StaffRoleId> = {
  'Rəşad Əməliyyat (Operator)': 'operator_dispatch_tech',
  'Aygün Tərəfdaşlıq (KYC)': 'partner_kyc',
  'Nərmin Marketinq': 'marketing_analytics',
  'Günel HR Menecer': 'hr_manager',
  'Kamran Direktor': 'director',
  'Elçin Maliyyə': 'finance_accounting',
  'Tural Moderator': 'moderation_safety',
  'Fəridə Hüquq': 'dispute_legal',
};

export const STAFF_ROLE_TEMPLATES: Record<StaffRoleId, StaffRoleTemplate> = {
  operator_dispatch_tech: {
    roleId: 'operator_dispatch_tech',
    title: 'Dəstək, Dispetçer & Texniki Sistem Operatoru',
    shortTitle: 'Operator & Dispetçer',
    deptName: 'Mərkəzi Əməliyyat',
    accentHex: '#38BDF8',
    mergedFrom: 'Dəstək Operatoru + Dispetçer/Logistika + Texniki Sistem Nəzarətçisi',
    summary:
      'Canlı çatlara cavab verir, sahədəki kuryer-usta marşrutlarını yönləndirir, server ms sürətini və texniki baxım rejimini izləyir.',
    defaultLogin: '*operator*',
    defaultPasswordHash: 'sha256$2aaceb8af5cb5063a078cbe3d1f40906db88d119e9ff93761029768ed97c29ec',
    defaultFullName: 'Operator & Dispetçer',
    defaultShift: '09:00–18:00',
    defaultPerms: [
      'viewOverviewKpis',
      'viewLiveSupportChats',
      'replySupportChats',
      'dispatchCouriersWorkers',
      'viewSystemTelemetryErrors',
      'toggleMaintenanceMode',
      'viewUsersDirectory',
    ],
    defaultModules: ['support_chats', 'dispatch', 'telemetry'],
  },
  partner_kyc: {
    roleId: 'partner_kyc',
    title: 'Tərəfdaşlıq & Verifikasiya (KYC) Meneceri',
    shortTitle: 'Tərəfdaş & KYC',
    deptName: 'Tərəfdaşlıq & Yoxlama',
    accentHex: '#F97316',
    mergedFrom: 'Market & Şirkət Tərəfdaşlığı + KYC Sənəd Yoxlaması',
    summary:
      'Usta, kuryer və şirkətlərin sənəd/VÖEN verifikasiyasını aparır ("Təsdiqli ✓"), yeni market və obyektləri qoşur.',
    defaultLogin: '*partner1*',
    defaultPasswordHash: 'sha256$59b087e5e7efa7c09ce8699506b850f997309aff85ae18ef4e981089fb863b64',
    defaultFullName: 'Tərəfdaşlıq & KYC Meneceri',
    defaultShift: '09:00–18:00',
    defaultPerms: [
      'viewOverviewKpis',
      'viewUsersDirectory',
      'verifyKycDocuments',
      'manageMarketsCompanies',
    ],
    defaultModules: ['kyc', 'partners'],
  },
  marketing_analytics: {
    roleId: 'marketing_analytics',
    title: 'Marketinq, Bildiriş & Analitika Meneceri',
    shortTitle: 'Marketinq & Analitika',
    deptName: 'Böyümə & Analitika',
    accentHex: '#EC4899',
    mergedFrom: 'Marketinq & Bildiriş Meneceri + Analitik & Hesabat Mütəxəssisi',
    summary:
      'Şəhər/peşə statistikasını analiz edir, hədəfli kampaniya bildirişləri göndərir və PDF analitik hesabatlar ixrac edir.',
    defaultLogin: '*marketinganalitika*',
    defaultPasswordHash: 'sha256$aae4c9c2670e70a49764c115e87e1f3d703fb02f815c25cbc272f5e04505990e',
    defaultFullName: 'Marketinq & Analitika Meneceri',
    defaultShift: '10:00–19:00',
    defaultPerms: [
      'viewOverviewKpis',
      'viewAnalyticsReports',
      'sendMarketingCampaigns',
      'exportPdfReports',
    ],
    defaultModules: ['analytics', 'campaigns'],
  },
  hr_manager: {
    roleId: 'hr_manager',
    title: 'HR (İnsan Resursları) Meneceri',
    shortTitle: 'HR Menecer',
    deptName: 'İnsan Resursları',
    accentHex: '#14B8A6',
    summary:
      'Şöbə əməkdaşlarının iş qrafikini, növbələrini, KPI icra göstəricilərini və yeni kadr sənədləşməsini izləyir.',
    defaultLogin: '*hr1*',
    defaultPasswordHash: 'sha256$70ae40d84721a746a0fb721d9c23227790b47d37e9f3bf21a099e32ed2e5b11b',
    defaultFullName: 'HR & Heyət Meneceri',
    defaultShift: '09:00–18:00',
    defaultPerms: [
      'viewOverviewKpis',
      'manageStaffShiftsHr',
      'viewUsersDirectory',
      'verifyKycDocuments',
    ],
    defaultModules: ['hr', 'kyc'],
  },
  director: {
    roleId: 'director',
    title: 'Direktor',
    shortTitle: 'Direktor',
    deptName: 'Ali Rəhbərlik',
    accentHex: '#FACC15',
    summary:
      'Bütün şöbələrin yekun performansını, ümumi maliyyə dövriyyəsini, risk xətalarını və audit qeydlərini oxuyur.',
    defaultLogin: '*direktor*',
    defaultPasswordHash: 'sha256$a077609f22f9aae97300cddc7c0eba036e484c2346d51bc16b5d892cc3880a55',
    defaultFullName: 'Direktor',
    defaultShift: 'Tam Nəzarət',
    defaultPerms: [
      'viewOverviewKpis',
      'viewExecutiveSummary',
      'viewAnalyticsReports',
      'viewFinanceTransfers',
      'exportPdfReports',
      'viewAuditLogs',
      'manageStaffShiftsHr',
      'viewUsersDirectory',
    ],
    defaultModules: ['executive', 'analytics', 'finance', 'hr'],
  },
  finance_accounting: {
    roleId: 'finance_accounting',
    title: 'Maliyyə & Mühasibat Mütəxəssisi',
    shortTitle: 'Maliyyə & Mühasibat',
    deptName: 'Maliyyə Şöbəsi',
    accentHex: '#10B981',
    summary:
      'Bank köçürmələrini, cüzdan dövriyyəsini, göndərilmiş və çatışmayan qaimə/çekləri nəzarətdə saxlayır.',
    defaultLogin: '*maliyye1*',
    defaultPasswordHash: 'sha256$2daae4600a1b66fcdadfbac6912cad2daa9aae36d1edf8fbd519d31de3864c1e',
    defaultFullName: 'Maliyyə & Mühasibatlıq',
    defaultShift: '09:00–18:00',
    defaultPerms: [
      'viewOverviewKpis',
      'viewFinanceTransfers',
      'reissueReceipts',
      'exportPdfReports',
      'viewUsersDirectory',
    ],
    defaultModules: ['finance', 'analytics'],
  },
  moderation_safety: {
    roleId: 'moderation_safety',
    title: 'Moderasiya & Təhlükəsizlik Mütəxəssisi',
    shortTitle: 'Moderasiya',
    deptName: 'Təhlükəsizlik',
    accentHex: '#EF4444',
    summary:
      'Elan və rəylərdəki pozuntuları təmizləyir, qayda pozan istifadəçilərə xəbərdarlıq və müvəqqəti blok tətbiq edir.',
    defaultLogin: '*moderator1*',
    defaultPasswordHash: 'sha256$3b9cd1f2398783c004bcb2bc4c13409ecaa2ed9dd394abcb0cae14fc445f7854',
    defaultFullName: 'Moderasiya & Təhlükəsizlik',
    defaultShift: '12:00–21:00',
    defaultPerms: [
      'viewOverviewKpis',
      'moderateJobsReviews',
      'applyUserSanctions',
      'viewUsersDirectory',
    ],
    defaultModules: ['moderation', 'disputes'],
  },
  dispute_legal: {
    roleId: 'dispute_legal',
    title: 'Mübahisə & Hüquq Mütəxəssisi (Arbitraj)',
    shortTitle: 'Hüquq & Arbitraj',
    deptName: 'Hüquq & Arbitraj',
    accentHex: '#A855F7',
    summary:
      'İş sahibi–usta–kuryer mübahisələrini, ləğv edilmiş işləri və aşağı reytinqli şikayətləri hüquqi qərarla bağlayır.',
    defaultLogin: '*huquq1*',
    defaultPasswordHash: 'sha256$bde06ce7143d736bb674bd6430852666982203f60ae3ad6be360d1b8a9df923c',
    defaultFullName: 'Mübahisə & Hüquq (Arbitraj)',
    defaultShift: '09:00–18:00',
    defaultPerms: [
      'viewOverviewKpis',
      'resolveDisputesArbitration',
      'moderateJobsReviews',
      'viewUsersDirectory',
      'viewFinanceTransfers',
      'viewAuditLogs',
    ],
    defaultModules: ['disputes', 'moderation', 'finance'],
  },
  security_cyber: {
    roleId: 'security_cyber',
    title: 'Təhlükəsizlik & Kiber Müdafiə Mütəxəssisi (SOC)',
    shortTitle: 'Təhlükəsizlik',
    deptName: 'Kiber Təhlükəsizlik (SOC)',
    accentHex: '#22D3EE',
    summary:
      'Admin sistem göstəricilərini, kiber hücumları, şübhəli IP-ləri, kriptoqrafik audit zəncirini və fövqəladə kilidi idarə edir.',
    defaultLogin: '*tehlukesizlik*',
    defaultPasswordHash: 'sha256$54a7042a09fe3c02bc6c80c013ef8597b86f963264c424d9e65ed4054c7f2e4b',
    defaultFullName: 'Təhlükəsizlik & Kiber Müdafiə',
    defaultShift: '24/7 SOC Növbə',
    defaultPerms: [
      'viewOverviewKpis',
      'manageCyberSecuritySoc',
      'viewSystemTelemetryErrors',
      'viewAuditLogs',
      'applyUserSanctions',
      'toggleMaintenanceMode',
      'viewUsersDirectory',
      'exportPdfReports',
    ],
    defaultModules: ['security_soc', 'telemetry', 'moderation'],
  },
};

export interface StaffMemberAccount {
  id: string;
  fullName: string;
  roleId: StaffRoleId;
  login: string;
  password: string;
  status: 'active' | 'suspended';
  permissions: StaffPermissionsMap;
  moduleOrder: string[];
  hiddenModules: string[];
  shiftLabel?: string;
  notes?: string;
  handledCount: number;
  createdAtIso: string;
  createdByUid?: string;
  lastLoginIso?: string;
}

export interface KycVerificationRecord {
  targetUid: string;
  targetName: string;
  status: 'pending' | 'approved' | 'rejected';
  note?: string;
  updatedByUid: string;
  updatedAtIso: string;
}

export interface MarketingCampaignRecord {
  id: string;
  title: string;
  body: string;
  targetRole: string;
  city: string;
  createdByUid: string;
  createdAtIso: string;
}

export interface DisputeResolutionRecord {
  id: string;
  targetId: string;
  summary: string;
  decision: 'employer_favor' | 'worker_favor' | 'settled' | 'warning_issued';
  actorUid: string;
  createdAtIso: string;
}

export function createEmptyPermissionsMap(): StaffPermissionsMap {
  return {
    viewOverviewKpis: false,
    viewLiveSupportChats: false,
    replySupportChats: false,
    dispatchCouriersWorkers: false,
    viewSystemTelemetryErrors: false,
    toggleMaintenanceMode: false,
    viewUsersDirectory: false,
    verifyKycDocuments: false,
    manageMarketsCompanies: false,
    viewAnalyticsReports: false,
    sendMarketingCampaigns: false,
    exportPdfReports: false,
    viewFinanceTransfers: false,
    reissueReceipts: false,
    moderateJobsReviews: false,
    applyUserSanctions: false,
    resolveDisputesArbitration: false,
    manageStaffShiftsHr: false,
    viewExecutiveSummary: false,
    viewAuditLogs: false,
    manageCyberSecuritySoc: false,
  };
}

export function getDefaultPermissionsForRole(roleId: StaffRoleId): StaffPermissionsMap {
  const base = createEmptyPermissionsMap();
  const tpl = STAFF_ROLE_TEMPLATES[roleId] ?? STAFF_ROLE_TEMPLATES.operator_dispatch_tech;
  for (const key of tpl.defaultPerms) {
    base[key] = true;
  }
  return base;
}

export function getDefaultModuleOrderForRole(roleId: StaffRoleId): string[] {
  const tpl = STAFF_ROLE_TEMPLATES[roleId] ?? STAFF_ROLE_TEMPLATES.operator_dispatch_tech;
  const allIds = STAFF_MODULE_DEFS.map((m) => m.id);
  const ordered = [...tpl.defaultModules];
  for (const id of allIds) {
    if (!ordered.includes(id)) ordered.push(id);
  }
  return ordered;
}

function createSeedStaffAccounts(): StaffMemberAccount[] {
  const nowIso = '2026-12-01T09:00:00.000Z';
  return (Object.keys(STAFF_ROLE_TEMPLATES) as StaffRoleId[]).map((roleId) => {
    const tpl = STAFF_ROLE_TEMPLATES[roleId];
    return {
      id: `stf_default_${roleId}`,
      fullName: tpl.defaultFullName,
      roleId,
      login: tpl.defaultLogin,
      password: tpl.defaultPasswordHash,
      status: 'active',
      permissions: getDefaultPermissionsForRole(roleId),
      moduleOrder: getDefaultModuleOrderForRole(roleId),
      hiddenModules: [],
      shiftLabel: tpl.defaultShift,
      handledCount: 0,
      createdAtIso: nowIso,
      createdByUid: 'system_seed',
    };
  });
}

function normalizeStaffAccount(raw: Partial<StaffMemberAccount>): StaffMemberAccount {
  const roleId: StaffRoleId =
    raw.roleId && raw.roleId in STAFF_ROLE_TEMPLATES
      ? raw.roleId
      : 'operator_dispatch_tech';
  const defPerms = getDefaultPermissionsForRole(roleId);
  const allModIds = STAFF_MODULE_DEFS.map((m) => m.id);
  const rawOrder = Array.isArray(raw.moduleOrder)
    ? raw.moduleOrder.filter((id) => allModIds.includes(id))
    : getDefaultModuleOrderForRole(roleId);
  const dedupOrder = Array.from(new Set([...rawOrder, ...allModIds]));
    const rawLogin = sanitizeText(raw.login || STAFF_ROLE_TEMPLATES[roleId].defaultLogin, 60).toLowerCase();
    const rawPwd = String(raw.password || STAFF_ROLE_TEMPLATES[roleId].defaultPasswordHash);
    const LEGACY_OP_HASHES = new Set([
      'sha256$3255d432bf9763eacfbaf15c4b02ca3256e52ccfd2511df7a121b914545489dd',
      'sha256$60350c4e9c24fbc6a6f1bea4afbe01ce294868c854c450fea3311fea8db9dedd',
      'sha256$08c0973f414ee60161cab1d41e6d97e9c7cdc6f80d571197ec0eb362d21c8da5',
    ]);
    const isDefaultOperatorRecord =
      roleId === 'operator_dispatch_tech' &&
      (raw.id === 'stf_default_operator_dispatch_tech' || !raw.id);
    const isLegacyDefaultOperator = isDefaultOperatorRecord && rawLogin === '*operator1*';
    const isDefaultMarketingRecord =
      roleId === 'marketing_analytics' &&
      (raw.id === 'stf_default_marketing_analytics' ||
        !raw.id ||
        rawLogin === '*marketinq1*' ||
        rawPwd === 'sha256$290ef2fe67e596cb578d7a75345c1eaa724a9e4e43c2bd16b3d3a9a4b003e5d0');
    const isLegacyDefaultMarketing =
      isDefaultMarketingRecord &&
      (rawLogin === '*marketinq1*' ||
        rawPwd === 'sha256$290ef2fe67e596cb578d7a75345c1eaa724a9e4e43c2bd16b3d3a9a4b003e5d0' ||
        !isHashedSecret(rawPwd));
    const normalizedLogin = isLegacyDefaultOperator
      ? '*operator*'
      : isLegacyDefaultMarketing
        ? '*marketinganalitika*'
        : rawLogin;
    const shouldUpgradeDefaultOpPwd =
      isDefaultOperatorRecord &&
      (isLegacyDefaultOperator || !isHashedSecret(rawPwd) || LEGACY_OP_HASHES.has(rawPwd));
    const upgradedPwd = shouldUpgradeDefaultOpPwd
      ? STAFF_ROLE_TEMPLATES.operator_dispatch_tech.defaultPasswordHash
      : isLegacyDefaultMarketing
        ? STAFF_ROLE_TEMPLATES.marketing_analytics.defaultPasswordHash
        : rawPwd;
    const rawFullName = sanitizeText(raw.fullName || STAFF_ROLE_TEMPLATES[roleId].defaultFullName, 80);
    const resolvedFullName =
      rawFullName in LEGACY_DEMO_STAFF_NAMES
        ? STAFF_ROLE_TEMPLATES[roleId].defaultFullName
        : rawFullName;
    return {
    id: typeof raw.id === 'string' && raw.id ? raw.id : `stf_${roleId}`,
    fullName: resolvedFullName,
    roleId,
    login: normalizedLogin,
    password: isHashedSecret(upgradedPwd) ? upgradedPwd : hashScopedSecret(normalizedLogin, upgradedPwd),
    status: raw.status === 'suspended' ? 'suspended' : 'active',
    permissions: {
      ...defPerms,
      ...(raw.permissions && typeof raw.permissions === 'object' ? raw.permissions : {}),
    },
    moduleOrder: dedupOrder,
    hiddenModules: Array.isArray(raw.hiddenModules)
      ? raw.hiddenModules.filter((id) => allModIds.includes(id))
      : [],
    shiftLabel: raw.shiftLabel ? sanitizeText(raw.shiftLabel, 40) : STAFF_ROLE_TEMPLATES[roleId].defaultShift,
    notes: raw.notes ? sanitizeText(raw.notes, 240) : undefined,
    handledCount: typeof raw.handledCount === 'number' && Number.isFinite(raw.handledCount) ? raw.handledCount : 0,
    createdAtIso: typeof raw.createdAtIso === 'string' && raw.createdAtIso ? raw.createdAtIso : new Date().toISOString(),
    createdByUid: raw.createdByUid,
    lastLoginIso: raw.lastLoginIso,
  };
}

export function loadStaffAccounts(): StaffMemberAccount[] {
  const raw = storageGet<unknown>(STAFF_ACCOUNTS_KEY, null);
  const seed = createSeedStaffAccounts();
  if (!Array.isArray(raw) || raw.length === 0) {
    return seed;
  }
  const normalized = raw
    .filter((x): x is Partial<StaffMemberAccount> => Boolean(x && typeof x === 'object'))
    .map(normalizeStaffAccount);
  const existingRoles = new Set<StaffRoleId>(normalized.map((s) => s.roleId));
  for (const s of seed) {
    if (!existingRoles.has(s.roleId)) {
      normalized.push(s);
    }
  }
  return normalized;
}

export function saveStaffAccounts(accounts: StaffMemberAccount[]): void {
  storageSet(STAFF_ACCOUNTS_KEY, accounts.map(normalizeStaffAccount));
  notifyStateChange();
}

const STAFF_LOGIN_ALIASES: Record<string, StaffRoleId> = {
  '*marketinqanalitika*': 'marketing_analytics',
  marketinganalitika: 'marketing_analytics',
  marketinqanalitika: 'marketing_analytics',
  '*marketinq1*': 'marketing_analytics',
  tehlukesizlik: 'security_cyber',
  '*tehlukesizlik1*': 'security_cyber',
  '*security*': 'security_cyber',
  security: 'security_cyber',
};

export function findStaffAccountByLogin(login: string): StaffMemberAccount | null {
  const clean = login.trim().toLowerCase();
  if (!clean) return null;
  const accounts = loadStaffAccounts();
  const exact = accounts.find((s) => s.login === clean);
  if (exact) return exact;
  const aliasRole = STAFF_LOGIN_ALIASES[clean];
  if (aliasRole) {
    return accounts.find((s) => s.roleId === aliasRole) ?? null;
  }
  return null;
}

export function upsertStaffAccount(
  input: {
    id?: string;
    fullName: string;
    roleId: StaffRoleId;
    login: string;
    password: string;
    status?: 'active' | 'suspended';
    permissions: StaffPermissionsMap;
    moduleOrder?: string[];
    hiddenModules?: string[];
    shiftLabel?: string;
    notes?: string;
  },
  actorUid: string
): { ok: boolean; account?: StaffMemberAccount; error?: string } {
  const cleanName = sanitizeText(input.fullName, 80);
  const cleanLogin = sanitizeText(input.login, 60).toLowerCase();
  const cleanPwd = input.password.trim();
  const current = loadStaffAccounts();
  const existing = input.id ? current.find((s) => s.id === input.id) : undefined;
  const resolvedPassword = cleanPwd
    ? isHashedSecret(cleanPwd)
      ? cleanPwd
      : hashScopedSecret(cleanLogin, cleanPwd)
    : existing?.password ?? '';
  if (!cleanName || !cleanLogin || (!existing && cleanPwd.length < 4) || !resolvedPassword) {
    return { ok: false, error: 'Ad, loqin və ən azı 4 simvollu parol daxil edin.' };
  }

  const subAdmins = loadAdminConfig().subAdmins;
  if (
    cleanLogin === '*admin*' ||
    cleanLogin === '*superadmin*' ||
    cleanLogin === 'admin@worklife.az' ||
    cleanLogin === 'superadmin@worklife.az' ||
    subAdmins.some((sa) => sa.login === cleanLogin)
  ) {
    return { ok: false, error: 'Bu loqin Admin / Super Admin tərəfindən istifadə olunur.' };
  }

  const duplicate = current.find((s) => s.login === cleanLogin && s.id !== input.id);
  if (duplicate) {
    return { ok: false, error: `Bu loqin artıq "${duplicate.fullName}" üçün istifadə olunur.` };
  }

  const record = normalizeStaffAccount({
    id: existing?.id || `stf_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    fullName: cleanName,
    roleId: input.roleId,
    login: cleanLogin,
    password: resolvedPassword,
    status: input.status ?? existing?.status ?? 'active',
    permissions: input.permissions,
    moduleOrder: input.moduleOrder ?? existing?.moduleOrder ?? getDefaultModuleOrderForRole(input.roleId),
    hiddenModules: input.hiddenModules ?? existing?.hiddenModules ?? [],
    shiftLabel: input.shiftLabel ?? existing?.shiftLabel ?? STAFF_ROLE_TEMPLATES[input.roleId].defaultShift,
    notes: input.notes ?? existing?.notes,
    handledCount: existing?.handledCount ?? 0,
    createdAtIso: existing?.createdAtIso ?? new Date().toISOString(),
    createdByUid: existing?.createdByUid ?? actorUid,
    lastLoginIso: existing?.lastLoginIso,
  });

  const next = existing
    ? current.map((s) => (s.id === existing.id ? record : s))
    : [record, ...current];
  saveStaffAccounts(next);
  recordAuditEvent({
    actorUid,
    action: 'ADMIN_ACTION',
    targetId: record.id,
    summary: `${existing ? 'Vəzifə səlahiyyətləri yeniləndi' : 'Yeni şöbə əməkdaşı yaradıldı'}: ${record.fullName} (${STAFF_ROLE_TEMPLATES[record.roleId].shortTitle})`,
  });
  return { ok: true, account: record };
}

export function deleteStaffAccount(staffId: string, actorUid: string): StaffMemberAccount[] {
  const current = loadStaffAccounts();
  const target = current.find((s) => s.id === staffId);
  const next = current.filter((s) => s.id !== staffId);
  saveStaffAccounts(next);
  if (target) {
    recordAuditEvent({
      actorUid,
      action: 'ADMIN_ACTION',
      targetId: staffId,
      summary: `Şöbə əməkdaşı silindi: ${target.fullName} (${target.login})`,
    });
  }
  return next;
}

export function touchStaffLastLogin(staffId: string): void {
  const current = loadStaffAccounts();
  if (!current.some((s) => s.id === staffId)) return;
  saveStaffAccounts(
    current.map((s) =>
      s.id === staffId ? { ...s, lastLoginIso: new Date().toISOString() } : s
    )
  );
}

export function incrementStaffHandledCount(staffId: string): void {
  const current = loadStaffAccounts();
  if (!current.some((s) => s.id === staffId)) return;
  saveStaffAccounts(
    current.map((s) =>
      s.id === staffId ? { ...s, handledCount: (s.handledCount || 0) + 1 } : s
    )
  );
}

export function loadKycRecords(): Record<string, KycVerificationRecord> {
  const raw = storageGet<unknown>(STAFF_KYC_KEY, {});
  return raw && typeof raw === 'object' && !Array.isArray(raw)
    ? (raw as Record<string, KycVerificationRecord>)
    : {};
}

export function updateKycRecord(params: {
  targetUid: string;
  targetName: string;
  status: 'approved' | 'rejected' | 'pending';
  note?: string;
  actorUid: string;
}): Record<string, KycVerificationRecord> {
  const current = loadKycRecords();
  const next: Record<string, KycVerificationRecord> = {
    ...current,
    [params.targetUid]: {
      targetUid: params.targetUid,
      targetName: sanitizeText(params.targetName, 80),
      status: params.status,
      note: params.note ? sanitizeText(params.note, 200) : undefined,
      updatedByUid: params.actorUid,
      updatedAtIso: new Date().toISOString(),
    },
  };
  storageSet(STAFF_KYC_KEY, next);
  notifyStateChange();
  recordAuditEvent({
    actorUid: params.actorUid,
    action: 'ADMIN_ACTION',
    targetId: params.targetUid,
    summary: `KYC verifikasiya (${params.status}): ${params.targetName}`,
  });
  return next;
}

export function loadMarketingCampaigns(): MarketingCampaignRecord[] {
  const raw = storageGet<unknown>(STAFF_CAMPAIGNS_KEY, []);
  return Array.isArray(raw) ? (raw as MarketingCampaignRecord[]) : [];
}

export function createMarketingCampaign(params: {
  title: string;
  body: string;
  targetRole: string;
  city: string;
  actorUid: string;
}): MarketingCampaignRecord[] {
  const cleanTitle = sanitizeText(params.title, 120);
  const cleanBody = sanitizeText(params.body, 500);
  if (!cleanTitle || !cleanBody) return loadMarketingCampaigns();
  const rec: MarketingCampaignRecord = {
    id: `cmp_${Date.now().toString(36)}`,
    title: cleanTitle,
    body: cleanBody,
    targetRole: params.targetRole || 'all',
    city: params.city || 'Hamısı',
    createdByUid: params.actorUid,
    createdAtIso: new Date().toISOString(),
  };
  const next = [rec, ...loadMarketingCampaigns()].slice(0, 60);
  storageSet(STAFF_CAMPAIGNS_KEY, next);
  sendExecutiveLetter({
    title: cleanTitle,
    body: `[${rec.city}] ${cleanBody}`,
    kind: 'offer',
    targetScope: rec.targetRole === 'all' ? 'all' : 'role',
    targetRole: rec.targetRole === 'all' ? undefined : rec.targetRole,
    senderName: 'WorkLife Marketinq Şöbəsi',
    senderRole: 'admin',
    actorUid: params.actorUid,
  });
  return next;
}

export function deleteMarketingCampaign(id: string, actorUid: string): MarketingCampaignRecord[] {
  const next = loadMarketingCampaigns().filter((c) => c.id !== id);
  storageSet(STAFF_CAMPAIGNS_KEY, next);
  notifyStateChange();
  recordAuditEvent({
    actorUid,
    action: 'ADMIN_ACTION',
    targetId: id,
    summary: `Marketinq kampaniyası silindi (${id})`,
  });
  return next;
}

export function loadDisputeResolutions(): DisputeResolutionRecord[] {
  const raw = storageGet<unknown>(STAFF_DISPUTES_KEY, []);
  return Array.isArray(raw) ? (raw as DisputeResolutionRecord[]) : [];
}

export function recordDisputeResolution(params: {
  targetId: string;
  summary: string;
  decision: DisputeResolutionRecord['decision'];
  actorUid: string;
}): DisputeResolutionRecord[] {
  const rec: DisputeResolutionRecord = {
    id: `dsp_${Date.now().toString(36)}`,
    targetId: params.targetId,
    summary: sanitizeText(params.summary, 280),
    decision: params.decision,
    actorUid: params.actorUid,
    createdAtIso: new Date().toISOString(),
  };
  const next = [rec, ...loadDisputeResolutions()].slice(0, 100);
  storageSet(STAFF_DISPUTES_KEY, next);
  notifyStateChange();
  recordAuditEvent({
    actorUid: params.actorUid,
    action: 'ADMIN_ACTION',
    targetId: params.targetId,
    summary: `Arbitraj qərarı (${params.decision}): ${rec.summary}`,
  });
  return next;
}
