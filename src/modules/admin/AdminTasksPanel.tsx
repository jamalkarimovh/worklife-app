import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileWarning,
  Plus,
  Search,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { recordAuditEvent } from '../../core/auditLedger.ts';
import { storageGet, storageSet } from '../../core/storage.ts';
import type {
  MissingReceiptDiagnostic,
  SubAdminAccount,
  SystemErrorLogEntry,
} from '../../services/worklifeStore.ts';
import { AdminCornerHelp } from './adminCornerHelp.tsx';

export const ADMIN_TASKS_STORAGE_KEY = 'worklife_admin_tasks_v1';

export type AdminTaskStatus = 'pending' | 'in_progress' | 'done';
export type AdminTaskPriority = 'high' | 'medium' | 'low';
export type AdminTaskCategory = 'yoxlama' | 'qaime' | 'sikayet' | 'sistem' | 'admin';

export interface AdminTaskItem {
  id: string;
  title: string;
  category: AdminTaskCategory;
  priority: AdminTaskPriority;
  status: AdminTaskStatus;
  assigneeId: string;
  assigneeName: string;
  createdByUid: string;
  createdAtIso: string;
  updatedAtIso: string;
}

const CATEGORY_META: Record<AdminTaskCategory, { label: string; border: string; badge: string }> = {
  yoxlama: { label: 'Gözləyən Yoxlama', border: '#38BDF8', badge: 'bg-[#10233D] text-sky-300 border-[#38BDF8]' },
  qaime: { label: 'Qaimə / Çek', border: '#FACC15', badge: 'bg-[#2A220B] text-yellow-300 border-[#FACC15]' },
  sikayet: { label: 'Şikayət', border: '#EF4444', badge: 'bg-[#2A121B] text-rose-300 border-[#EF4444]' },
  sistem: { label: 'Sistem', border: '#A855F7', badge: 'bg-[#24143A] text-purple-300 border-[#A855F7]' },
  admin: { label: 'Admin Tapşırığı', border: '#10B981', badge: 'bg-[#0E2A2F] text-emerald-300 border-[#10B981]' },
};

const PRIORITY_META: Record<AdminTaskPriority, { label: string; badge: string }> = {
  high: { label: 'Yüksək', badge: 'bg-[#2A121B] border-[#EF4444] text-rose-300' },
  medium: { label: 'Orta', badge: 'bg-[#2A220B] border-[#FACC15] text-yellow-300' },
  low: { label: 'Aşağı', badge: 'bg-[#10233D] border-[#38BDF8] text-sky-300' },
};

const STATUS_META: Record<AdminTaskStatus, { label: string; nextLabel: string; border: string; text: string }> = {
  pending: { label: 'Gözləyir', nextLabel: 'İcraya götür →', border: '#FACC15', text: 'text-yellow-300' },
  in_progress: { label: 'İcrada', nextLabel: 'Tamamla ✓', border: '#38BDF8', text: 'text-sky-300' },
  done: { label: 'Tamamlandı', nextLabel: 'Yenidən aç', border: '#10B981', text: 'text-emerald-300' },
};

function nextStatusOf(status: AdminTaskStatus): AdminTaskStatus {
  if (status === 'pending') return 'in_progress';
  if (status === 'in_progress') return 'done';
  return 'pending';
}

export function loadAdminTasks(): AdminTaskItem[] {
  const raw = storageGet<AdminTaskItem[]>(ADMIN_TASKS_STORAGE_KEY, []);
  return Array.isArray(raw) ? raw : [];
}

interface AdminTasksPanelProps {
  accountUid: string;
  actorName: string;
  isSuperAdmin: boolean;
  subAdmins: SubAdminAccount[];
  unresolvedErrors: SystemErrorLogEntry[];
  missingReceipts: MissingReceiptDiagnostic[];
  onOpenSystemErrors: () => void;
  onOpenFinanceReceipts: () => void;
  onShowToast: (msg: string) => void;
}

