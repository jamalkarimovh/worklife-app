import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Plus,
  RotateCcw,
  ShieldCheck,
  ShieldOff,
  Trash2,
  Unlock,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  createEmptyPermissionsMap,
  deleteStaffAccount,
  getDefaultModuleOrderForRole,
  getDefaultPermissionsForRole,
  loadStaffAccounts,
  STAFF_MODULE_DEFS,
  STAFF_PERMISSION_META,
  STAFF_ROLE_TEMPLATES,
  upsertStaffAccount,
  type StaffMemberAccount,
  type StaffPermissionsMap,
  type StaffRoleId,
} from '../../services/worklifeStore.ts';
import { SectionCloseButton } from '../../shared/components/SectionCloseButton.tsx';
import { AdminInfoHelpButton } from './AdminInfoHelpButton.tsx';
import {
  ADMIN_ACTION_HELP_META,
  STAFF_MODULE_HELP_META,
  STAFF_PERMISSION_HELP_META,
  STAFF_ROLE_HELP_META,
} from './staffHelpCatalog.ts';
import { StaffModuleIcon, StaffPermissionIcon, StaffRoleIcon } from './StaffRoleIcons.tsx';
import { StaffRolePortalView } from './StaffRolePortalView.tsx';

interface AdminRoleAuthorizationPanelProps {
  actorUid: string;
  onClose?: () => void;
  onShowToast: (msg: string) => void;
}

const ROLE_ORDER: StaffRoleId[] = [
  'operator_dispatch_tech',
  'partner_kyc',
  'marketing_analytics',
  'hr_manager',
  'director',
  'finance_accounting',
  'moderation_safety',
  'dispute_legal',
  'security_cyber',
];

const GROUP_LABELS: Record<'ops' | 'users' | 'finance' | 'governance', string> = {
  ops: 'Əməliyyat, Dispetçer & Sistem',
  users: 'İstifadəçilər, KYC & Marketinq',
  finance: 'Maliyyə, Qaimələr & Hesabat',
  governance: 'Moderasiya, Arbitraj, HR & Direktor',
};

