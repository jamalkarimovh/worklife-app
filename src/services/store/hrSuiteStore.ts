import { recordAuditEvent } from '../../core/auditLedger.ts';
import { calculateAzPayroll2026 } from '../../core/azTaxEngine.ts';
import { sanitizeText } from '../../core/security.ts';
import { storageGet, storageSet } from '../../core/storage.ts';
import { archiveRecordItem } from './archiveStore.ts';
import { notifyStateChange } from './eventBus.ts';
import {
  loadStaffAccounts,
  STAFF_ROLE_TEMPLATES,
  upsertStaffAccount,
  type StaffRoleId,
} from './staffRolesStore.ts';

export const HR_SUITE_STATE_KEY = 'worklife_hr_suite_v1';

export type HrWorkMode = 'office' | 'remote' | 'hybrid';
export type HrEmployeeStatus = 'active' | 'on_leave' | 'suspended' | 'offboarded';
export type HrEmasStatus = 'registered' | 'pending_sign' | 'expiring_soon';
export type HrLeaveType =
  | 'annual_21'
  | 'paternity_14'
  | 'sick_bulletin'
  | 'unpaid'
  | 'hourly_permission'
  | 'business_trip';
export type HrOrderKind =
  | 'hiring'
  | 'contract_renewal'
  | 'vacation'
  | 'business_trip'
  | 'promotion'
  | 'disciplinary_warning'
  | 'suspension'
  | 'termination';

export const HR_WORK_MODE_LABELS: Record<HrWorkMode, string> = {
  office: 'Ofis',
  remote: 'Məsafədən (Remote)',
  hybrid: 'Hibrid',
};

export const HR_LEAVE_TYPE_LABELS: Record<HrLeaveType, string> = {
  annual_21: 'Əsas Məzuniyyət (min. 21 gün)',
  paternity_14: 'Atalıq Məzuniyyəti (14 gün ödənişli)',
  sick_bulletin: 'Xəstəlik Bülleteni',
  unpaid: 'Ödənişsiz Məzuniyyət',
  hourly_permission: 'Saatlıq İcazə',
  business_trip: 'Ezamiyyət',
};

export const HR_ORDER_KIND_LABELS: Record<HrOrderKind, string> = {
  hiring: 'İşə Qəbul Əmri',
  contract_renewal: 'Müqavilə Uzadılması',
  vacation: 'Məzuniyyət Əmri',
  business_trip: 'Ezamiyyət Əmri',
  promotion: 'Vəzifə Artımı',
  disciplinary_warning: 'İntizam Xəbərdarlığı',
  suspension: 'Müvəqqəti Kənarlaşdırma',
  termination: 'Əmək Müqaviləsinə Xitam',
};

export interface HrEmployeeProfile {
  staffId: string;
  roleId: StaffRoleId;
  fullName: string;
  department: string;
  positionTitle: string;
  finCode: string;
  workMode: HrWorkMode;
  shiftLabel: string;
  grossSalaryAzn: number;
  bonusAzn: number;
  deductionAzn: number;
  hireDateIso: string;
  probationEndIso?: string;
  annualLeaveTotalDays: number;
  annualLeaveUsedDays: number;
  kpiScore: number;
  ndaSigned: boolean;
  ndaSignedAtIso?: string;
  safetyTrainingValid: boolean;
  safetyTrainingDateIso?: string;
  contractNumber: string;
  emasStatus: HrEmasStatus;
  contractEndIso?: string;
  materialLiabilitySigned: boolean;
  status: HrEmployeeStatus;
  familyCareNightProtected?: boolean;
}

export interface HrAttendanceEntry {
  id: string;
  staffId: string;
  fullName: string;
  dateIso: string;
  clockIn: string;
  clockOut?: string;
  lateMinutes: number;
  overtimeHours: number;
  workMode: HrWorkMode;
  status: 'present' | 'late' | 'remote' | 'absent' | 'leave';
}

export interface HrLeaveRequest {
  id: string;
  staffId: string;
  fullName: string;
  roleId: StaffRoleId;
  type: HrLeaveType;
  startDateIso: string;
  endDateIso: string;
  daysCount: number;
  reason: string;
  estimatedPayAzn: number;
  status: 'pending' | 'approved' | 'rejected';
  decidedBy?: string;
  decidedAtIso?: string;
}