export function AdminTasksPanel({
  accountUid,
  actorName,
  isSuperAdmin,
  subAdmins,
  unresolvedErrors,
  missingReceipts,
  onOpenSystemErrors,
  onOpenFinanceReceipts,
  onShowToast,
}: AdminTasksPanelProps) {
  const [tasks, setTasks] = useState<AdminTaskItem[]>(() => loadAdminTasks());
  const [titleDraft, setTitleDraft] = useState('');
  const [categoryDraft, setCategoryDraft] = useState<AdminTaskCategory>('yoxlama');
  const [priorityDraft, setPriorityDraft] = useState<AdminTaskPriority>('medium');
  const [assigneeIdDraft, setAssigneeIdDraft] = useState<string>(accountUid);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | AdminTaskStatus>('all');

  const persistTasks = (next: AdminTaskItem[]) => {
    setTasks(next);
    storageSet(ADMIN_TASKS_STORAGE_KEY, next);
  };

  const handleCreateTask = () => {
    const clean = titleDraft.trim();
    if (!clean) {
      onShowToast('Tapşırıq başlığını daxil edin');
      return;
    }
    const targetSub = subAdmins.find((s) => s.id === assigneeIdDraft);
    const resolvedAssigneeId = targetSub
      ? targetSub.id
      : assigneeIdDraft === 'admin_main'
        ? 'admin_main'
        : accountUid;
    const resolvedAssigneeName = targetSub
      ? `${targetSub.displayName} (${targetSub.login})`
      : assigneeIdDraft === 'admin_main'
        ? 'Əsas Admin (*admin*)'
        : actorName;
    const nowIso = new Date().toISOString();
    const created: AdminTaskItem = {
      id: `tsk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      title: clean,
      category: categoryDraft,
      priority: priorityDraft,
      status: 'pending',
      assigneeId: resolvedAssigneeId,
      assigneeName: resolvedAssigneeName,
      createdByUid: accountUid,
      createdAtIso: nowIso,
      updatedAtIso: nowIso,
    };
    const next = [created, ...tasks];
    persistTasks(next);
    recordAuditEvent({
      action: 'ADMIN_ACTION',
      actorUid: accountUid,
      targetId: created.id,
      summary: `Yeni admin tapşırığı yaradıldı: ${created.title} -> ${created.assigneeName}`,
    });
    setTitleDraft('');
    onShowToast('Tapşırıq yaradıldı');
  };

  const handleAdvanceStatus = (task: AdminTaskItem) => {
    const nextStatus = nextStatusOf(task.status);
    const next = tasks.map((t) =>
      t.id === task.id ? { ...t, status: nextStatus, updatedAtIso: new Date().toISOString() } : t
    );
    persistTasks(next);
    recordAuditEvent({
      action: 'ADMIN_ACTION',
      actorUid: accountUid,
      targetId: task.id,
      summary: `Tapşırıq statusu dəyişdirildi: ${task.title} (${STATUS_META[nextStatus].label})`,
    });
    onShowToast(`Status yeniləndi: ${STATUS_META[nextStatus].label}`);
  };

  const handleDeleteTask = (task: AdminTaskItem) => {
    const next = tasks.filter((t) => t.id !== task.id);
    persistTasks(next);
    recordAuditEvent({
      action: 'ADMIN_ACTION',
      actorUid: accountUid,
      targetId: task.id,
      summary: `Tapşırıq silindi: ${task.title}`,
    });
    onShowToast('Tapşırıq silindi');
  };

  const pendingCount = tasks.filter((t) => t.status === 'pending').length;
  const inProgressCount = tasks.filter((t) => t.status === 'in_progress').length;
  const doneCount = tasks.filter((t) => t.status === 'done').length;
  const completionPct = tasks.length > 0 ? Math.round((doneCount / tasks.length) * 100) : 100;

  const q = searchQuery.trim().toLowerCase();
  const visibleTasks = tasks.filter((t) => {
    if (statusFilter !== 'all' && t.status !== statusFilter) return false;
    if (!q) return true;
    return (
      t.title.toLowerCase().includes(q) ||
      t.assigneeName.toLowerCase().includes(q) ||
      CATEGORY_META[t.category].label.toLowerCase().includes(q)
    );
  });

  return (
    <div data-testid="admin-tasks-panel" className="space-y-2.5">
      {/* 4 Colorful Matte KPI Counters + Completion Progress */}
      <div className="relative rounded-2xl bg-[#111B2E] border-2 border-[#38BDF8] p-2.5 pl-5 space-y-2">
        <AdminCornerHelp k="tasks_header" className="top-1.5 left-1.5" />
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <ClipboardList className="w-4 h-4 text-sky-400 shrink-0" />
            <p className="text-xs font-black text-white truncate">
              Əməliyyat Tapşırıqları &amp; İcra Nəzarəti
            </p>
          </div>
          <span className="px-2 py-0.5 rounded-full bg-[#0E2A2F] border border-[#10B981] text-emerald-300 text-[9px] font-mono font-black shrink-0">
            İcra: {completionPct}%
          </span>
        </div>

        <div className="grid grid-cols-4 gap-1.5 text-center">
          <div className="rounded-xl bg-[#0E1729] border border-[#38BDF8] p-1.5">
            <p className="font-mono text-xs font-black text-white">{tasks.length}</p>
            <p className="text-[8.5px] text-sky-300 font-bold">Cəmi</p>
          </div>
          <div className="rounded-xl bg-[#0E1729] border border-[#FACC15] p-1.5">
            <p className="font-mono text-xs font-black text-yellow-300">{pendingCount}</p>
            <p className="text-[8.5px] text-yellow-200 font-bold">Gözləyir</p>
          </div>
          <div className="rounded-xl bg-[#0E1729] border border-[#A855F7] p-1.5">
            <p className="font-mono text-xs font-black text-purple-300">{inProgressCount}</p>
            <p className="text-[8.5px] text-purple-200 font-bold">İcrada</p>
          </div>
          <div className="rounded-xl bg-[#0E1729] border border-[#10B981] p-1.5">
            <p className="font-mono text-xs font-black text-emerald-300">{doneCount}</p>
            <p className="text-[8.5px] text-emerald-200 font-bold">Bitib</p>
          </div>
        </div>

        <div className="h-2 rounded-full bg-[#0A111F] border border-[#293A57] overflow-hidden">
          <div
            className="h-full bg-[#10B981] transition-all"
            style={{ width: `${completionPct}%` }}
          />
        </div>
      </div>

      {/* Live Queue Shortcuts from Real Telemetry */}
      {(unresolvedErrors.length > 0 || missingReceipts.length > 0) && (
        <div className="rounded-2xl bg-[#111B2E] border-2 border-[#EF4444] p-2.5 space-y-1.5">
          <p className="text-[10px] font-black text-rose-300 uppercase tracking-wide">
            Təcili Sistem Növbəsi
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            {unresolvedErrors.length > 0 && (
              <button
                type="button"
                onClick={onOpenSystemErrors}
                className="!min-w-0 p-2 rounded-xl bg-[#2A121B] border border-[#EF4444] text-left flex items-center justify-between gap-2 cursor-pointer"
              >
                <span className="text-[10px] font-bold text-rose-100 inline-flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                  Aktiv Sistem Xətaları ({unresolvedErrors.length})
                </span>
                <span className="text-[9.5px] font-extrabold text-rose-300 shrink-0">Bax →</span>
              </button>
            )}
            {missingReceipts.length > 0 && (
              <button
                type="button"
                onClick={onOpenFinanceReceipts}
                className="!min-w-0 p-2 rounded-xl bg-[#2A220B] border border-[#FACC15] text-left flex items-center justify-between gap-2 cursor-pointer"
              >
                <span className="text-[10px] font-bold text-yellow-100 inline-flex items-center gap-1.5">
                  <FileWarning className="w-3.5 h-3.5 text-yellow-400 shrink-0" />
                  Problemli Qaimələr ({missingReceipts.length})
                </span>
                <span className="text-[9.5px] font-extrabold text-yellow-300 shrink-0">Bax →</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Create New Task Card */}
      <div className="relative rounded-2xl bg-[#111B2E] border-2 border-[#10B981] p-2.5 pl-5 space-y-2">
        <AdminCornerHelp k="tasks_create_form" className="top-1.5 left-1.5" />
        <p className="text-xs font-black text-emerald-300 flex items-center gap-1.5">
          <Plus className="w-3.5 h-3.5" /> Yeni Tapşırıq Yarat
        </p>
        <input
          type="text"
          data-testid="admin-task-title-input"
          value={titleDraft}
          onChange={(e) => setTitleDraft(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleCreateTask()}
          placeholder="Məs: Bakı üzrə 2 problemli qaiməni yoxla və bərpa et"
          className="w-full h-9 px-3 rounded-lg border border-[#334155] bg-[#0A1323] text-slate-100 text-xs"
        />
        <div className={`grid gap-1.5 ${isSuperAdmin ? 'grid-cols-3' : 'grid-cols-2'}`}>
          <select
            value={categoryDraft}
            onChange={(e) => setCategoryDraft(e.target.value as AdminTaskCategory)}
            className="h-8 px-2 rounded-lg border border-[#334155] bg-[#0A1323] text-slate-100 text-[10.5px]"
          >
            {Object.entries(CATEGORY_META).map(([k, m]) => (
              <option key={k} value={k}>
                {m.label}
              </option>
            ))}
          </select>
          <select
            value={priorityDraft}
            onChange={(e) => setPriorityDraft(e.target.value as AdminTaskPriority)}
            className="h-8 px-2 rounded-lg border border-[#334155] bg-[#0A1323] text-slate-100 text-[10.5px]"
          >
            <option value="high">Prioritet: Yüksək</option>
            <option value="medium">Prioritet: Orta</option>
            <option value="low">Prioritet: Aşağı</option>
          </select>
          {isSuperAdmin && (
            <select
              data-testid="admin-task-assignee-select"
              value={assigneeIdDraft}
              onChange={(e) => setAssigneeIdDraft(e.target.value)}
              className="h-8 px-2 rounded-lg border border-[#FACC15] bg-[#0A1323] text-slate-100 text-[10.5px]"
            >
              <option value={accountUid}>Məsul: {actorName}</option>
              <option value="admin_main">Əsas Admin (*admin*)</option>
              {subAdmins.map((sa) => (
                <option key={sa.id} value={sa.id}>
                  {sa.displayName} ({sa.login})
                </option>
              ))}
            </select>
          )}
        </div>
        <button
          type="button"
          data-testid="admin-task-create-btn"
          onClick={handleCreateTask}
          className="w-full min-h-9 px-3 rounded-xl bg-[#0E2A2F] border border-[#10B981] text-emerald-200 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" /> Tapşırığı Əlavə Et
        </button>
      </div>

      {/* Super Admin SubAdmin Progress Summary */}
      {isSuperAdmin && subAdmins.length > 0 && tasks.length > 0 && (
        <div className="relative rounded-2xl bg-[#111B2E] border-2 border-[#FACC15] p-2.5 pl-5 space-y-1.5">
          <AdminCornerHelp k="tasks_list" className="top-1.5 left-1.5" />
          <p className="text-[10px] font-black text-yellow-300 uppercase tracking-wide flex items-center gap-1.5">
            <UserCheck className="w-3.5 h-3.5" /> Adminlər Üzrə Tapşırıq İcrası
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            {subAdmins.map((sa) => {
              const assigned = tasks.filter((t) => t.assigneeId === sa.id);
              const done = assigned.filter((t) => t.status === 'done').length;
              const pct = assigned.length > 0 ? Math.round((done / assigned.length) * 100) : 0;
              return (
                <div
                  key={sa.id}
                  className="p-2 rounded-xl bg-[#0E1729] border border-[#334155] flex items-center justify-between gap-2 text-[10.5px]"
                >
                  <span className="font-bold text-slate-100 truncate">
                    {sa.displayName} ({sa.login})
                  </span>
                  <span className="font-mono font-black text-yellow-300 shrink-0">
                    {done}/{assigned.length} ({pct}%)
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Search & Status Filters + Task List */}
      <div className="rounded-2xl bg-[#111B2E] border-2 border-[#A855F7] p-2.5 space-y-2">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            data-testid="admin-tasks-search-input"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tapşırıq, məsul şəxs və ya kateqoriya axtar..."
            className="w-full h-8 pl-8 pr-2.5 rounded-lg border border-[#334155] bg-[#0A1323] text-slate-100 text-xs"
          />
        </div>

        <div className="flex flex-wrap gap-1">
          {(
            [
              { id: 'all', label: `Hamısı (${tasks.length})`, border: '#38BDF8' },
              { id: 'pending', label: `Gözləyir (${pendingCount})`, border: '#FACC15' },
              { id: 'in_progress', label: `İcrada (${inProgressCount})`, border: '#A855F7' },
              { id: 'done', label: `Tamamlandı (${doneCount})`, border: '#10B981' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setStatusFilter(f.id)}
              className="!min-w-0 !min-h-7 px-2 py-1 rounded-lg text-[10px] font-bold border cursor-pointer"
              style={{
                backgroundColor: statusFilter === f.id ? '#162033' : '#0E1729',
                borderColor: statusFilter === f.id ? f.border : '#334155',
                color: statusFilter === f.id ? '#F8FAFC' : '#94A3B8',
              }}
            >
              {f.label}
            </button>
          ))}
        </div>

        {visibleTasks.length === 0 ? (
          <p className="text-[11px] text-slate-400 p-2 rounded-lg bg-[#0E1729] border border-[#334155]">
            Göstəriləcək tapşırıq yoxdur. Yuxarıdan yeni tapşırıq yarada bilərsiniz.
          </p>
        ) : (
          <div className="space-y-1.5">
            {visibleTasks.map((t) => {
              const cat = CATEGORY_META[t.category];
              const prio = PRIORITY_META[t.priority];
              const st = STATUS_META[t.status];
              return (
                <div
                  key={t.id}
                  data-testid={`admin-task-card-${t.id}`}
                  className="p-2.5 rounded-xl bg-[#0E1729] border-2 space-y-1.5"
                  style={{ borderColor: st.border }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-white break-words">{t.title}</p>
                      <p className="text-[10px] text-slate-400">
                        Məsul: <strong className="text-slate-200">{t.assigneeName}</strong> ·{' '}
                        {new Date(t.createdAtIso).toLocaleString()}
                      </p>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full border text-[9px] font-extrabold shrink-0 ${st.text}`}
                      style={{ backgroundColor: '#162033', borderColor: st.border }}
                    >
                      {st.label}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1">
                    <div className="flex flex-wrap items-center gap-1">
                      <span className={`px-1.5 py-0.5 rounded border text-[9px] font-bold ${cat.badge}`}>
                        {cat.label}
                      </span>
                      <span className={`px-1.5 py-0.5 rounded border text-[9px] font-bold ${prio.badge}`}>
                        {prio.label}
                      </span>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        data-testid={`admin-task-status-${t.id}`}
                        onClick={() => handleAdvanceStatus(t)}
                        className="!min-w-0 !min-h-7 px-2 py-1 rounded-lg bg-[#162033] border border-[#38BDF8] text-sky-200 text-[10px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
                      >
                        {t.status === 'done' ? (
                          <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                        ) : (
                          <Clock className="w-3 h-3 text-yellow-400" />
                        )}
                        <span>{st.nextLabel}</span>
                      </button>
                      <button
                        type="button"
                        data-testid={`admin-task-delete-${t.id}`}
                        onClick={() => handleDeleteTask(t)}
                        className="!min-w-0 !min-h-7 p-1.5 rounded-lg bg-[#2A121B] border border-[#EF4444] text-rose-300 cursor-pointer"
                        aria-label="Tapşırığı sil"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