export function AdminRoleAuthorizationPanel({
  actorUid,
  onClose,
  onShowToast,
}: AdminRoleAuthorizationPanelProps) {
  const [staffList, setStaffList] = useState<StaffMemberAccount[]>(() => loadStaffAccounts());
  const [selectedId, setSelectedId] = useState<string>(() => loadStaffAccounts()[0]?.id ?? '');
  const [selectedRoleSidebar, setSelectedRoleSidebar] = useState<StaffRoleId>(
    () => loadStaffAccounts()[0]?.roleId ?? 'operator_dispatch_tech'
  );
  const [isCreatingNew, setIsCreatingNew] = useState(false);
  const [previewLivePortal, setPreviewLivePortal] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const initialSelected = staffList.find((s) => s.id === selectedId) ?? staffList[0];

  const [draftName, setDraftName] = useState(initialSelected?.fullName ?? '');
  const [draftRoleId, setDraftRoleId] = useState<StaffRoleId>(
    initialSelected?.roleId ?? 'operator_dispatch_tech'
  );
  const [draftLogin, setDraftLogin] = useState(initialSelected?.login ?? '');
  const [draftPassword, setDraftPassword] = useState('');
  const [draftShift, setDraftShift] = useState(initialSelected?.shiftLabel ?? '09:00–18:00');
  const [draftStatus, setDraftStatus] = useState<'active' | 'suspended'>(
    initialSelected?.status ?? 'active'
  );
  const [draftPerms, setDraftPerms] = useState<StaffPermissionsMap>(
    () => initialSelected?.permissions ?? getDefaultPermissionsForRole('operator_dispatch_tech')
  );
  const [draftModuleOrder, setDraftModuleOrder] = useState<string[]>(
    () => initialSelected?.moduleOrder ?? getDefaultModuleOrderForRole('operator_dispatch_tech')
  );
  const [draftHiddenModules, setDraftHiddenModules] = useState<string[]>(
    () => initialSelected?.hiddenModules ?? []
  );

  const loadAccountIntoDraft = (acct: StaffMemberAccount) => {
    setSelectedId(acct.id);
    setSelectedRoleSidebar(acct.roleId);
    setIsCreatingNew(false);
    setConfirmDeleteId(null);
    setDraftName(acct.fullName);
    setDraftRoleId(acct.roleId);
    setDraftLogin(acct.login);
    setDraftPassword('');
    setDraftShift(acct.shiftLabel || STAFF_ROLE_TEMPLATES[acct.roleId].defaultShift);
    setDraftStatus(acct.status);
    setDraftPerms({ ...acct.permissions });
    setDraftModuleOrder([...acct.moduleOrder]);
    setDraftHiddenModules([...acct.hiddenModules]);
  };

  const handleStartNewStaff = (roleOverride?: StaffRoleId) => {
    const role: StaffRoleId = roleOverride ?? selectedRoleSidebar ?? 'operator_dispatch_tech';
    const nextNum = staffList.length + 1;
    setSelectedRoleSidebar(role);
    setIsCreatingNew(true);
    setConfirmDeleteId(null);
    setDraftName('');
    setDraftRoleId(role);
    setDraftLogin(`*heyet${nextNum}*`);
    setDraftPassword(`pass${100 + nextNum}`);
    setDraftShift(STAFF_ROLE_TEMPLATES[role].defaultShift);
    setDraftStatus('active');
    setDraftPerms(getDefaultPermissionsForRole(role));
    setDraftModuleOrder(getDefaultModuleOrderForRole(role));
    setDraftHiddenModules([]);
  };

  const handleSelectRoleFromSidebar = (roleId: StaffRoleId) => {
    setSelectedRoleSidebar(roleId);
    setConfirmDeleteId(null);
    const matching = staffList.filter((s) => s.roleId === roleId);
    if (matching.length > 0) {
      loadAccountIntoDraft(matching[0]);
    } else {
      handleStartNewStaff(roleId);
    }
  };

  const handleRoleTemplateApply = (roleId: StaffRoleId) => {
    setDraftRoleId(roleId);
    setSelectedRoleSidebar(roleId);
    setDraftPerms(getDefaultPermissionsForRole(roleId));
    setDraftModuleOrder(getDefaultModuleOrderForRole(roleId));
    setDraftHiddenModules([]);
    if (isCreatingNew && !draftShift) {
      setDraftShift(STAFF_ROLE_TEMPLATES[roleId].defaultShift);
    }
    onShowToast(`"${STAFF_ROLE_TEMPLATES[roleId].shortTitle}" standart icazələri yükləndi`);
  };

  const handleSave = () => {
    const res = upsertStaffAccount(
      {
        id: isCreatingNew ? undefined : selectedId,
        fullName: draftName,
        roleId: draftRoleId,
        login: draftLogin,
        password: draftPassword,
        status: draftStatus,
        permissions: draftPerms,
        moduleOrder: draftModuleOrder,
        hiddenModules: draftHiddenModules,
        shiftLabel: draftShift,
      },
      actorUid
    );
    if (!res.ok || !res.account) {
      onShowToast(res.error || 'Yadda saxlanılmadı');
      return;
    }
    const updated = loadStaffAccounts();
    setStaffList(updated);
    loadAccountIntoDraft(res.account);
    onShowToast(`${res.account.fullName} üçün vəzifə və səlahiyyətlər yadda saxlanıldı`);
  };

  const handleMoveModule = (modId: string, dir: -1 | 1) => {
    const idx = draftModuleOrder.indexOf(modId);
    const tgt = idx + dir;
    if (idx === -1 || tgt < 0 || tgt >= draftModuleOrder.length) return;
    const next = [...draftModuleOrder];
    const [item] = next.splice(idx, 1);
    next.splice(tgt, 0, item);
    setDraftModuleOrder(next);
  };

  const activeTemplate = STAFF_ROLE_TEMPLATES[draftRoleId];
  const modDefMap = new Map(STAFF_MODULE_DEFS.map((m) => [m.id, m]));
  const membersInActiveRole = staffList.filter((s) => s.roleId === selectedRoleSidebar);
  const enabledPermCount = STAFF_PERMISSION_META.filter((p) => draftPerms[p.key]).length;

  const previewAccount: StaffMemberAccount = {
    id: isCreatingNew ? 'preview_new' : selectedId,
    fullName: draftName || activeTemplate.defaultFullName,
    roleId: draftRoleId,
    login: draftLogin || activeTemplate.defaultLogin,
    password: draftPassword || activeTemplate.defaultPasswordHash,
    status: draftStatus,
    permissions: draftPerms,
    moduleOrder: draftModuleOrder,
    hiddenModules: draftHiddenModules,
    shiftLabel: draftShift,
    handledCount: initialSelected?.handledCount ?? 0,
    createdAtIso: new Date().toISOString(),
  };

  if (previewLivePortal) {
    return (
      <div data-testid="authz-live-portal-preview" className="space-y-2">
        <StaffRolePortalView
          staffAccount={previewAccount}
          isPreviewMode
          onExitPreview={() => setPreviewLivePortal(false)}
          onClose={() => setPreviewLivePortal(false)}
          onShowToast={onShowToast}
        />
      </div>
    );
  }

  return (
    <div data-testid="admin-role-authz-panel" className="space-y-3 min-w-0">
      {/* Top Header */}
      <div className="rounded-2xl bg-[#111B2E] border-2 border-[#FACC15] p-3 lg:p-4 space-y-2.5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 space-y-0.5">
            <div className="flex items-center gap-1.5 flex-wrap">
              <ShieldCheck className="w-4 h-4 text-amber-300 shrink-0" />
              <p className="text-xs sm:text-sm font-black text-amber-300">
                Yetkiləndir &amp; Vəzifələndir Mərkəzi (8 Şöbə Rolu)
              </p>
              <AdminInfoHelpButton
                testId="authz-header-help-btn"
                size="xs"
                content={ADMIN_ACTION_HELP_META.roleSidebar}
              />
            </div>
            <p className="text-[11px] text-slate-400">
              Soldan şöbə vəzifəsini seçin — sağda həmin vəzifəyə aid bütün əməkdaşları, login/parol və 20 səlahiyyəti idarə edin.
            </p>
          </div>
          {onClose && (
            <SectionCloseButton
              testId="authz-panel-close-btn"
              variant="dark"
              label="Yetkiləndir panelini bağla"
              onClick={onClose}
            />
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <div className="inline-flex items-center gap-1">
            <button
              type="button"
              data-testid="authz-add-staff-btn"
              onClick={() => handleStartNewStaff(selectedRoleSidebar)}
              className="!min-w-0 !min-h-8 px-2.5 py-1 rounded-xl bg-[#0E2A2F] border-2 border-[#10B981] text-emerald-200 text-[10.5px] font-black inline-flex items-center gap-1.5 cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Yeni Əməkdaş</span>
            </button>
            <AdminInfoHelpButton
              testId="authz-add-staff-help-btn"
              size="xs"
              content={ADMIN_ACTION_HELP_META.addStaff}
            />
          </div>

          <div className="inline-flex items-center gap-1">
            <button
              type="button"
              data-testid="authz-preview-portal-btn"
              onClick={() => setPreviewLivePortal(true)}
              className="!min-w-0 !min-h-8 px-2.5 py-1 rounded-xl bg-[#10233D] border-2 border-[#38BDF8] text-sky-200 text-[10.5px] font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Portalını Canlı Önizlə</span>
            </button>
            <AdminInfoHelpButton
              testId="authz-preview-portal-help-btn"
              size="xs"
              content={ADMIN_ACTION_HELP_META.previewPortal}
            />
          </div>
        </div>
      </div>

      {/* Main Split Layout: Vertical Left 8-Role Sidebar + Right Workspace */}
      <div className="grid grid-cols-1 md:grid-cols-[260px_minmax(0,1fr)] lg:grid-cols-[290px_minmax(0,1fr)] gap-3 lg:gap-4 items-start">
        {/* LEFT VERTICAL 8-ROLE SIDEBAR */}
        <aside
          data-testid="authz-role-sidebar"
          aria-label="8 şöbə vəzifəsi"
          className="rounded-2xl bg-[#111B2E] border-2 border-[#38BDF8]/60 p-2.5 space-y-1.5 lg:sticky lg:top-2"
        >
          <div className="flex items-center justify-between gap-2 px-1 pb-1.5 border-b border-[#26354F]">
            <span className="text-[10.5px] font-black uppercase tracking-wider text-sky-300 inline-flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5" />
              Şöbə Vəzifələri (8)
            </span>
            <AdminInfoHelpButton
              testId="authz-sidebar-help-btn"
              size="xs"
              content={ADMIN_ACTION_HELP_META.roleSidebar}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            {ROLE_ORDER.map((roleId) => {
              const tpl = STAFF_ROLE_TEMPLATES[roleId];
              const roleHelp = STAFF_ROLE_HELP_META[roleId];
              const roleCount = staffList.filter((s) => s.roleId === roleId).length;
              const isRoleActive = selectedRoleSidebar === roleId;
              return (
                <div
                  key={roleId}
                  data-testid={`authz-role-item-${roleId}`}
                  style={{
                    borderColor: isRoleActive ? tpl.accentHex : '#26354F',
                    backgroundColor: isRoleActive ? '#18243C' : '#0E1729',
                  }}
                  className="rounded-xl border-2 px-2 py-1.5 flex items-center gap-1.5 transition-colors"
                >
                  <button
                    type="button"
                    data-testid={`authz-role-btn-${roleId}`}
                    onClick={() => handleSelectRoleFromSidebar(roleId)}
                    className="!min-w-0 flex-1 flex items-center gap-2 text-left cursor-pointer"
                  >
                    <span
                      className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border"
                      style={{
                        borderColor: tpl.accentHex,
                        color: tpl.accentHex,
                        backgroundColor: '#0B1220',
                      }}
                    >
                      <StaffRoleIcon roleId={roleId} className="w-4 h-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-extrabold text-white truncate">
                        {tpl.shortTitle}
                      </p>
                      <p className="text-[9.5px] text-slate-400 truncate">
                        {tpl.deptName} · {roleCount} nəfər
                      </p>
                    </div>
                  </button>
                  <AdminInfoHelpButton
                    testId={`authz-role-help-${roleId}`}
                    size="xs"
                    content={roleHelp}
                  />
                </div>
              );
            })}
          </div>
        </aside>

        {/* RIGHT CONFIGURATION WORKSPACE */}
        <div className="space-y-3 min-w-0">
          {/* 1. Multi-Staff Selector for Active Role + Global Jump Select */}
          <div
            data-testid="authz-staff-selector"
            className="rounded-2xl bg-[#111B2E] border-2 p-3 space-y-2.5"
            style={{ borderColor: activeTemplate.accentHex }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border-2"
                  style={{
                    borderColor: activeTemplate.accentHex,
                    color: activeTemplate.accentHex,
                    backgroundColor: '#0B1220',
                  }}
                >
                  <StaffRoleIcon roleId={selectedRoleSidebar} className="w-4.5 h-4.5" />
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h3 className="text-xs sm:text-sm font-black text-white truncate">
                      {STAFF_ROLE_TEMPLATES[selectedRoleSidebar].title}
                    </h3>
                    <AdminInfoHelpButton
                      testId="authz-active-role-help-btn"
                      size="xs"
                      content={STAFF_ROLE_HELP_META[selectedRoleSidebar]}
                    />
                  </div>
                  <p className="text-[10.5px] text-slate-400 truncate">
                    {STAFF_ROLE_HELP_META[selectedRoleSidebar].tagline}
                  </p>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded-lg bg-[#0B1220] border border-slate-700 text-[10px] font-mono text-amber-300">
                {enabledPermCount}/20 icazə açıq
              </span>
            </div>

            {/* Staff members belonging to selected role */}
            <div className="space-y-1.5">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Bu vəzifədəki əməkdaşlar ({membersInActiveRole.length})
              </p>
              <div className="flex flex-wrap gap-1.5">
                {membersInActiveRole.map((s) => {
                  const isSel = !isCreatingNew && selectedId === s.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      data-testid={`authz-staff-pill-${s.id}`}
                      onClick={() => loadAccountIntoDraft(s)}
                      style={{
                        borderColor: isSel ? '#FACC15' : activeTemplate.accentHex,
                        backgroundColor: isSel ? '#1D283F' : '#0E1729',
                      }}
                      className="!min-w-0 !min-h-9 px-2.5 py-1 rounded-xl border-2 text-left inline-flex items-center gap-2 cursor-pointer"
                    >
                      <StaffRoleIcon roleId={s.roleId} className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                      <div>
                        <p className="text-[10.5px] font-extrabold text-white whitespace-nowrap">
                          {s.fullName}
                        </p>
                        <p className="text-[9px] font-mono text-slate-300 whitespace-nowrap">
                          {s.login} · {s.status === 'active' ? 'Aktiv' : 'Dayandırılıb'}
                        </p>
                      </div>
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => handleStartNewStaff(selectedRoleSidebar)}
                  className="!min-w-0 !min-h-9 px-2.5 py-1 rounded-xl border-2 border-dashed border-emerald-500/70 bg-[#0E2A2F]/50 text-emerald-200 text-[10.5px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Bu vəzifəyə əməkdaş əlavə et</span>
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-[#26354F]">
              <select
                data-testid="authz-staff-select"
                aria-label="Vəzifə sahibi seç"
                value={isCreatingNew ? '__new__' : selectedId}
                onChange={(e) => {
                  if (e.target.value === '__new__') {
                    handleStartNewStaff(selectedRoleSidebar);
                    return;
                  }
                  const found = staffList.find((s) => s.id === e.target.value);
                  if (found) loadAccountIntoDraft(found);
                }}
                className="flex-1 min-w-[200px] h-9 px-2.5 rounded-xl bg-[#081121] border border-[#38BDF8]/50 text-xs font-bold text-slate-100"
              >
                {isCreatingNew && <option value="__new__">+ Yeni Əməkdaş Yaradılır...</option>}
                {staffList.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.fullName} ({s.login}) — {STAFF_ROLE_TEMPLATES[s.roleId].shortTitle}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* 2. IDENTITY, ROLE & CREDENTIALS EDITOR */}
          <div className="rounded-2xl bg-[#111B2E] border-2 border-[#38BDF8] p-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-black text-sky-300 inline-flex items-center gap-1.5">
                <KeyRound className="w-4 h-4" />
                <span>
                  {isCreatingNew
                    ? 'Yeni Əməkdaş Giriş & Vəzifə Məlumatları'
                    : 'Seçilmiş Şəxs · Giriş & Vəzifə'}
                </span>
              </p>
              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  data-testid="authz-status-toggle"
                  onClick={() => setDraftStatus((st) => (st === 'active' ? 'suspended' : 'active'))}
                  className={`!min-w-0 !min-h-7 px-2.5 py-0.5 rounded-lg border text-[10px] font-black inline-flex items-center gap-1 cursor-pointer ${
                    draftStatus === 'active'
                      ? 'bg-[#0E2A2F] border-[#10B981] text-emerald-200'
                      : 'bg-[#2A121B] border-[#EF4444] text-rose-200'
                  }`}
                >
                  {draftStatus === 'active' ? (
                    <>
                      <Unlock className="w-3 h-3" /> Aktivdir
                    </>
                  ) : (
                    <>
                      <Lock className="w-3 h-3" /> Dayandırılıb
                    </>
                  )}
                </button>
                <AdminInfoHelpButton
                  testId="authz-status-help-btn"
                  size="xs"
                  content={ADMIN_ACTION_HELP_META.statusToggle}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 lg:gap-3">
              <div className="space-y-1">
                <label className="block text-[10px] font-bold text-slate-400">
                  Əməkdaş Adı və ya Vəzifə Etiketi
                </label>
                <input
                  type="text"
                  data-testid="authz-name-input"
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                  placeholder="məs: Operator #1 və ya Əməkdaşın Adı"
                  className="w-full h-9 px-2.5 rounded-xl bg-[#081121] border border-[#334155] text-xs text-slate-100"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[10px] font-bold text-slate-400">
                  Şöbə Vəzifəsi (8 Rol)
                </label>
                <div className="flex items-center gap-1">
                  <select
                    data-testid="authz-role-select"
                    value={draftRoleId}
                    onChange={(e) => setDraftRoleId(e.target.value as StaffRoleId)}
                    className="flex-1 min-w-0 h-9 px-2 rounded-xl bg-[#081121] border border-[#334155] text-xs font-bold text-slate-100"
                  >
                    {ROLE_ORDER.map((rid) => (
                      <option key={rid} value={rid}>
                        {STAFF_ROLE_TEMPLATES[rid].title}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    data-testid="authz-apply-role-template-btn"
                    title="Rolun standart icazələrini tətbiq et"
                    aria-label="Rolun standart icazələrini tətbiq et"
                    onClick={() => handleRoleTemplateApply(draftRoleId)}
                    className="!min-w-0 !min-h-9 px-2 rounded-xl bg-[#162033] border border-[#FACC15] text-amber-300 text-[10px] font-extrabold cursor-pointer shrink-0 inline-flex items-center justify-center"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                  <AdminInfoHelpButton
                    testId="authz-apply-template-help-btn"
                    size="xs"
                    content={ADMIN_ACTION_HELP_META.applyRoleTemplate}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-[10px] font-bold text-slate-400">Giriş Loqini</label>
                <input
                  type="text"
                  data-testid="authz-login-input"
                  value={draftLogin}
                  onChange={(e) => setDraftLogin(e.target.value)}
                  placeholder="məs: *operator1*"
                  className="w-full h-9 px-2.5 rounded-xl bg-[#081121] border border-[#334155] font-mono text-xs text-slate-100"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[10px] font-bold text-slate-400">
                  Yeni Parol (boş qalsa dəyişməz)
                </label>
                <input
                  type="text"
                  data-testid="authz-password-input"
                  value={draftPassword}
                  onChange={(e) => setDraftPassword(e.target.value)}
                  placeholder="Ən azı 4 simvol"
                  className="w-full h-9 px-2.5 rounded-xl bg-[#081121] border border-[#334155] font-mono text-xs text-slate-100"
                />
              </div>

              <div className="space-y-1 sm:col-span-2">
                <label className="block text-[10px] font-bold text-slate-400">İş Növbəsi / Qrafik</label>
                <input
                  type="text"
                  data-testid="authz-shift-input"
                  value={draftShift}
                  onChange={(e) => setDraftShift(e.target.value)}
                  placeholder="məs: 09:00–18:00"
                  className="w-full h-9 px-2.5 rounded-xl bg-[#081121] border border-[#334155] text-xs text-slate-100"
                />
              </div>
            </div>
          </div>

          {/* 3. CENTRALIZED 20 PERMISSIONS MATRIX WITH ICONS & ? HELP */}
          <div
            data-testid="authz-permissions-matrix"
            className="rounded-2xl bg-[#111B2E] border-2 border-[#10B981] p-3 space-y-2.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-black text-emerald-300 inline-flex items-center gap-1.5">
                <UserCheck className="w-4 h-4" />
                <span>Görəcəyi Məlumatlar &amp; İcazələr (20 RBAC)</span>
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handleRoleTemplateApply(draftRoleId)}
                    className="!min-w-0 !min-h-7 px-2 py-0.5 rounded-lg bg-[#162033] border border-[#FACC15] text-amber-200 text-[9.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Rol Standartı
                  </button>
                  <AdminInfoHelpButton
                    size="xs"
                    content={ADMIN_ACTION_HELP_META.applyRoleTemplate}
                  />
                </div>
                <div className="inline-flex items-center gap-1">
                  <button
                    type="button"
                    data-testid="authz-preset-all-on"
                    onClick={() => {
                      const next = { ...draftPerms };
                      (Object.keys(next) as Array<keyof StaffPermissionsMap>).forEach((k) => {
                        next[k] = true;
                      });
                      setDraftPerms(next);
                    }}
                    className="!min-w-0 !min-h-7 px-2 py-0.5 rounded-lg bg-[#0E2A2F] border border-[#10B981] text-emerald-200 text-[9.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <CheckCircle2 className="w-3 h-3" />
                    Hamısını Aç
                  </button>
                  <AdminInfoHelpButton
                    size="xs"
                    content={ADMIN_ACTION_HELP_META.presetAllOn}
                  />
                </div>
                <div className="inline-flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setDraftPerms(createEmptyPermissionsMap())}
                    className="!min-w-0 !min-h-7 px-2 py-0.5 rounded-lg bg-[#2A121B] border border-[#EF4444] text-rose-200 text-[9.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <ShieldOff className="w-3 h-3" />
                    Hamısını Bağla
                  </button>
                  <AdminInfoHelpButton
                    size="xs"
                    content={ADMIN_ACTION_HELP_META.presetAllOff}
                  />
                </div>
              </div>
            </div>

            {(['ops', 'users', 'finance', 'governance'] as const).map((groupKey) => {
              const entries = STAFF_PERMISSION_META.filter((p) => p.group === groupKey);
              return (
                <div key={groupKey} className="space-y-1.5 pt-2 border-t border-[#26354F]">
                  <p className="text-[10px] font-black uppercase tracking-wider text-slate-300">
                    {GROUP_LABELS[groupKey]}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2">
                    {entries.map((perm) => {
                      const isOn = draftPerms[perm.key];
                      const helpMeta = STAFF_PERMISSION_HELP_META[perm.key];
                      return (
                        <div
                          key={perm.key}
                          className={`rounded-xl border p-2 flex items-center gap-1.5 transition-colors ${
                            isOn
                              ? 'bg-[#0E2A2F] border-[#10B981]'
                              : 'bg-[#0E1729] border-[#334155]'
                          }`}
                        >
                          <button
                            type="button"
                            data-testid={`authz-perm-toggle-${perm.key}`}
                            onClick={() =>
                              setDraftPerms((prev) => ({
                                ...prev,
                                [perm.key]: !prev[perm.key],
                              }))
                            }
                            className="!min-w-0 flex-1 text-left flex items-center gap-2 cursor-pointer"
                          >
                            <span
                              className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border ${
                                isOn
                                  ? 'bg-emerald-950 border-emerald-500/70 text-emerald-300'
                                  : 'bg-slate-900 border-slate-700 text-slate-400'
                              }`}
                            >
                              <StaffPermissionIcon permKey={perm.key} className="w-3.5 h-3.5" />
                            </span>
                            <div className="min-w-0 flex-1">
                              <p className="text-[11px] font-extrabold text-white truncate">
                                {perm.label}
                              </p>
                              <p className="text-[9.5px] text-slate-400 line-clamp-1">
                                {perm.desc}
                              </p>
                            </div>
                            <span
                              className={`px-2 py-0.5 rounded-lg text-[9px] font-black shrink-0 ${
                                isOn
                                  ? 'bg-[#10B981] text-slate-950'
                                  : 'bg-[#1E293B] text-slate-400'
                              }`}
                            >
                              {isOn ? 'Açıq' : 'Bağlı'}
                            </span>
                          </button>
                          <AdminInfoHelpButton
                            testId={`authz-perm-help-${perm.key}`}
                            size="xs"
                            content={helpMeta}
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          {/* 4. MODULE ORDER & VISIBILITY FOR THIS PERSON */}
          <div
            data-testid="authz-module-order-section"
            className="rounded-2xl bg-[#111B2E] border-2 border-[#A855F7] p-3 space-y-2"
          >
            <p className="text-xs font-black text-purple-300">
              Şəxsi Portal Bölmələrinin Sırası &amp; Görünməsi
            </p>
            <div className="space-y-1.5">
              {draftModuleOrder.map((modId) => {
                const def = modDefMap.get(modId);
                if (!def || !draftPerms[def.requiredPerm]) return null;
                const isHidden = draftHiddenModules.includes(modId);
                return (
                  <div
                    key={modId}
                    className="p-2 rounded-xl bg-[#0E1729] border border-[#293A57] flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-7 h-7 rounded-lg flex items-center justify-center border shrink-0"
                        style={{ borderColor: def.accentHex, color: def.accentHex }}
                      >
                        <StaffModuleIcon moduleId={modId} className="w-3.5 h-3.5" />
                      </span>
                      <span
                        className={`font-extrabold truncate ${
                          isHidden ? 'text-slate-500 line-through' : 'text-white'
                        }`}
                      >
                        {def.label}
                      </span>
                      {STAFF_MODULE_HELP_META[modId] && (
                        <AdminInfoHelpButton
                          testId={`authz-mod-help-${modId}`}
                          size="xs"
                          content={STAFF_MODULE_HELP_META[modId]}
                        />
                      )}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        data-testid={`authz-mod-up-${modId}`}
                        aria-label={`${def.label} yuxarı`}
                        onClick={() => handleMoveModule(modId, -1)}
                        className="!min-w-0 !min-h-7 w-7 h-7 rounded-lg bg-[#162033] border border-[#38BDF8] text-sky-200 flex items-center justify-center cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        data-testid={`authz-mod-down-${modId}`}
                        aria-label={`${def.label} aşağı`}
                        onClick={() => handleMoveModule(modId, 1)}
                        className="!min-w-0 !min-h-7 w-7 h-7 rounded-lg bg-[#162033] border border-[#38BDF8] text-sky-200 flex items-center justify-center cursor-pointer"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <AdminInfoHelpButton
                        size="xs"
                        content={ADMIN_ACTION_HELP_META.moveOrder}
                      />
                      <button
                        type="button"
                        data-testid={`authz-mod-vis-${modId}`}
                        onClick={() =>
                          setDraftHiddenModules((prev) =>
                            prev.includes(modId) ? prev.filter((x) => x !== modId) : [...prev, modId]
                          )
                        }
                        className={`!min-w-0 !min-h-7 px-2 py-0.5 rounded-lg border text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                          isHidden
                            ? 'bg-[#2A121B] border-[#EF4444] text-rose-200'
                            : 'bg-[#0E2A2F] border-[#10B981] text-emerald-200'
                        }`}
                      >
                        {isHidden ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                        <span>{isHidden ? 'Gizli' : 'Görünür'}</span>
                      </button>
                      <AdminInfoHelpButton
                        size="xs"
                        content={ADMIN_ACTION_HELP_META.toggleVisibility}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 5. SAVE & DELETE BAR */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex-1 min-w-[220px] flex items-center gap-1.5">
              <button
                type="button"
                data-testid="authz-save-staff-btn"
                onClick={handleSave}
                className="flex-1 min-h-11 px-4 py-2 rounded-2xl bg-[#0E2A2F] border-2 border-[#10B981] text-emerald-200 text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>
                  {isCreatingNew ? 'Yeni Əməkdaşı Yarat & Yetkiləndir' : 'Yadda Saxla & Tətbiq Et'}
                </span>
              </button>
              <AdminInfoHelpButton content={ADMIN_ACTION_HELP_META.saveStaff} />
            </div>

            {!isCreatingNew && !selectedId.startsWith('stf_default_') && (
              <div className="inline-flex items-center gap-1.5">
                {confirmDeleteId === selectedId ? (
                  <button
                    type="button"
                    data-testid="authz-confirm-delete-btn"
                    onClick={() => {
                      const next = deleteStaffAccount(selectedId, actorUid);
                      setStaffList(next);
                      if (next[0]) loadAccountIntoDraft(next[0]);
                      onShowToast('Əməkdaş hesabı silindi');
                    }}
                    className="!min-w-0 min-h-11 px-3 rounded-2xl bg-[#EF4444] text-white text-xs font-black inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Silməni Təsdiqlə</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    data-testid="authz-delete-staff-btn"
                    onClick={() => setConfirmDeleteId(selectedId)}
                    className="!min-w-0 min-h-11 px-3 rounded-2xl bg-[#2A121B] border border-[#EF4444] text-rose-200 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>Sil</span>
                  </button>
                )}
                <AdminInfoHelpButton content={ADMIN_ACTION_HELP_META.deleteStaff} />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