export interface HrOrderDocument {
  id: string;
  orderNo: string;
  staffId: string;
  fullName: string;
  kind: HrOrderKind;
  title: string;
  effectiveDateIso: string;
  emasSyncStatus: 'synced_draft' | 'awaiting_sima';
  createdBy: string;
  createdAtIso: string;
  archived?: boolean;
}

export interface HrCandidateItem {
  id: string;
  fullName: string;
  targetRole: string;
  phone: string;
  stage: 'applied' | 'interview' | 'offer' | 'hired' | 'rejected';
  expectedSalaryAzn: number;
  onboardingSteps: {
    account: boolean;
    nda: boolean;
    emas: boolean;
    hardware: boolean;
  };
  createdAtIso: string;
}

export interface HrPolicyDocument {
  id: string;
  code: string;
  title: string;
  category: 'nda' | 'privacy' | 'safety_setem' | 'internal_rules';
  version: string;
  mandatory: boolean;
  updatedAtIso: string;
}

export interface HrTrainingRecord {
  id: string;
  staffId: string;
  fullName: string;
  courseTitle: string;
  category: 'setem' | 'cyber' | 'service' | 'leadership';
  status: 'planned' | 'completed';
  score?: number;
  dateIso: string;
}

export interface HrSuiteState {
  profiles: HrEmployeeProfile[];
  attendance: HrAttendanceEntry[];
  leaveRequests: HrLeaveRequest[];
  orders: HrOrderDocument[];
  candidates: HrCandidateItem[];
  policies: HrPolicyDocument[];
  trainings: HrTrainingRecord[];
}

const DEFAULT_ROLE_SALARIES: Record<StaffRoleId, number> = {
  director: 3800,
  security_cyber: 2900,
  finance_accounting: 2400,
  dispute_legal: 2300,
  marketing_analytics: 2200,
  hr_manager: 2100,
  partner_kyc: 1700,
  moderation_safety: 1650,
  operator_dispatch_tech: 1450,
};

function createDefaultPolicies(): HrPolicyDocument[] {
  const now = new Date().toISOString().slice(0, 10);
  return [
    {
      id: 'pol_nda',
      code: 'POL-NDA-01',
      title: 'Məxfilik & Məlumat Qorunması Müqaviləsi (NDA)',
      category: 'nda',
      version: 'v2.4 (2026)',
      mandatory: true,
      updatedAtIso: now,
    },
    {
      id: 'pol_privacy',
      code: 'POL-PRV-02',
      title: 'Fərdi Məlumatların Qorunması Siyasəti',
      category: 'privacy',
      version: 'v1.9 (2026)',
      mandatory: true,
      updatedAtIso: now,
    },
    {
      id: 'pol_setem',
      code: 'POL-SET-03',
      title: 'SƏTƏM — Əməyin Mühafizəsi & Texniki Təhlükəsizlik Təlimatı',
      category: 'safety_setem',
      version: 'v3.1 (2026)',
      mandatory: true,
      updatedAtIso: now,
    },
    {
      id: 'pol_internal',
      code: 'POL-INT-04',
      title: 'Daxili İntizam, Növbə & Hibrid/Remote İş Qaydaları',
      category: 'internal_rules',
      version: 'v2.0 (2026)',
      mandatory: true,
      updatedAtIso: now,
    },
  ];
}

function buildDefaultProfile(
  staffId: string,
  roleId: StaffRoleId,
  fullName: string,
  shiftLabel: string | undefined,
  status: 'active' | 'suspended',
  index: number
): HrEmployeeProfile {
  const tpl = STAFF_ROLE_TEMPLATES[roleId];
  const baseSalary = DEFAULT_ROLE_SALARIES[roleId] ?? 1500;
  const contractNo = `EMAS-2026-${String(index + 101).padStart(3, '0')}`;
  return {
    staffId,
    roleId,
    fullName,
    department: tpl.deptName,
    positionTitle: tpl.shortTitle,
    finCode: `WL${String(index + 10).padStart(2, '0')}AZ9`,
    workMode: roleId === 'operator_dispatch_tech' ? 'hybrid' : 'office',
    shiftLabel: shiftLabel || tpl.defaultShift,
    grossSalaryAzn: baseSalary,
    bonusAzn: 0,
    deductionAzn: 0,
    hireDateIso: '2026-01-10',
    probationEndIso: '2026-04-10',
    annualLeaveTotalDays: roleId === 'director' || roleId === 'security_cyber' ? 30 : 21,
    annualLeaveUsedDays: 0,
    kpiScore: 88,
    ndaSigned: true,
    ndaSignedAtIso: '2026-01-10',
    safetyTrainingValid: true,
    safetyTrainingDateIso: '2026-02-01',
    contractNumber: contractNo,
    emasStatus: 'registered',
    contractEndIso: '2027-01-10',
    materialLiabilitySigned: roleId === 'finance_accounting' || roleId === 'security_cyber',
    status: status === 'suspended' ? 'suspended' : 'active',
    familyCareNightProtected: false,
  };
}

