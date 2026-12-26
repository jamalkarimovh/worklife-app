import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Plus,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Unlock,
  UserCheck,
  UserPlus,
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
import { StaffRolePortalView } from './StaffRolePortalView.tsx';

interface AdminRoleAuthorizationPanelProps {
  actorUid: string;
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
];

const GROUP_LABELS: Record<'ops' | 'users' | 'finance' | 'governance', string> = {
  ops: 'Əməliyyat, Dispetçer & Sistem',
  users: 'İstifadəçilər, KYC & Marketinq',
  finance: 'Maliyyə, Qaimələr & Hesabat',
  governance: 'Moderasiya, Arbitraj, HR & Direktor',
};

export function AdminRoleAuthorizationPanel({
  actorUid,
  onShowToast,
}: AdminRoleAuthorizationPanelProps) {
  const [staffList, setStaffList] = useState<StaffMemberAccount[]>(() => loadStaffAccounts());
  const [selectedId, setSelectedId] = useState<string>(() => loadStaffAccounts()[0]?.id ?? '');
  const [isCreatingNew, setIsCreatingNew] = useState(false);
  const [previewLivePortal, setPreviewLivePortal] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const initialSelected = staffList.find((s) => s.id === selectedId) ?? staffList[0];

  const [draftName, setDraftName] = useState(initialSelected?.fullName ?? '');
  const [draftRoleId, setDraftRoleId] = useState<StaffRoleId>(
    initialSelected?.roleId ?? 'operator_dispatch_tech'
  );
  const [draftLogin, setDraftLogin] = useState(initialSelected?.login ?? '');
  const [draftPassword, setDraftPassword] = useState(initialSelected?.password ?? '');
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
    setIsCreatingNew(false);
    setConfirmDeleteId(null);
    setDraftName(acct.fullName);
    setDraftRoleId(acct.roleId);
    setDraftLogin(acct.login);
    setDraftPassword(acct.password);
    setDraftShift(acct.shiftLabel || STAFF_ROLE_TEMPLATES[acct.roleId].defaultShift);
    setDraftStatus(acct.status);
    setDraftPerms({ ...acct.permissions });
    setDraftModuleOrder([...acct.moduleOrder]);
    setDraftHiddenModules([...acct.hiddenModules]);
  };

  const handleStartNewStaff = () => {
    const role: StaffRoleId = 'operator_dispatch_tech';
    const nextNum = staffList.length + 1;
    setIsCreatingNew(true);
    setConfirmDeleteId(null);
    setDraftName('');
    setDraftRoleId(role);
    setDraftLogin(`*heyət${nextNum}*`);
    setDraftPassword(`pass${100 + nextNum}`);
    setDraftShift(STAFF_ROLE_TEMPLATES[role].defaultShift);
    setDraftStatus('active');
    setDraftPerms(getDefaultPermissionsForRole(role));
    setDraftModuleOrder(getDefaultModuleOrderForRole(role));
    setDraftHiddenModules([]);
  };

  const handleRoleTemplateApply = (roleId: StaffRoleId) => {
    setDraftRoleId(roleId);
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
    onShowToast(
      `${res.account.fullName} üçün vəzifə və səlahiyyətlər yadda saxlanıldı`
    );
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

  const previewAccount: StaffMemberAccount = {
    id: isCreatingNew ? 'preview_new' : selectedId,
    fullName: draftName || activeTemplate.defaultFullName,
    roleId: draftRoleId,
    login: draftLogin || activeTemplate.defaultLogin,
    password: draftPassword || activeTemplate.defaultPassword,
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
          onShowToast={onShowToast}
        />
      </div>
    );
  }

  return (
    <div data-testid="admin-role-authz-panel" className="space-y-3 min-w-0">
      {/* 1. TOP ROLE / STAFF SWITCHER */}
      <div
        data-testid="authz-staff-selector"
        className="rounded-2xl bg-[#111B2E] border-2 border-[#FACC15] p-3 space-y-2.5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-black text-amber-300 inline-flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4" />
              <span>Yetkiləndir &amp; Vəzifələndir Mərkəzi</span>
            </p>
            <p className="text-[10.5px] text-slate-400">
              Yuxarıdan şəxsi və ya vəzifəni seçin, login/parol və bütün görmə-icra icazələrini tək yerdən idarə edin.
            </p>
          </div>
          <button
            type="button"
            data-testid="authz-add-staff-btn"
            onClick={handleStartNewStaff}
            className="!min-w-0 !min-h-8 px-2.5 py-1 rounded-xl bg-[#0E2A2F] border-2 border-[#10B981] text-emerald-200 text-[10.5px] font-black inline-flex items-center gap-1 cursor-pointer shrink-0"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>+ Yeni Əməkdaş</span>
          </button>
        </div>

        {/* Horizontal Swipeable Staff Selector Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto wl-hide-scrollbar pb-1 touch-pan-x">
          {staffList.map((s) => {
            const tpl = STAFF_ROLE_TEMPLATES[s.roleId];
            const isSel = !isCreatingNew && selectedId === s.id;
            return (
              <button
                key={s.id}
                type="button"
                data-testid={`authz-staff-pill-${s.id}`}
                onClick={() => loadAccountIntoDraft(s)}
                style={{
                  borderColor: isSel ? '#FACC15' : tpl.accentHex,
                  backgroundColor: isSel ? '#1D283F' : '#0E1729',
                }}
                className="!min-w-0 !min-h-9 shrink-0 px-2.5 py-1 rounded-xl border-2 text-left cursor-pointer"
              >
                <p className="text-[10.5px] font-extrabold text-white whitespace-nowrap">
                  {s.fullName}
                </p>
                <p className="text-[9px] font-mono whitespace-nowrap" style={{ color: tpl.accentHex }}>
                  {s.login} · {tpl.shortTitle}
                </p>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            data-testid="authz-staff-select"
            aria-label="Vəzifə sahibi seç"
            value={isCreatingNew ? '__new__' : selectedId}
            onChange={(e) => {
              if (e.target.value === '__new__') {
                handleStartNewStaff();
                return;
              }
              const found = staffList.find((s) => s.id === e.target.value);
              if (found) loadAccountIntoDraft(found);
            }}
            className="flex-1 min-w-[180px] h-9 px-2.5 rounded-xl bg-[#081121] border border-[#38BDF8]/50 text-xs font-bold text-slate-100"
          >
            {isCreatingNew && <option value="__new__">+ Yeni Əməkdaş Yaradılır...</option>}
            {staffList.map((s) => (
              <option key={s.id} value={s.id}>
                {s.fullName} ({s.login}) — {STAFF_ROLE_TEMPLATES[s.roleId].shortTitle}
              </option>
            ))}
          </select>

          <button
            type="button"
            data-testid="authz-preview-portal-btn"
            onClick={() => setPreviewLivePortal(true)}
            className="!min-w-0 !min-h-9 px-3 rounded-xl bg-[#10233D] border-2 border-[#38BDF8] text-sky-200 text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer shrink-0"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Portalını Canlı Önizlə</span>
          </button>
        </div>
      </div>

      {/* 2. IDENTITY, ROLE & CREDENTIALS EDITOR */}
      <div className="rounded-2xl bg-[#111B2E] border-2 border-[#38BDF8] p-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-black text-sky-300 inline-flex items-center gap-1.5">
            <KeyRound className="w-4 h-4" />
            <span>
              {isCreatingNew ? 'Yeni Əməkdaş Giriş & Vəzifə Məlumatları' : 'Seçilmiş Şəxs · Giriş & Vəzifə'}
            </span>
          </p>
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
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 lg:gap-3">
          <div className="space-y-1">
            <label className="block text-[10px] font-bold text-slate-400">Ad Soyad</label>
            <input
              type="text"
              data-testid="authz-name-input"
              value={draftName}
              onChange={(e) => setDraftName(e.target.value)}
              placeholder="məs: Sənan Operator"
              className="w-full h-9 px-2.5 rounded-xl bg-[#081121] border border-[#334155] text-xs text-slate-100"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-[10px] font-bold text-slate-400">Şöbə Vəzifəsi (8 Rol)</label>
            <div className="flex gap-1">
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
                onClick={() => handleRoleTemplateApply(draftRoleId)}
                className="!min-w-0 !min-h-9 px-2 rounded-xl bg-[#162033] border border-[#FACC15] text-amber-300 text-[10px] font-extrabold cursor-pointer shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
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
            <label className="block text-[10px] font-bold text-slate-400">Giriş Parolu</label>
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
              className="w-full h-8 px-2.5 rounded-xl bg-[#081121] border border-[#334155] text-xs text-slate-100"
            />
          </div>
        </div>
      </div>

      {/* 3. CENTRALIZED PERMISSIONS MATRIX */}
      <div
        data-testid="authz-permissions-matrix"
        className="rounded-2xl bg-[#111B2E] border-2 border-[#10B981] p-3 space-y-2.5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-black text-emerald-300 inline-flex items-center gap-1.5">
            <UserCheck className="w-4 h-4" />
            <span>Görəcəyi Məlumatlar &amp; İcazələr (Tək Mərkəz)</span>
          </p>
          <div className="flex flex-wrap gap-1">
            <button
              type="button"
              onClick={() => handleRoleTemplateApply(draftRoleId)}
              className="!min-w-0 !min-h-6 px-2 py-0.5 rounded-lg bg-[#162033] border border-[#FACC15] text-amber-200 text-[9.5px] font-bold cursor-pointer"
            >
              Rol Standartı
            </button>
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
              className="!min-w-0 !min-h-6 px-2 py-0.5 rounded-lg bg-[#0E2A2F] border border-[#10B981] text-emerald-200 text-[9.5px] font-bold cursor-pointer"
            >
              Hamısını Aç
            </button>
            <button
              type="button"
              onClick={() => setDraftPerms(createEmptyPermissionsMap())}
              className="!min-w-0 !min-h-6 px-2 py-0.5 rounded-lg bg-[#2A121B] border border-[#EF4444] text-rose-200 text-[9.5px] font-bold cursor-pointer"
            >
              Hamısını Bağla
            </button>
          </div>
        </div>

        {(['ops', 'users', 'finance', 'governance'] as const).map((groupKey) => {
          const entries = STAFF_PERMISSION_META.filter((p) => p.group === groupKey);
          return (
            <div key={groupKey} className="space-y-1.5 pt-1.5 border-t border-[#26354F]">
              <p className="text-[10px] font-black uppercase tracking-wider text-slate-300">
                {GROUP_LABELS[groupKey]}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5 lg:gap-2">
                {entries.map((perm) => {
                  const isOn = draftPerms[perm.key];
                  return (
                    <button
                      key={perm.key}
                      type="button"
                      data-testid={`authz-perm-toggle-${perm.key}`}
                      onClick={() =>
                        setDraftPerms((prev) => ({
                          ...prev,
                          [perm.key]: !prev[perm.key],
                        }))
                      }
                      className={`!min-w-0 p-2 rounded-xl border text-left flex items-center justify-between gap-2 cursor-pointer ${
                        isOn
                          ? 'bg-[#0E2A2F] border-[#10B981]'
                          : 'bg-[#0E1729] border-[#334155]'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-[11px] font-extrabold text-white truncate">{perm.label}</p>
                        <p className="text-[9.5px] text-slate-400 line-clamp-1">{perm.desc}</p>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-lg text-[9.5px] font-black shrink-0 ${
                          isOn
                            ? 'bg-[#10B981] text-slate-950'
                            : 'bg-[#1E293B] text-slate-400'
                        }`}
                      >
                        {isOn ? 'Açıq' : 'Bağlı'}
                      </span>
                    </button>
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
        <div className="space-y-1">
          {draftModuleOrder.map((modId) => {
            const def = modDefMap.get(modId);
            if (!def || !draftPerms[def.requiredPerm]) return null;
            const isHidden = draftHiddenModules.includes(modId);
            return (
              <div
                key={modId}
                className="p-2 rounded-xl bg-[#0E1729] border border-[#293A57] flex items-center justify-between gap-2 text-xs"
              >
                <span className={`font-extrabold truncate ${isHidden ? 'text-slate-500 line-through' : 'text-white'}`}>
                  {def.label}
                </span>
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
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 5. SAVE & DELETE BAR */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          data-testid="authz-save-staff-btn"
          onClick={handleSave}
          className="flex-1 min-w-[200px] min-h-11 px-4 py-2 rounded-2xl bg-[#0E2A2F] border-2 border-[#10B981] text-emerald-200 text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Check className="w-4 h-4" />
          <span>{isCreatingNew ? 'Yeni Əməkdaşı Yarat & Yetkiləndir' : 'Yadda Saxla & Tətbiq Et'}</span>
        </button>

        {!isCreatingNew && !selectedId.startsWith('stf_default_') && (
          confirmDeleteId === selectedId ? (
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
              <Plus className="w-3.5 h-3.5 rotate-45" />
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
          )
        )}
      </div>
    </div>
  );
}
