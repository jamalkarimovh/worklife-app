import { useState } from 'react';
import {
  Activity,
  Ban,
  CheckCircle2,
  Eye,
  Headphones,
  Lock,
  MessageSquare,
  Plus,
  Send,
  Shield,
  ShieldAlert,
  ShieldCheck,
  ToggleLeft,
  ToggleRight,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import type { AuditLogEntry } from '../../core/auditLedger.ts';
import { SectionCloseButton } from '../../shared/components/SectionCloseButton.tsx';
import { ADMIN_PERMISSION_GUIDES } from './adminPermissionGuides.ts';
import { AdminInfoHelpButton } from './AdminInfoHelpButton.tsx';
import { AdminCornerHelp } from './adminCornerHelp.tsx';
import { formatSanctionKindAz } from './adminLabels.ts';
import {
  addOperatorInternalNote,
  appendSupportMessage,
  banSubAdminAccount,
  createSubAdminAccount,
  createSupportOperator,
  deleteSubAdminAccount,
  deleteSupportOperator,
  loadSupportMessages,
  loadSupportOperators,
  reassignSupportTicket,
  setSubAdminStatus,
  toggleAdminPermissionBySuperAdmin,
  updateSubAdminPermission,
  updateSupportOperatorStatus,
  type AdminPermissionsConfig,
  type AdminSystemConfig,
  type SanctionDurationLabel,
  type UserSanctionRecord,
} from '../../services/worklifeStore.ts';

export const ADMIN_VIEW_PERMISSIONS: Array<{ key: keyof AdminPermissionsConfig; label: string }> = [
  { key: 'canViewFinance', label: 'Maliyyə & Qaimələri görsün' },
  { key: 'canViewCouriers', label: 'Kuryer və marşrutları görsün' },
  { key: 'canViewChats', label: 'İstifadəçi yazışmalarını görsün' },
  { key: 'canViewAudit', label: 'Audit jurnalını görsün' },
  { key: 'canViewOperators', label: 'Operator panelinə baxsın' },
];

export const ADMIN_ACTION_PERMISSIONS: Array<{ key: keyof AdminPermissionsConfig; label: string }> = [
  { key: 'canManageUsers', label: 'İstifadəçiləri idarə / blokla / ban et' },
  { key: 'canDeleteUsers', label: 'İstifadəçi qeydiyyatını sil' },
  { key: 'canManageJobs', label: 'Elanları idarə / dəyiş / sil' },
  { key: 'canManageOrders', label: 'Market sifarişlərini idarə et' },
  { key: 'canManageReviews', label: 'Rəyləri redaktə / sil' },
  { key: 'canEditCompanyOffice', label: 'Şirkətin ofis ünvanı və telefonunu dəyiş' },
  { key: 'canManagePrices', label: 'Qiymət və ödəniş məlumatlarını dəyiş' },
  { key: 'canEditTexts', label: 'Görünüş, mətn və düymə adlarını dəyiş' },
  { key: 'canReorderSections', label: 'Bölmələrin yerini və görünürlüyünü dəyiş' },
  { key: 'canSendExecutiveLetters', label: 'İdarə Heyəti məktubu və təklifi göndər' },
];

export const ALL_ADMIN_PERMISSION_LABELS = [
  ...ADMIN_VIEW_PERMISSIONS,
  ...ADMIN_ACTION_PERMISSIONS,
];

function buildPermissionPreset(
  preset: 'full' | 'moderator' | 'finance' | 'readonly',
  base: AdminPermissionsConfig
): AdminPermissionsConfig {
  if (preset === 'full') {
    const allTrue = { ...base };
    for (const k of Object.keys(allTrue) as Array<keyof AdminPermissionsConfig>) {
      allTrue[k] = true;
    }
    return allTrue;
  }
  if (preset === 'readonly') {
    return {
      ...base,
      canManageUsers: false,
      canDeleteUsers: false,
      canManageJobs: false,
      canManageOrders: false,
      canManageReviews: false,
      canEditCompanyOffice: false,
      canManagePrices: false,
      canEditTexts: false,
      canReorderSections: false,
      canSendExecutiveLetters: false,
      canViewAudit: true,
      canViewFinance: true,
      canViewCouriers: true,
      canViewChats: true,
      canViewOperators: false,
    };
  }
  if (preset === 'finance') {
    return {
      ...base,
      canManageUsers: false,
      canDeleteUsers: false,
      canManageJobs: false,
      canManageReviews: false,
      canEditTexts: false,
      canReorderSections: false,
      canViewFinance: true,
      canManagePrices: true,
      canManageOrders: true,
      canViewAudit: true,
      canViewCouriers: false,
      canViewChats: false,
      canViewOperators: false,
    };
  }
  return {
    ...base,
    canManageUsers: true,
    canDeleteUsers: false,
    canManageJobs: true,
    canManageReviews: true,
    canViewChats: true,
    canViewCouriers: true,
    canViewAudit: true,
    canViewFinance: false,
    canManagePrices: false,
    canEditCompanyOffice: false,
    canEditTexts: false,
    canReorderSections: false,
    canViewOperators: false,
  };
}

export function SuperAdminCreateAdminView({
  accountUid,
  config,
  onConfigUpdated,
  onCreatedGoManage,
  onClose,
  onShowToast,
}: {
  accountUid: string;
  config: AdminSystemConfig;
  onConfigUpdated: (next: AdminSystemConfig) => void;
  onCreatedGoManage: () => void;
  onClose?: () => void;
  onShowToast: (msg: string) => void;
}) {
  const nextSlot = config.subAdmins.length + 2;
  const [name, setName] = useState(`Admin ${nextSlot}`);
  const [login, setLogin] = useState(`*admin${nextSlot}*`);
  const [password, setPassword] = useState(`admin${nextSlot}`);
  const [draftPerms, setDraftPerms] = useState<AdminPermissionsConfig>(() => ({
    ...config.adminPermissions,
  }));

  const handleToggleDraft = (key: keyof AdminPermissionsConfig) => {
    setDraftPerms((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleCreate = () => {
    const res = createSubAdminAccount({
      displayName: name,
      login,
      password,
      permissions: draftPerms,
      actorUid: accountUid,
    });
    if (!res.ok) {
      onShowToast(res.error || 'Admin yaradılmadı');
      return;
    }
    const updated = { ...config, subAdmins: [...config.subAdmins, res.account!] };
    onConfigUpdated(updated);
    onShowToast(`${res.account!.displayName} (${res.account!.login}) yaradıldı!`);
    onCreatedGoManage();
  };

  return (
    <div data-testid="superadmin-create-admin-view" className="space-y-3">
      <div className="relative p-3.5 pl-5 rounded-2xl wl-cockpit-card border-amber-500/45 space-y-2.5">
        <AdminCornerHelp k="super_create_admin" className="top-1.5 left-1.5" />
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <UserPlus className="w-4 h-4 text-amber-400 shrink-0" />
            <p className="text-xs font-black text-amber-300 uppercase tracking-wide truncate">
              Yeni Admin Paneli Hazırla
            </p>
          </div>
          {onClose && (
            <SectionCloseButton
              testId="superadmin-create-admin-close-btn"
              variant="dark"
              label="Yeni admin bölməsini bağla"
              onClick={onClose}
            />
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <input
            type="text"
            data-testid="superadmin-create-name-input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Admin Adı (məs: Əli - Bakı)"
            className="h-9 px-3 rounded-lg border border-sky-500/25 bg-[#0A1323] text-slate-100 text-xs"
          />
          <input
            type="text"
            data-testid="superadmin-create-login-input"
            value={login}
            onChange={(e) => setLogin(e.target.value)}
            placeholder="Loqin (məs: *admin2*)"
            className="h-9 px-3 rounded-lg border border-sky-500/25 bg-[#0A1323] text-slate-100 text-xs font-mono"
          />
          <input
            type="text"
            data-testid="superadmin-create-password-input"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Parol (ən azı 4 simvol)"
            className="h-9 px-3 rounded-lg border border-sky-500/25 bg-[#0A1323] text-slate-100 text-xs font-mono"
          />
        </div>

        <div className="flex flex-wrap gap-1.5 pt-1">
          <span className="text-[10px] font-bold text-slate-400 self-center mr-1">
            Hazır şablonlar:
          </span>
          {(
            [
              { id: 'full', label: 'Tam Səlahiyyət' },
              { id: 'moderator', label: 'Moderasiya' },
              { id: 'finance', label: 'Maliyyə & Qaimə' },
              { id: 'readonly', label: 'Yalnız İzləyici' },
            ] as const
          ).map((p) => (
            <button
              key={p.id}
              type="button"
              data-testid={`superadmin-preset-${p.id}`}
              onClick={() => setDraftPerms(buildPermissionPreset(p.id, config.adminPermissions))}
              className="!min-w-0 px-2 py-1 rounded-lg wl-btn-glass-amber text-amber-200 text-[10px] font-bold cursor-pointer"
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* View restrictions */}
      <div className="p-3 rounded-2xl wl-cockpit-card border-sky-500/35 space-y-1.5">
        <p className="text-xs font-extrabold text-sky-300 flex items-center gap-1.5">
          <Eye className="w-3.5 h-3.5" />
          Görmə İcazələri (Nələrə Baxa Bilsin?)
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
          {ADMIN_VIEW_PERMISSIONS.map(({ key, label }) => {
            const on = draftPerms[key];
            const guide = ADMIN_PERMISSION_GUIDES[key];
            return (
              <div
                key={key}
                className="p-2 rounded-lg wl-cockpit-subcard flex items-center gap-1.5 text-[11px]"
              >
                <button
                  type="button"
                  data-testid={`create-perm-toggle-${key}`}
                  onClick={() => handleToggleDraft(key)}
                  className="!min-w-0 flex-1 flex items-center justify-between gap-2 text-left cursor-pointer"
                >
                  <span className="text-slate-200 truncate">{label}</span>
                  <span className={on ? 'text-emerald-400 font-extrabold shrink-0' : 'text-rose-400 font-extrabold shrink-0'}>
                    {on ? 'Görsün ✓' : 'Gizli ✕'}
                  </span>
                </button>
                {guide && (
                  <AdminInfoHelpButton
                    size="xs"
                    content={{
                      title: label,
                      badge: 'Görmə İcazəsi',
                      whatItDoes: guide.whatItDoes,
                      whenEnabled: guide.whenEnabled,
                      whenDisabled: guide.whenDisabled,
                      usageExample: guide.example,
                      accentHex: guide.borderHex,
                    }}
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Action permissions */}
      <div className="p-3 rounded-2xl wl-cockpit-card border-emerald-500/35 space-y-1.5">
        <p className="text-xs font-extrabold text-emerald-300 flex items-center gap-1.5">
          <Lock className="w-3.5 h-3.5" />
          Toxunma və İcra Səlahiyyətləri (Nələri Edə Bilsin?)
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
          {ADMIN_ACTION_PERMISSIONS.map(({ key, label }) => {
            const on = draftPerms[key];
            const guide = ADMIN_PERMISSION_GUIDES[key];
            return (
              <div
                key={key}
                className="p-2 rounded-lg wl-cockpit-subcard flex items-center gap-1.5 text-[11px]"
              >
                <button
                  type="button"
                  data-testid={`create-perm-toggle-${key}`}
                  onClick={() => handleToggleDraft(key)}
                  className="!min-w-0 flex-1 flex items-center justify-between gap-2 text-left cursor-pointer"
                >
                  <span className="text-slate-200 truncate">{label}</span>
                  <span className={on ? 'text-emerald-400 font-extrabold shrink-0' : 'text-rose-400 font-extrabold shrink-0'}>
                    {on ? 'Açıq' : 'Bağlı'}
                  </span>
                </button>
                {guide && (
                  <AdminInfoHelpButton
                    size="xs"
                    content={{
                      title: label,
                      badge: 'İcra İcazəsi',
                      whatItDoes: guide.whatItDoes,
                      whenEnabled: guide.whenEnabled,
                      whenDisabled: guide.whenDisabled,
                      usageExample: guide.example,
                      accentHex: guide.borderHex,
                    }}
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>

      <button
        type="button"
        data-testid="superadmin-create-admin-submit-btn"
        onClick={handleCreate}
        className="w-full min-h-10 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer"
      >
        <Plus className="w-4 h-4" />
        <span>Admin Panelini Yarat və İstifadəyə Ver</span>
      </button>
    </div>
  );
}

export function SuperAdminManageAdminsView({
  accountUid,
  config,
  audits,
  sanctions,
  onOpenCreateAdmin,
  onRefresh,
  onClose,
  onShowToast,
}: {
  accountUid: string;
  config: AdminSystemConfig;
  audits: AuditLogEntry[];
  sanctions: UserSanctionRecord[];
  onOpenCreateAdmin: () => void;
  onRefresh: () => void;
  onClose?: () => void;
  onShowToast: (msg: string) => void;
}) {
  const [selectedSubAdminId, setSelectedSubAdminId] = useState<string | null>(null);
  const [quickName, setQuickName] = useState(`Admin ${config.subAdmins.length + 2}`);
  const [quickLogin, setQuickLogin] = useState(`*admin${config.subAdmins.length + 2}*`);
  const [quickPwd, setQuickPwd] = useState(`admin${config.subAdmins.length + 2}`);
  const [banReasonDraft, setBanReasonDraft] = useState('');
  const [banDuration, setBanDuration] = useState<SanctionDurationLabel>('24 saat');

  const handleQuickCreate = () => {
    const res = createSubAdminAccount({
      displayName: quickName,
      login: quickLogin,
      password: quickPwd,
      actorUid: accountUid,
    });
    if (!res.ok) {
      onShowToast(res.error || 'Admin yaradılmadı');
      return;
    }
    const nextIdx = config.subAdmins.length + 3;
    setQuickName(`Admin ${nextIdx}`);
    setQuickLogin(`*admin${nextIdx}*`);
    setQuickPwd(`admin${nextIdx}`);
    onRefresh();
    onShowToast(`${res.account!.displayName} (${res.account!.login}) yaradıldı!`);
  };

  return (
    <div data-testid="superadmin-manage-admins-view" className="space-y-3">
      {/* Quick create banner + link to full granular creator */}
      <div className="relative p-3 pl-5 rounded-2xl wl-cockpit-card border-amber-500/45 space-y-2">
        <AdminCornerHelp k="super_admins_list" className="top-1.5 left-1.5" />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-extrabold text-amber-300 flex items-center gap-1.5">
            <Users className="w-4 h-4" />
            Bütün Adminlər və Nəzarət Mərkəzi ({config.subAdmins.length + 1})
          </p>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onOpenCreateAdmin}
              className="px-2.5 py-1 rounded-lg bg-amber-500 text-slate-950 text-[10.5px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5" /> Ətraflı İcazələrlə Yarat
            </button>
            {onClose && (
              <SectionCloseButton
                testId="superadmin-manage-admins-close-btn"
                variant="dark"
                label="Adminlər bölməsini bağla"
                onClick={onClose}
              />
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
          <input
            type="text"
            data-testid="superadmin-new-admin-name"
            value={quickName}
            onChange={(e) => setQuickName(e.target.value)}
            placeholder="Admin Adı"
            className="h-9 px-3 rounded-lg border border-sky-500/25 bg-[#0A1323] text-slate-100 text-xs"
          />
          <input
            type="text"
            data-testid="superadmin-new-admin-login"
            value={quickLogin}
            onChange={(e) => setQuickLogin(e.target.value)}
            placeholder="Loqin (*admin2*)"
            className="h-9 px-3 rounded-lg border border-sky-500/25 bg-[#0A1323] text-slate-100 text-xs font-mono"
          />
          <input
            type="text"
            data-testid="superadmin-new-admin-password"
            value={quickPwd}
            onChange={(e) => setQuickPwd(e.target.value)}
            placeholder="Parol"
            className="h-9 px-3 rounded-lg border border-sky-500/25 bg-[#0A1323] text-slate-100 text-xs font-mono"
          />
        </div>
        <button
          type="button"
          data-testid="superadmin-create-admin-btn"
          onClick={handleQuickCreate}
          className="min-h-9 px-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Yeni Admin Yarat və İstifadəyə Ver</span>
        </button>
      </div>

      {/* Created Sub-Admins full telemetry, ban, suspend, permissions */}
      {config.subAdmins.map((sa) => {
        const isSelected = selectedSubAdminId === sa.id;
        const adminActions = audits.filter(
          (a) =>
            a.actorUid.includes(sa.login) ||
            a.actorUid === sa.id ||
            a.summary.includes(sa.login) ||
            a.summary.includes(sa.id)
        );
        const adminBansApplied = sanctions.filter(
          (s) => s.actorUid.includes(sa.login) || s.actorUid === sa.id
        );

        return (
          <div
            key={sa.id}
            data-testid={`subadmin-card-${sa.login}`}
            className="p-3 rounded-2xl wl-cockpit-card space-y-2"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-white">
                  {sa.displayName} · <span className="font-mono text-amber-300">{sa.login}</span>
                </p>
                <p className="text-[10px] font-mono text-slate-400">
                  Parol: •••••• (SHA-256) · Status:{' '}
                  <span
                    className={
                      sa.status === 'active'
                        ? 'text-emerald-400 font-bold'
                        : 'text-rose-400 font-bold'
                    }
                  >
                    {sa.status === 'active'
                      ? 'Aktiv ✓'
                      : sa.status === 'banned'
                        ? `Ban (${sa.banDurationLabel || 'Məhdud'}) ✕`
                        : 'Dayandırılıb ✕'}
                  </span>
                </p>
                <p className="text-[10px] text-sky-300">
                  Son baxdığı bölmə: <strong>{sa.lastViewedSection || 'Hələ daxil olmayıb'}</strong> ·
                  Əməliyyat: {adminActions.length} · Blok/Ban etdiyi: {adminBansApplied.length}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1">
                <button
                  type="button"
                  data-testid={`subadmin-inspect-${sa.login}`}
                  onClick={() => setSelectedSubAdminId(isSelected ? null : sa.id)}
                  className="!min-w-0 px-2 py-1 rounded-lg wl-btn-glass-amber text-amber-200 text-[10px] font-bold cursor-pointer"
                >
                  {isSelected ? 'Bağla' : 'İcazə & Hərəkətləri'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSubAdminStatus({
                      adminId: sa.id,
                      status: sa.status === 'active' ? 'suspended' : 'active',
                      actorUid: accountUid,
                    });
                    onRefresh();
                    onShowToast(sa.status === 'active' ? 'Admin dayandırıldı' : 'Admin aktiv edildi');
                  }}
                  className={`px-2 py-1 rounded-lg text-[10px] font-bold cursor-pointer ${
                    sa.status === 'active'
                      ? 'bg-amber-900 text-amber-100'
                      : 'bg-emerald-700 text-white'
                  }`}
                >
                  {sa.status === 'active' ? 'Dayandır' : 'Aktiv et'}
                </button>
                <button
                  type="button"
                  data-testid={`subadmin-ban-${sa.login}`}
                  onClick={() => {
                    banSubAdminAccount({
                      adminId: sa.id,
                      durationLabel: banDuration,
                      reason: banReasonDraft || 'Super Admin məhdudiyyəti',
                      actorUid: accountUid,
                    });
                    onRefresh();
                    onShowToast(`${sa.displayName} ban edildi (${banDuration})`);
                  }}
                  className="px-2 py-1 rounded-lg bg-rose-900 text-rose-100 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Ban className="w-3 h-3" /> Ban
                </button>
                <button
                  type="button"
                  onClick={() => {
                    deleteSubAdminAccount({ adminId: sa.id, actorUid: accountUid });
                    onRefresh();
                    onShowToast(`${sa.displayName} silindi`);
                  }}
                  className="p-1.5 rounded-lg bg-rose-950 border border-rose-800 text-rose-300 cursor-pointer"
                  aria-label={`${sa.displayName} sil`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {isSelected && (
              <div className="pt-2 border-t border-slate-800 space-y-2.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  <select
                    value={banDuration}
                    onChange={(e) => setBanDuration(e.target.value as SanctionDurationLabel)}
                    className="h-8 px-2 rounded-lg border border-sky-500/25 bg-[#0A1323] text-slate-100 text-[10.5px]"
                  >
                    <option value="1 saat">Ban: 1 saat</option>
                    <option value="24 saat">Ban: 24 saat</option>
                    <option value="7 gün">Ban: 7 gün</option>
                    <option value="30 gün">Ban: 30 gün</option>
                    <option value="Ömürlük">Ban: Ömürlük</option>
                  </select>
                  <input
                    type="text"
                    value={banReasonDraft}
                    onChange={(e) => setBanReasonDraft(e.target.value)}
                    placeholder="Ban / blok səbəbi..."
                    className="h-8 px-2.5 rounded-lg border border-sky-500/25 bg-[#0A1323] text-slate-100 text-[10.5px]"
                  />
                </div>

                {sa.viewedSections && sa.viewedSections.length > 0 && (
                  <p className="text-[10px] text-slate-300">
                    <strong>Baxdığı bölmələr:</strong> {sa.viewedSections.join(' → ')}
                  </p>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {ALL_ADMIN_PERMISSION_LABELS.map(({ key, label }) => {
                    const allowed = sa.permissions[key];
                    return (
                      <button
                        key={key}
                        type="button"
                        data-testid={`subadmin-perm-${sa.login}-${key}`}
                        onClick={() => {
                          updateSubAdminPermission({
                            adminId: sa.id,
                            key,
                            enabled: !allowed,
                            actorUid: accountUid,
                          });
                          onRefresh();
                        }}
                        className="p-2 rounded-lg wl-cockpit-subcard flex items-center justify-between text-[10.5px] cursor-pointer"
                      >
                        <span className="truncate">{label}</span>
                        <span className={allowed ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'}>
                          {allowed ? 'Açıq' : 'Bağlı'}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="space-y-1">
                  <p className="text-[10.5px] font-bold text-slate-300">
                    Fəaliyyət və Blok/Ban Tarixçəsi ({adminActions.length + adminBansApplied.length})
                  </p>
                  {adminBansApplied.slice(0, 5).map((s) => (
                    <p key={s.id} className="text-[10px] font-mono text-rose-300">
                      • [Sanksiya] {s.targetName} — {formatSanctionKindAz(s.kind)} ({s.durationLabel})
                    </p>
                  ))}
                  {adminActions.slice(0, 6).map((act) => (
                    <p key={act.id} className="text-[10px] font-mono text-slate-400">
                      • {act.summary} ({new Date(act.timestampIso).toLocaleTimeString()})
                    </p>
                  ))}
                  {adminActions.length === 0 && adminBansApplied.length === 0 && (
                    <p className="text-[10px] text-slate-500">Hələ qeydə alınmış hərəkət yoxdur.</p>
                  )}
                </div>
              </div>
            )}
          </div>
        );
      })}

      {/* Primary *admin* account matrix (preserves existing toggle test IDs) */}
      <div className="space-y-1.5">
        <div className="p-2.5 rounded-xl bg-amber-950/40 border border-amber-700/60 flex items-center gap-2 text-[11px] font-bold text-amber-200">
          <ShieldAlert className="w-4 h-4 shrink-0 text-amber-400" />
          <span>Əsas Admin (*admin*) üzrə Qlobal Səlahiyyət Matrisi (Aç/Bağla):</span>
        </div>
        {ALL_ADMIN_PERMISSION_LABELS.map(({ key, label }) => {
          const enabled = config.adminPermissions[key];
          return (
            <button
              key={key}
              type="button"
              data-testid={`super-admin-toggle-${key}`}
              onClick={() => {
                toggleAdminPermissionBySuperAdmin({
                  key,
                  enabled: !enabled,
                  actorUid: accountUid,
                });
                onRefresh();
                onShowToast(`${label}: ${!enabled ? 'Açıldı' : 'Bağlandı'}`);
              }}
              className="w-full p-2.5 rounded-xl wl-cockpit-card flex items-center justify-between gap-2 text-left cursor-pointer"
            >
              <span className="text-xs font-bold text-slate-100">{label}</span>
              {enabled ? (
                <span className="inline-flex items-center gap-1 text-emerald-400 text-xs font-extrabold">
                  <ToggleRight className="w-5 h-5" /> Açıq
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-rose-400 text-xs font-extrabold">
                  <ToggleLeft className="w-5 h-5" /> Bağlı
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function SuperAdminOperatorsView({
  accountUid,
  onRefresh,
  onClose,
  onShowToast,
}: {
  accountUid: string;
  onRefresh: () => void;
  onClose?: () => void;
  onShowToast: (msg: string) => void;
}) {
  const [operators, setOperators] = useState(() => loadSupportOperators());
  const [opName, setOpName] = useState('');
  const [opLogin, setOpLogin] = useState('');
  const [noteTargetId, setNoteTargetId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [replyDraft, setReplyDraft] = useState('');

  const messages = loadSupportMessages().filter((m) => m.id !== 'sup-init-1');
  const lastMsg = messages[messages.length - 1];
  const hasUnanswered = Boolean(lastMsg && lastMsg.from === 'user');

  const syncOps = (next = loadSupportOperators()) => {
    setOperators(next);
    onRefresh();
  };

  const handleCreateOp = () => {
    const res = createSupportOperator({ name: opName, login: opLogin, actorUid: accountUid });
    if (!res.ok) {
      onShowToast(res.error || 'Operator əlavə edilmədi');
      return;
    }
    setOpName('');
    setOpLogin('');
    syncOps();
    onShowToast(`${res.operator!.name} operator kimi əlavə edildi`);
  };

  const handleJoinChat = () => {
    const text = replyDraft.trim();
    if (!text) return;
    appendSupportMessage('agent', `[Super Admin] ${text}`);
    setReplyDraft('');
    syncOps();
    onShowToast('Super Admin cavabı istifadəçiyə göndərildi');
  };

  return (
    <div data-testid="superadmin-operators-view" className="space-y-3">
      {/* Create Operator */}
      <div className="relative p-3 pl-5 rounded-2xl wl-cockpit-card border-cyan-500/35 space-y-2">
        <AdminCornerHelp k="super_operators_center" className="top-1.5 left-1.5" />
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-extrabold text-cyan-300 flex items-center gap-1.5">
            <Headphones className="w-4 h-4" />
            Operatorlar və Canlı Müştəri Xidməti İdarəsi ({operators.length})
          </p>
          {onClose && (
            <SectionCloseButton
              testId="superadmin-operators-close-btn"
              variant="dark"
              label="Operatorlar bölməsini bağla"
              onClick={onClose}
            />
          )}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
          <input
            type="text"
            data-testid="operator-name-input"
            value={opName}
            onChange={(e) => setOpName(e.target.value)}
            placeholder="Operator ad soyadı (məs: Leyla Dəstək)"
            className="h-9 px-3 rounded-lg border border-sky-500/25 bg-[#0A1323] text-slate-100 text-xs"
          />
          <input
            type="text"
            data-testid="operator-login-input"
            value={opLogin}
            onChange={(e) => setOpLogin(e.target.value)}
            placeholder="Loqin (məs: *op1*)"
            className="h-9 px-3 rounded-lg border border-sky-500/25 bg-[#0A1323] text-slate-100 text-xs font-mono"
          />
        </div>
        <button
          type="button"
          data-testid="operator-create-btn"
          onClick={handleCreateOp}
          className="min-h-9 px-3 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" /> Operator Əlavə Et
        </button>
      </div>

      {/* SLA / Unanswered Alert */}
      {hasUnanswered && (
        <div
          data-testid="operator-unanswered-alert"
          className="p-2.5 rounded-xl bg-rose-950/60 border border-rose-700 flex flex-wrap items-center justify-between gap-2 text-xs"
        >
          <span className="font-extrabold text-rose-200 flex items-center gap-1.5">
            <Activity className="w-4 h-4 text-rose-400" />
            Cavabsız müraciət gözləyir: “{lastMsg.text}”
          </span>
          {operators.some((o) => o.status === 'online') && (
            <button
              type="button"
              onClick={() => {
                const targetOp = operators.find((o) => o.status === 'online')!;
                syncOps(
                  reassignSupportTicket({
                    operatorId: targetOp.id,
                    ticketId: lastMsg.ticketId || 'WL-LIVE',
                    actorUid: accountUid,
                  })
                );
                onShowToast(`Müraciət ${targetOp.name} operatoruna yönləndirildi`);
              }}
              className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-[10.5px] font-bold cursor-pointer"
            >
              Aktiv Operatora Yönləndir
            </button>
          )}
        </div>
      )}

      {/* Operator Roster */}
      <div className="space-y-2">
        {operators.length === 0 ? (
          <p className="text-xs text-slate-400">Hələ əlavə edilmiş operator yoxdur.</p>
        ) : (
          operators.map((op) => (
            <div
              key={op.id}
              data-testid={`operator-card-${op.login}`}
              className="p-3 rounded-2xl wl-cockpit-card space-y-2 text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-extrabold text-white">
                    {op.name} · <span className="font-mono text-cyan-300">{op.login}</span>
                  </p>
                  <p className="text-[10.5px] text-slate-400">
                    Status:{' '}
                    <span
                      className={
                        op.status === 'online'
                          ? 'text-emerald-400 font-bold'
                          : op.status === 'busy'
                            ? 'text-amber-400 font-bold'
                            : 'text-rose-400 font-bold'
                      }
                    >
                      {op.status === 'online'
                        ? 'Aktiv / İşləyir'
                        : op.status === 'busy'
                          ? 'Məşğul'
                          : op.status === 'suspended'
                            ? 'Bloklanıb'
                            : 'Oflayn'}
                    </span>{' '}
                    · Cavab sayı: <strong>{op.answeredCount}</strong> · Orta cavab: {op.avgResponseSec}s
                  </p>
                </div>
                <div className="flex flex-wrap gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      syncOps(
                        updateSupportOperatorStatus({
                          operatorId: op.id,
                          status: op.status === 'online' ? 'suspended' : 'online',
                          actorUid: accountUid,
                        })
                      )
                    }
                    className={`px-2 py-1 rounded-lg text-[10px] font-bold cursor-pointer ${
                      op.status === 'online'
                        ? 'bg-rose-900 text-rose-100'
                        : 'bg-emerald-700 text-white'
                    }`}
                  >
                    {op.status === 'online' ? 'Dayandır' : 'Aktiv et'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setNoteTargetId(noteTargetId === op.id ? null : op.id)}
                    className="!min-w-0 px-2 py-1 rounded-lg wl-btn-glass-amber text-amber-200 text-[10px] font-bold cursor-pointer"
                  >
                    Təlimat Yaz
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      syncOps(deleteSupportOperator({ operatorId: op.id, actorUid: accountUid }))
                    }
                    className="p-1.5 rounded-lg bg-rose-950 text-rose-300 cursor-pointer"
                    aria-label={`${op.name} sil`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {noteTargetId === op.id && (
                <div className="flex gap-1.5 pt-1">
                  <input
                    type="text"
                    value={noteDraft}
                    onChange={(e) => setNoteDraft(e.target.value)}
                    placeholder="Operatora daxili təlimat qeydi..."
                    className="flex-1 h-8 px-2.5 rounded-lg border border-sky-500/25 bg-[#0A1323] text-slate-100 text-[11px]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      syncOps(
                        addOperatorInternalNote({
                          operatorId: op.id,
                          text: noteDraft,
                          author: 'Super Admin',
                          actorUid: accountUid,
                        })
                      );
                      setNoteDraft('');
                    }}
                    className="px-2.5 py-1 rounded-lg bg-amber-500 text-slate-950 text-[10.5px] font-extrabold cursor-pointer"
                  >
                    Göndər
                  </button>
                </div>
              )}

              {op.internalNotes.length > 0 && (
                <div className="space-y-0.5 pt-1 border-t border-slate-800/80 text-[10px] text-amber-300">
                  {op.internalNotes.slice(0, 3).map((n) => (
                    <p key={n.id}>• [Daxili qeyd] {n.text}</p>
                  ))}
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* Live Incoming Support Messages & Direct Super Admin Join */}
      <div
        data-testid="superadmin-operator-chats"
        className="p-3 rounded-2xl wl-cockpit-card space-y-2"
      >
        <p className="text-xs font-extrabold text-white flex items-center gap-1.5">
          <MessageSquare className="w-4 h-4 text-emerald-400" />
          Operatora Gələn Mesajlar və Danışıqlar ({messages.length})
        </p>

        {messages.length === 0 ? (
          <p className="text-[11px] text-slate-400">Hələ canlı dəstək mesajı yoxdur.</p>
        ) : (
          <div className="space-y-1.5 max-h-52 overflow-y-auto">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`p-2 rounded-xl border text-[11px] ${
                  m.from === 'user'
                    ? 'wl-cockpit-subcard border-sky-500/35 text-slate-100'
                    : 'bg-emerald-950/30 border-emerald-800/60 text-emerald-200'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[9.5px] text-slate-400">
                  <span className="font-extrabold">
                    {m.from === 'user' ? 'İstifadəçi' : 'Operator / İdarə Heyəti'}
                    {m.ticketId ? ` · #${m.ticketId}` : ''}
                  </span>
                  <span className="font-mono">{m.time}</span>
                </div>
                <p className="mt-0.5">{m.text}</p>
              </div>
            ))}
          </div>
        )}

        <div className="flex gap-1.5 pt-1 border-t border-slate-800">
          <input
            type="text"
            data-testid="superadmin-join-chat-input"
            value={replyDraft}
            onChange={(e) => setReplyDraft(e.target.value)}
            placeholder="Super Admin kimi söhbətə qoşul və cavab yaz..."
            className="flex-1 h-9 px-3 rounded-lg border border-sky-500/25 bg-[#0A1323] text-slate-100 text-xs"
          />
          <button
            type="button"
            data-testid="superadmin-join-chat-btn"
            onClick={handleJoinChat}
            className="min-h-9 px-3 rounded-lg bg-emerald-600 text-white text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" /> Cavabla
          </button>
        </div>
      </div>

      {/* Super Admin Badge notice */}
      <div className="p-2 rounded-xl wl-cockpit-subcard border-slate-500/25 text-[10px] text-slate-400 flex items-center gap-1.5">
        <Shield className="w-3.5 h-3.5 text-amber-400 shrink-0" />
        <span>
          Super Admin bütün operator yazışmalarını real vaxtda oxuya, yönləndirə və birbaşa müdaxilə edə bilər.
        </span>
      </div>
      <div className="hidden">
        <CheckCircle2 />
        <ShieldCheck />
      </div>
    </div>
  );
}