export function loadHrSuiteState(): HrSuiteState {
  const raw = storageGet<Partial<HrSuiteState> | null>(HR_SUITE_STATE_KEY, null);
  const allStaff = loadStaffAccounts();
  const storedProfiles = Array.isArray(raw?.profiles) ? raw.profiles : [];
  const profileByStaffId = new Map<string, HrEmployeeProfile>();
  for (const p of storedProfiles) {
    if (p && typeof p.staffId === 'string') {
      profileByStaffId.set(p.staffId, p);
    }
  }

  const syncedProfiles: HrEmployeeProfile[] = allStaff.map((s, idx) => {
    const existing = profileByStaffId.get(s.id);
    if (existing) {
      return {
        ...existing,
        roleId: s.roleId,
        fullName: s.fullName,
        shiftLabel: existing.shiftLabel || s.shiftLabel || STAFF_ROLE_TEMPLATES[s.roleId].defaultShift,
        status: existing.status === 'offboarded' ? 'offboarded' : s.status === 'suspended' ? 'suspended' : existing.status,
      };
    }
    return buildDefaultProfile(s.id, s.roleId, s.fullName, s.shiftLabel, s.status, idx);
  });

  const policies =
    Array.isArray(raw?.policies) && raw.policies.length > 0
      ? raw.policies
      : createDefaultPolicies();

  return {
    profiles: syncedProfiles,
    attendance: Array.isArray(raw?.attendance) ? raw.attendance : [],
    leaveRequests: Array.isArray(raw?.leaveRequests) ? raw.leaveRequests : [],
    orders: Array.isArray(raw?.orders) ? raw.orders : [],
    candidates: Array.isArray(raw?.candidates) ? raw.candidates : [],
    policies,
    trainings: Array.isArray(raw?.trainings) ? raw.trainings : [],
  };
}

function saveHrSuiteState(state: HrSuiteState): void {
  storageSet(HR_SUITE_STATE_KEY, state);
  notifyStateChange();
}

export function upsertHrEmployeeProfile(
  profile: HrEmployeeProfile,
  actorUid: string
): HrSuiteState {
  const state = loadHrSuiteState();
  const idx = state.profiles.findIndex((p) => p.staffId === profile.staffId);
  const clean: HrEmployeeProfile = {
    ...profile,
    finCode: sanitizeText(profile.finCode, 16).toUpperCase(),
    contractNumber: sanitizeText(profile.contractNumber, 40),
    shiftLabel: sanitizeText(profile.shiftLabel, 40),
    grossSalaryAzn: Math.max(0, Number(profile.grossSalaryAzn) || 0),
    bonusAzn: Math.max(0, Number(profile.bonusAzn) || 0),
    deductionAzn: Math.max(0, Number(profile.deductionAzn) || 0),
    annualLeaveTotalDays: Math.max(21, Number(profile.annualLeaveTotalDays) || 21),
    kpiScore: Math.max(0, Math.min(100, Number(profile.kpiScore) || 0)),
  };
  const nextProfiles = [...state.profiles];
  if (idx >= 0) nextProfiles[idx] = clean;
  else nextProfiles.unshift(clean);
  const next = { ...state, profiles: nextProfiles };
  saveHrSuiteState(next);

  recordAuditEvent({
    action: 'ADMIN_ACTION',
    source: 'worklife',
    actorUid,
    targetId: clean.staffId,
    summary: `HR dosye yeniləndi: ${clean.fullName} (${clean.grossSalaryAzn} AZN · ${HR_WORK_MODE_LABELS[clean.workMode]})`,
  });
  return next;
}

export function calculateVacationPayEstimate2026(
  grossSalaryAzn: number,
  daysCount: number,
  leaveType: HrLeaveType
): number {
  if (leaveType === 'unpaid' || leaveType === 'hourly_permission') return 0;
  const effectiveDays = leaveType === 'paternity_14' ? 14 : Math.max(1, daysCount);
  // 2025-2026 AR Labor Code: vacation pay cannot be lower than last salary equivalent
  const dailyByLastSalary = grossSalaryAzn / 30.4;
  const dailyAvg = grossSalaryAzn / 29.3;
  const protectedDaily = Math.max(dailyByLastSalary, dailyAvg);
  if (leaveType === 'sick_bulletin') {
    return Math.round(protectedDaily * effectiveDays * 0.8 * 100) / 100;
  }
  return Math.round(protectedDaily * effectiveDays * 100) / 100;
}

export function recordHrAttendanceClock(
  staffId: string,
  action: 'in' | 'out',
  workMode: HrWorkMode,
  actorUid: string
): HrSuiteState {
  const state = loadHrSuiteState();
  const profile = state.profiles.find((p) => p.staffId === staffId);
  if (!profile) return state;

  const now = new Date();
  const dateIso = now.toISOString().slice(0, 10);
  const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  const entries = [...state.attendance];
  const openIdx = entries.findIndex(
    (e) => e.staffId === staffId && e.dateIso === dateIso && !e.clockOut
  );

  if (action === 'in') {
    const lateMinutes = now.getHours() > 9 || (now.getHours() === 9 && now.getMinutes() > 15) ? (now.getHours() - 9) * 60 + now.getMinutes() - 15 : 0;
    const entry: HrAttendanceEntry = {
      id: `att_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      staffId,
      fullName: profile.fullName,
      dateIso,
      clockIn: timeStr,
      lateMinutes: Math.max(0, lateMinutes),
      overtimeHours: 0,
      workMode,
      status: workMode === 'remote' ? 'remote' : lateMinutes > 0 ? 'late' : 'present',
    };
    entries.unshift(entry);
  } else if (openIdx >= 0) {
    const overtime = now.getHours() >= 19 ? Math.max(0, now.getHours() - 18) : 0;
    entries[openIdx] = {
      ...entries[openIdx],
      clockOut: timeStr,
      overtimeHours: overtime,
    };
  } else {
    entries.unshift({
      id: `att_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      staffId,
      fullName: profile.fullName,
      dateIso,
      clockIn: '09:00',
      clockOut: timeStr,
      lateMinutes: 0,
      overtimeHours: 0,
      workMode,
      status: workMode === 'remote' ? 'remote' : 'present',
    });
  }

  const next = { ...state, attendance: entries.slice(0, 200) };
  saveHrSuiteState(next);
  recordAuditEvent({
    action: 'ADMIN_ACTION',
    source: 'worklife',
    actorUid,
    targetId: staffId,
    summary: `Davamiyyət (${action === 'in' ? 'Giriş' : 'Çıxış'} ${timeStr}): ${profile.fullName}`,
  });
  return next;
}

export function issueHrOrderDocument(
  input: {
    staffId: string;
    kind: HrOrderKind;
    title: string;
    effectiveDateIso: string;
    createdBy: string;
  },
  actorUid: string
): HrOrderDocument | null {
  const state = loadHrSuiteState();
  const profile = state.profiles.find((p) => p.staffId === input.staffId);
  if (!profile) return null;

  const orderNo = `EMR-${new Date().getFullYear()}-${String(state.orders.length + 101).padStart(3, '0')}`;
  const order: HrOrderDocument = {
    id: `ord_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    orderNo,
    staffId: profile.staffId,
    fullName: profile.fullName,
    kind: input.kind,
    title: sanitizeText(input.title, 160) || HR_ORDER_KIND_LABELS[input.kind],
    effectiveDateIso: input.effectiveDateIso || new Date().toISOString().slice(0, 10),
    emasSyncStatus: 'synced_draft',
    createdBy: sanitizeText(input.createdBy, 80),
    createdAtIso: new Date().toISOString(),
    archived: true,
  };

  const next = { ...state, orders: [order, ...state.orders] };
  saveHrSuiteState(next);

  // Sync automatically to Admin/SuperAdmin Archive
  archiveRecordItem(
    {
      refCode: order.orderNo,
      category: 'hr',
      title: `${HR_ORDER_KIND_LABELS[order.kind]}: ${order.fullName}`,
      summary: `${order.title} · Qüvvəyə minmə: ${order.effectiveDateIso}`,
      sourceRole: 'HR & Heyət',
      actorName: order.createdBy,
      tags: ['hr', 'əmr', order.kind],
      origin: 'system_sync',
    },
    actorUid
  );

  recordAuditEvent({
    action: 'ADMIN_ACTION',
    source: 'worklife',
    actorUid,
    targetId: order.orderNo,
    summary: `HR Əmri verildi (${order.orderNo}): ${order.title}`,
  });

  return order;
}

export function createHrLeaveRequest(
  input: {
    staffId: string;
    type: HrLeaveType;
    startDateIso: string;
    endDateIso: string;
    daysCount: number;
    reason: string;
  },
  actorUid: string
): HrLeaveRequest | null {
  const state = loadHrSuiteState();
  const profile = state.profiles.find((p) => p.staffId === input.staffId);
  if (!profile) return null;

  const daysCount = input.type === 'paternity_14' ? 14 : Math.max(1, Number(input.daysCount) || 1);
  const req: HrLeaveRequest = {
    id: `lvr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    staffId: profile.staffId,
    fullName: profile.fullName,
    roleId: profile.roleId,
    type: input.type,
    startDateIso: input.startDateIso,
    endDateIso: input.endDateIso,
    daysCount,
    reason: sanitizeText(input.reason, 220) || HR_LEAVE_TYPE_LABELS[input.type],
    estimatedPayAzn: calculateVacationPayEstimate2026(profile.grossSalaryAzn, daysCount, input.type),
    status: 'pending',
  };

  saveHrSuiteState({ ...state, leaveRequests: [req, ...state.leaveRequests] });
  recordAuditEvent({
    action: 'ADMIN_ACTION',
    source: 'worklife',
    actorUid,
    targetId: req.id,
    summary: `Məzuniyyət/icazə sorğusu: ${profile.fullName} · ${HR_LEAVE_TYPE_LABELS[input.type]} (${daysCount} gün)`,
  });
  return req;
}

export function decideHrLeaveRequest(
  id: string,
  decision: 'approved' | 'rejected',
  actorUid: string,
  actorName: string
): HrSuiteState {
  const state = loadHrSuiteState();
  const idx = state.leaveRequests.findIndex((r) => r.id === id);
  if (idx === -1) return state;

  const target = state.leaveRequests[idx];
  const updatedReq: HrLeaveRequest = {
    ...target,
    status: decision,
    decidedBy: sanitizeText(actorName, 80),
    decidedAtIso: new Date().toISOString(),
  };

  const nextReqs = [...state.leaveRequests];
  nextReqs[idx] = updatedReq;

  const nextProfiles = state.profiles.map((p) => {
    if (p.staffId !== target.staffId || decision !== 'approved') return p;
    const usedIncrement = target.type === 'annual_21' ? target.daysCount : 0;
    return {
      ...p,
      annualLeaveUsedDays: p.annualLeaveUsedDays + usedIncrement,
      status: target.type === 'annual_21' || target.type === 'paternity_14' ? 'on_leave' : p.status,
    };
  });

  const next = { ...state, leaveRequests: nextReqs, profiles: nextProfiles };
  saveHrSuiteState(next);

  if (decision === 'approved') {
    issueHrOrderDocument(
      {
        staffId: target.staffId,
        kind: target.type === 'business_trip' ? 'business_trip' : 'vacation',
        title: `${HR_LEAVE_TYPE_LABELS[target.type]} (${target.daysCount} gün · ~${target.estimatedPayAzn} AZN)`,
        effectiveDateIso: target.startDateIso,
        createdBy: actorName,
      },
      actorUid
    );
  }

  recordAuditEvent({
    action: 'ADMIN_ACTION',
    source: 'worklife',
    actorUid,
    targetId: target.id,
    summary: `Sorğu ${decision === 'approved' ? 'təsdiqləndi' : 'rədd edildi'}: ${target.fullName}`,
  });

  return loadHrSuiteState();
}

export function createHrCandidate(
  input: {
    fullName: string;
    targetRole: string;
    phone: string;
    expectedSalaryAzn: number;
  },
  actorUid: string
): HrCandidateItem {
  const state = loadHrSuiteState();
  const item: HrCandidateItem = {
    id: `cnd_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    fullName: sanitizeText(input.fullName, 100),
    targetRole: sanitizeText(input.targetRole, 80),
    phone: sanitizeText(input.phone, 32),
    stage: 'applied',
    expectedSalaryAzn: Math.max(0, Number(input.expectedSalaryAzn) || 0),
    onboardingSteps: { account: false, nda: false, emas: false, hardware: false },
    createdAtIso: new Date().toISOString(),
  };
  saveHrSuiteState({ ...state, candidates: [item, ...state.candidates] });
  recordAuditEvent({
    action: 'ADMIN_ACTION',
    source: 'worklife',
    actorUid,
    targetId: item.id,
    summary: `Yeni namizəd əlavə edildi: ${item.fullName} (${item.targetRole})`,
  });
  return item;
}

export function advanceHrCandidateStage(
  id: string,
  stage: HrCandidateItem['stage'],
  actorUid: string
): HrSuiteState {
  const state = loadHrSuiteState();
  const next = {
    ...state,
    candidates: state.candidates.map((c) => (c.id === id ? { ...c, stage } : c)),
  };
  saveHrSuiteState(next);
  recordAuditEvent({
    action: 'ADMIN_ACTION',
    source: 'worklife',
    actorUid,
    targetId: id,
    summary: `Namizəd mərhələsi yeniləndi: ${stage}`,
  });
  return next;
}

export function toggleHrCandidateOnboarding(
  id: string,
  step: keyof HrCandidateItem['onboardingSteps'],
  actorUid: string
): HrSuiteState {
  const state = loadHrSuiteState();
  const next = {
    ...state,
    candidates: state.candidates.map((c) =>
      c.id === id
        ? {
            ...c,
            onboardingSteps: { ...c.onboardingSteps, [step]: !c.onboardingSteps[step] },
          }
        : c
    ),
  };
  saveHrSuiteState(next);
  recordAuditEvent({
    action: 'ADMIN_ACTION',
    source: 'worklife',
    actorUid,
    targetId: id,
    summary: `Onboarding addımı dəyişdirildi: ${step}`,
  });
  return next;
}

export function offboardHrEmployee(
  staffId: string,
  reason: string,
  actorUid: string,
  actorName: string
): { ok: boolean; error?: string } {
  const state = loadHrSuiteState();
  const profile = state.profiles.find((p) => p.staffId === staffId);
  if (!profile) return { ok: false, error: 'Əməkdaş dosyesi tapılmadı.' };

  const cleanReason = sanitizeText(reason, 220) || 'Qarşılıqlı razılaşma ilə xitam';
  const nextProfiles = state.profiles.map((p) =>
    p.staffId === staffId ? { ...p, status: 'offboarded' as const } : p
  );
  saveHrSuiteState({ ...state, profiles: nextProfiles });

  // Suspend linked staff account if present
  const staff = loadStaffAccounts().find((s) => s.id === staffId);
  if (staff) {
    upsertStaffAccount(
      {
        id: staff.id,
        fullName: staff.fullName,
        roleId: staff.roleId,
        login: staff.login,
        password: staff.password,
        status: 'suspended',
        permissions: staff.permissions,
        moduleOrder: staff.moduleOrder,
        hiddenModules: staff.hiddenModules,
        shiftLabel: staff.shiftLabel,
        notes: `${staff.notes ? `${staff.notes} | ` : ''}Offboarding: ${cleanReason}`,
      },
      actorUid
    );
  }

  issueHrOrderDocument(
    {
      staffId,
      kind: 'termination',
      title: `Xitam / Offboarding: ${cleanReason}`,
      effectiveDateIso: new Date().toISOString().slice(0, 10),
      createdBy: actorName,
    },
    actorUid
  );

  archiveRecordItem(
    {
      refCode: `OFF-${staffId.slice(-6).toUpperCase()}-${Date.now().toString().slice(-4)}`,
      category: 'hr',
      title: `Offboarding Dosyesi: ${profile.fullName}`,
      summary: `${profile.department} · ${profile.positionTitle} · Səbəb: ${cleanReason}`,
      sourceRole: 'HR & Heyət',
      actorName,
      tags: ['hr', 'offboarding', 'xitam'],
      origin: 'system_sync',
    },
    actorUid
  );

  return { ok: true };
}

export function toggleHrEmployeeNda(staffId: string, actorUid: string): HrSuiteState {
  const state = loadHrSuiteState();
  const next = {
    ...state,
    profiles: state.profiles.map((p) =>
      p.staffId === staffId
        ? {
            ...p,
            ndaSigned: !p.ndaSigned,
            ndaSignedAtIso: !p.ndaSigned ? new Date().toISOString().slice(0, 10) : undefined,
          }
        : p
    ),
  };
  saveHrSuiteState(next);
  recordAuditEvent({
    action: 'ADMIN_ACTION',
    source: 'worklife',
    actorUid,
    targetId: staffId,
    summary: `NDA statusu yeniləndi (${staffId})`,
  });
  return next;
}

export function toggleHrEmployeeSafety(staffId: string, actorUid: string): HrSuiteState {
  const state = loadHrSuiteState();
  const next = {
    ...state,
    profiles: state.profiles.map((p) =>
      p.staffId === staffId
        ? {
            ...p,
            safetyTrainingValid: !p.safetyTrainingValid,
            safetyTrainingDateIso: !p.safetyTrainingValid
              ? new Date().toISOString().slice(0, 10)
              : undefined,
          }
        : p
    ),
  };
  saveHrSuiteState(next);
  recordAuditEvent({
    action: 'ADMIN_ACTION',
    source: 'worklife',
    actorUid,
    targetId: staffId,
    summary: `SƏTƏM təlim statusu yeniləndi (${staffId})`,
  });
  return next;
}

export function updateHrEmployeeKpi(
  staffId: string,
  kpiScore: number,
  actorUid: string
): HrSuiteState {
  const state = loadHrSuiteState();
  const bounded = Math.max(0, Math.min(100, Math.round(kpiScore)));
  const next = {
    ...state,
    profiles: state.profiles.map((p) =>
      p.staffId === staffId ? { ...p, kpiScore: bounded } : p
    ),
  };
  saveHrSuiteState(next);
  recordAuditEvent({
    action: 'ADMIN_ACTION',
    source: 'worklife',
    actorUid,
    targetId: staffId,
    summary: `KPI balı yeniləndi: ${bounded}/100`,
  });
  return next;
}

export function addHrTrainingRecord(
  input: {
    staffId: string;
    courseTitle: string;
    category: HrTrainingRecord['category'];
    score?: number;
  },
  actorUid: string
): HrTrainingRecord | null {
  const state = loadHrSuiteState();
  const profile = state.profiles.find((p) => p.staffId === input.staffId);
  if (!profile) return null;

  const rec: HrTrainingRecord = {
    id: `trn_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    staffId: profile.staffId,
    fullName: profile.fullName,
    courseTitle: sanitizeText(input.courseTitle, 140),
    category: input.category,
    status: input.score !== undefined ? 'completed' : 'planned',
    score: input.score,
    dateIso: new Date().toISOString().slice(0, 10),
  };
  saveHrSuiteState({ ...state, trainings: [rec, ...state.trainings] });
  recordAuditEvent({
    action: 'ADMIN_ACTION',
    source: 'worklife',
    actorUid,
    targetId: rec.id,
    summary: `Təlim qeyd edildi: ${profile.fullName} — ${rec.courseTitle}`,
  });
  return rec;
}

export function exportHrPayrollCsv(profiles: HrEmployeeProfile[]): string {
  const header = [
    'Əməkdaş',
    'Şöbə',
    'Vəzifə',
    'Brutto (AZN)',
    'Bonus (AZN)',
    'Gəlir Vergisi',
    'DSMF (İşçi)',
    'İTS (İşçi)',
    'İşsizlik (İşçi)',
    'Net Əməkhaqqı (AZN)',
    'Şirkət Ümumi Xərci (AZN)',
  ];
  const rows = profiles.map((p) => {
    const grossTotal = p.grossSalaryAzn + p.bonusAzn;
    const calc = calculateAzPayroll2026(grossTotal, 'non_oil_private', true);
    const netFinal = Math.max(0, Math.round((calc.netSalary - p.deductionAzn) * 100) / 100);
    return [
      `"${p.fullName.replace(/"/g, '""')}"`,
      `"${p.department.replace(/"/g, '""')}"`,
      `"${p.positionTitle.replace(/"/g, '""')}"`,
      p.grossSalaryAzn.toFixed(2),
      p.bonusAzn.toFixed(2),
      calc.incomeTax.toFixed(2),
      calc.dsmfEmployee.toFixed(2),
      calc.itsEmployee.toFixed(2),
      calc.unemploymentEmployee.toFixed(2),
      netFinal.toFixed(2),
      calc.totalEmployerCost.toFixed(2),
    ].join(',');
  });
  return [header.join(','), ...rows].join('\n');
}
