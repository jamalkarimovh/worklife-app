import { useEffect, useState, type ChangeEvent } from 'react';
import {
  ArrowLeftRight,
  CheckCircle2,
  Download,
  Forward,
  Paperclip,
  Search,
  Send,
  XCircle,
} from 'lucide-react';
import {
  createStaffExchangeItem,
  EXCHANGE_KIND_LABELS,
  EXCHANGE_PRIORITY_LABELS,
  EXCHANGE_ROLE_LABELS,
  EXCHANGE_STATUS_LABELS,
  forwardStaffExchangeItem,
  loadStaffExchangeItems,
  replyStaffExchangeItem,
  subscribeWorkLifeState,
  updateStaffExchangeStatus,
  type ExchangeRoleKey,
  type StaffExchangeAttachment,
  type StaffExchangeItem,
  type StaffExchangeKind,
  type StaffExchangePriority,
  type StaffRoleId,
} from '../../services/worklifeStore.ts';
import { AdminCornerHelp } from './adminCornerHelp.tsx';

interface StaffExchangeHubPanelProps {
  currentRole: StaffRoleId | 'admin' | 'super_admin';
  currentActorName: string;
  actorUid: string;
  onShowToast: (msg: string) => void;
}

const ROLE_OPTIONS: ExchangeRoleKey[] = [
  'super_admin',
  'admin',
  'director',
  'operator_dispatch_tech',
  'marketing_analytics',
  'finance_accounting',
  'partner_kyc',
  'hr_manager',
  'moderation_safety',
  'dispute_legal',
  'all_roles',
];

const MAX_ATTACHMENT_BYTES = 400_000;

export function StaffExchangeHubPanel({
  currentRole,
  currentActorName,
  actorUid,
  onShowToast,
}: StaffExchangeHubPanelProps) {
  const [items, setItems] = useState<StaffExchangeItem[]>(() => loadStaffExchangeItems());
  const [filter, setFilter] = useState<'inbox' | 'sent' | 'approval' | 'all'>('all');
  const [query, setQuery] = useState('');

  // Composer state
  const [toRole, setToRole] = useState<ExchangeRoleKey>(
    currentRole === 'director' ? 'finance_accounting' : 'director'
  );
  const [kind, setKind] = useState<StaffExchangeKind>('task_handoff');
  const [priority, setPriority] = useState<StaffExchangePriority>('normal');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [refCode, setRefCode] = useState('');
  const [attachment, setAttachment] = useState<StaffExchangeAttachment | undefined>(undefined);

  // Per-item reply & forward drafts
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [forwardTargets, setForwardTargets] = useState<Record<string, ExchangeRoleKey>>({});

  useEffect(() => {
    return subscribeWorkLifeState(() => {
      setItems(loadStaffExchangeItems());
    });
  }, []);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_ATTACHMENT_BYTES) {
      onShowToast('Fayl həcmi maksimum 400 KB olmalıdır');
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAttachment({
          name: file.name,
          mimeType: file.type || 'application/octet-stream',
          sizeBytes: file.size,
          dataUrl: reader.result,
        });
        onShowToast(`Sənəd əlavə edildi: ${file.name}`);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = () => {
    if (!subject.trim() || !body.trim()) {
      onShowToast('Zəhmət olmasa mövzu və mətni daxil edin');
      return;
    }
    const created = createStaffExchangeItem({
      kind,
      priority,
      fromRole: currentRole,
      fromName: currentActorName,
      toRole,
      subject: subject.trim(),
      body: body.trim(),
      refCode: refCode.trim() || undefined,
      attachment,
      actorUid,
    });
    setItems(loadStaffExchangeItems());
    setSubject('');
    setBody('');
    setRefCode('');
    setAttachment(undefined);
    onShowToast(`Göndərildi (${created.serialCode}) → ${EXCHANGE_ROLE_LABELS[toRole]}`);
  };

  const inboxCount = items.filter(
    (i) => i.toRole === currentRole || i.toRole === 'all_roles'
  ).length;
  const sentCount = items.filter((i) => i.fromRole === currentRole).length;
  const approvalCount = items.filter(
    (i) => i.kind === 'approval' && (i.status === 'open' || i.status === 'in_progress')
  ).length;

  const q = query.trim().toLowerCase();
  const visibleItems = items.filter((item) => {
    if (filter === 'inbox' && !(item.toRole === currentRole || item.toRole === 'all_roles')) {
      return false;
    }
    if (filter === 'sent' && item.fromRole !== currentRole) return false;
    if (filter === 'approval' && item.kind !== 'approval') return false;
    if (!q) return true;
    return (
      item.serialCode.toLowerCase().includes(q) ||
      item.subject.toLowerCase().includes(q) ||
      item.body.toLowerCase().includes(q) ||
      (item.refCode || '').toLowerCase().includes(q) ||
      EXCHANGE_ROLE_LABELS[item.fromRole].toLowerCase().includes(q) ||
      EXCHANGE_ROLE_LABELS[item.toRole].toLowerCase().includes(q)
    );
  });

  const statusBadgeClass = (status: StaffExchangeItem['status']) => {
    if (status === 'approved' || status === 'completed') {
      return 'bg-emerald-950/80 border-emerald-500/60 text-emerald-300';
    }
    if (status === 'rejected') {
      return 'bg-rose-950/80 border-rose-500/60 text-rose-300';
    }
    if (status === 'in_progress') {
      return 'bg-sky-950/80 border-sky-500/60 text-sky-300';
    }
    return 'bg-amber-950/80 border-amber-500/60 text-amber-300';
  };

  const priorityBadgeClass = (p: StaffExchangePriority) => {
    if (p === 'urgent') return 'bg-rose-950 text-rose-300 border-rose-500/50';
    if (p === 'high') return 'bg-amber-950 text-amber-300 border-amber-500/50';
    return 'bg-slate-800 text-slate-300 border-slate-600';
  };

  return (
    <div
      data-testid="staff-exchange-hub"
      className="relative rounded-2xl bg-[#0C1626] border border-[#243B5A] p-3 lg:p-4 pl-5 space-y-3"
    >
      <AdminCornerHelp k="staff_exchange_hub" className="top-1.5 left-1.5" />

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#1A2F49]">
        <div className="flex items-center gap-2 min-w-0">
          <ArrowLeftRight className="w-4 h-4 text-sky-400 shrink-0" />
          <div className="min-w-0">
            <h3 className="font-display text-xs sm:text-sm font-black uppercase tracking-wider text-white truncate">
              Vəzifələrarası Yazışma, Sənəd, Təsdiq &amp; İş Yönləndirmə
            </h3>
            <p className="text-[10px] text-slate-400">
              Cari rol: <strong className="text-amber-300">{EXCHANGE_ROLE_LABELS[currentRole]}</strong> · İstənilən işi digər vəzifəyə 1 kliklə yönləndirin
            </p>
          </div>
        </div>
        <span className="px-2.5 py-0.5 rounded-full bg-emerald-950/70 border border-emerald-500/40 text-emerald-300 text-[9.5px] font-bold shrink-0">
          Canlı Sinxron · {items.length} qeyd
        </span>
      </div>

      {/* Composer */}
      <div
        data-testid="staff-exchange-composer"
        className="relative rounded-xl bg-[#111B2E] border border-[#293A57] p-3 pl-5 space-y-2.5"
      >
        <AdminCornerHelp k="exchange_composer" className="top-1.5 left-1.5" />
        <p className="text-[10.5px] font-black text-sky-300 uppercase tracking-wide">
          Yeni Müraciət / Sənəd / İş Yönləndirmə Göndər
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <label className="space-y-1 text-[10px] text-slate-400 font-bold">
            <span>Qəbul Edən Vəzifə</span>
            <select
              data-testid="staff-exchange-to-role"
              value={toRole}
              onChange={(e) => setToRole(e.target.value as ExchangeRoleKey)}
              className="w-full h-8 px-2 rounded-lg bg-[#08121B] border border-slate-700 text-xs text-white"
            >
              {ROLE_OPTIONS.map((rk) => (
                <option key={rk} value={rk}>
                  {EXCHANGE_ROLE_LABELS[rk]}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1 text-[10px] text-slate-400 font-bold">
            <span>Müraciət Növü</span>
            <select
              data-testid="staff-exchange-kind"
              value={kind}
              onChange={(e) => setKind(e.target.value as StaffExchangeKind)}
              className="w-full h-8 px-2 rounded-lg bg-[#08121B] border border-slate-700 text-xs text-white"
            >
              {(Object.keys(EXCHANGE_KIND_LABELS) as StaffExchangeKind[]).map((k) => (
                <option key={k} value={k}>
                  {EXCHANGE_KIND_LABELS[k]}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1 text-[10px] text-slate-400 font-bold">
            <span>Prioritet</span>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as StaffExchangePriority)}
              className="w-full h-8 px-2 rounded-lg bg-[#08121B] border border-slate-700 text-xs text-white"
            >
              {(Object.keys(EXCHANGE_PRIORITY_LABELS) as StaffExchangePriority[]).map((p) => (
                <option key={p} value={p}>
                  {EXCHANGE_PRIORITY_LABELS[p]}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <input
            type="text"
            data-testid="staff-exchange-subject"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Mövzu (məs., Qaimə #1042 təsdiqi və ya iş yönləndirməsi)..."
            className="sm:col-span-2 h-8 px-2.5 rounded-lg bg-[#08121B] border border-slate-700 text-xs text-white placeholder:text-slate-500"
          />
          <input
            type="text"
            value={refCode}
            onChange={(e) => setRefCode(e.target.value)}
            placeholder="Aidiyyatı kod (istəyə bağlı)..."
            className="h-8 px-2.5 rounded-lg bg-[#08121B] border border-slate-700 text-xs font-mono text-amber-300 placeholder:text-slate-500"
          />
        </div>

        <textarea
          rows={2}
          data-testid="staff-exchange-body"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Ətraflı məlumat, təsdiq tələbi və ya yönləndirmə qeydi..."
          className="w-full p-2.5 rounded-lg bg-[#08121B] border border-slate-700 text-xs text-white placeholder:text-slate-500 resize-none"
        />

        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#08121B] border border-slate-700 text-[10.5px] text-slate-300 font-bold cursor-pointer">
            <Paperclip className="w-3.5 h-3.5 text-amber-300" />
            <span>{attachment ? attachment.name : 'Sənəd əlavə et (maks. 400KB)'}</span>
            <input type="file" onChange={handleFileChange} className="hidden" />
          </label>
          <button
            type="button"
            data-testid="staff-exchange-submit-btn"
            onClick={handleSubmit}
            className="!min-w-0 h-8 px-3.5 rounded-xl bg-emerald-600/35 border border-emerald-400/80 hover:bg-emerald-600/50 text-emerald-100 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            Göndər / Yönləndir
          </button>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'all' as const, label: `Hamısı (${items.length})` },
            { id: 'inbox' as const, label: `Gələnlər (${inboxCount})` },
            { id: 'sent' as const, label: `Göndərdiklərim (${sentCount})` },
            { id: 'approval' as const, label: `Təsdiq Gözləyən (${approvalCount})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`!min-w-0 h-7 px-2.5 rounded-lg border text-[10px] font-bold cursor-pointer ${
                filter === tab.id
                  ? 'bg-sky-600/30 border-sky-400 text-sky-100'
                  : 'bg-[#08121B] border-slate-700 text-slate-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <div className="relative min-w-[200px] flex-1 max-w-xs">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="EX- kod, mövzu və ya vəzifə axtar..."
            className="w-full h-7 pl-8 pr-2.5 rounded-lg bg-[#08121B] border border-slate-700 text-[10.5px] text-white"
          />
        </div>
      </div>

      {/* Items List */}
      <div data-testid="staff-exchange-list" className="space-y-2.5 max-h-[520px] overflow-y-auto wl-desktop-scroll pr-1">
        {visibleItems.length === 0 ? (
          <p className="text-xs text-slate-400 py-4 text-center">
            Bu bölmədə hələ yazışma və ya yönləndirilmiş iş yoxdur.
          </p>
        ) : (
          visibleItems.map((item) => {
            const replyVal = replyDrafts[item.id] ?? '';
            const fwdTarget = forwardTargets[item.id] ?? 'director';
            return (
              <div
                key={item.id}
                data-testid={`staff-exchange-card-${item.serialCode}`}
                className="rounded-xl bg-[#111B2E] border border-[#293A57] p-3 space-y-2 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                    <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 font-mono text-[9.5px] text-amber-300 font-bold">
                      {item.serialCode}
                    </span>
                    <span className="px-1.5 py-0.5 rounded border border-sky-500/40 bg-sky-950/50 text-sky-300 text-[9px] font-bold">
                      {EXCHANGE_KIND_LABELS[item.kind]}
                    </span>
                    <span
                      className={`px-1.5 py-0.5 rounded border text-[9px] font-bold ${priorityBadgeClass(
                        item.priority
                      )}`}
                    >
                      {EXCHANGE_PRIORITY_LABELS[item.priority]}
                    </span>
                    <span
                      className={`px-1.5 py-0.5 rounded border text-[9px] font-black ${statusBadgeClass(
                        item.status
                      )}`}
                    >
                      {EXCHANGE_STATUS_LABELS[item.status]}
                    </span>
                  </div>
                  <span className="text-[9.5px] font-mono text-slate-400">
                    {new Date(item.createdAtIso).toLocaleString('az-AZ')}
                  </span>
                </div>

                <div>
                  <p className="font-extrabold text-white">{item.subject}</p>
                  <p className="text-[10px] text-slate-400">
                    <strong className="text-slate-200">{EXCHANGE_ROLE_LABELS[item.fromRole]}</strong> ({item.fromName}) →{' '}
                    <strong className="text-amber-300">{EXCHANGE_ROLE_LABELS[item.toRole]}</strong>
                    {item.refCode ? ` · Kod: ${item.refCode}` : ''}
                  </p>
                  <p className="text-[11px] text-slate-200 mt-1 whitespace-pre-wrap">{item.body}</p>
                </div>

                {item.attachment && (
                  <a
                    href={item.attachment.dataUrl}
                    download={item.attachment.name}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#08121B] border border-amber-500/40 text-amber-200 text-[10px] font-bold"
                  >
                    <Download className="w-3 h-3" />
                    {item.attachment.name} ({Math.max(1, Math.round(item.attachment.sizeBytes / 1024))} KB)
                  </a>
                )}

                {/* Replies Thread */}
                {item.replies.length > 0 && (
                  <div className="space-y-1 pl-2.5 border-l-2 border-slate-700">
                    {item.replies.map((rep) => (
                      <div
                        key={rep.id}
                        className={`text-[10.5px] px-2 py-1 rounded-lg ${
                          rep.systemNote ? 'bg-[#0D1A2B] text-sky-200 italic' : 'bg-[#08121B] text-slate-200'
                        }`}
                      >
                        <strong className="text-amber-300">{EXCHANGE_ROLE_LABELS[rep.authorRole]}:</strong>{' '}
                        {rep.text}
                      </div>
                    ))}
                  </div>
                )}

                {/* Status Actions + Forward */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-800">
                  <div className="flex flex-wrap gap-1">
                    {item.status === 'open' && (
                      <button
                        type="button"
                        onClick={() => {
                          setItems(
                            updateStaffExchangeStatus({
                              itemId: item.id,
                              status: 'in_progress',
                              actorRole: currentRole,
                              actorName: currentActorName,
                              actorUid,
                            })
                          );
                          onShowToast('İcraya götürüldü');
                        }}
                        className="!min-w-0 h-6 px-2 rounded bg-sky-600/30 border border-sky-400/50 text-sky-200 text-[9.5px] font-bold cursor-pointer"
                      >
                        İcraya Götür
                      </button>
                    )}
                    {(item.kind === 'approval' || item.status !== 'approved') && item.status !== 'completed' && (
                      <button
                        type="button"
                        data-testid={`staff-exchange-approve-${item.serialCode}`}
                        onClick={() => {
                          setItems(
                            updateStaffExchangeStatus({
                              itemId: item.id,
                              status: 'approved',
                              actorRole: currentRole,
                              actorName: currentActorName,
                              actorUid,
                            })
                          );
                          onShowToast(`Təsdiqləndi (${item.serialCode})`);
                        }}
                        className="!min-w-0 h-6 px-2 rounded bg-emerald-600/30 border border-emerald-400/60 text-emerald-200 text-[9.5px] font-black inline-flex items-center gap-1 cursor-pointer"
                      >
                        <CheckCircle2 className="w-2.5 h-2.5" /> Təsdiqlə
                      </button>
                    )}
                    {item.status !== 'rejected' && item.status !== 'completed' && (
                      <button
                        type="button"
                        onClick={() => {
                          setItems(
                            updateStaffExchangeStatus({
                              itemId: item.id,
                              status: 'rejected',
                              actorRole: currentRole,
                              actorName: currentActorName,
                              actorUid,
                            })
                          );
                          onShowToast(`Rədd edildi (${item.serialCode})`);
                        }}
                        className="!min-w-0 h-6 px-2 rounded bg-rose-600/25 border border-rose-400/60 text-rose-200 text-[9.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <XCircle className="w-2.5 h-2.5" /> Rədd Et
                      </button>
                    )}
                    {item.status !== 'completed' && (
                      <button
                        type="button"
                        onClick={() => {
                          setItems(
                            updateStaffExchangeStatus({
                              itemId: item.id,
                              status: 'completed',
                              actorRole: currentRole,
                              actorName: currentActorName,
                              actorUid,
                            })
                          );
                          onShowToast(`Tamamlandı (${item.serialCode})`);
                        }}
                        className="!min-w-0 h-6 px-2 rounded bg-slate-800 border border-emerald-500/40 text-emerald-300 text-[9.5px] font-bold cursor-pointer"
                      >
                        Tamamla
                      </button>
                    )}
                  </div>

                  {/* 1-Click Forward to Any Other Role */}
                  <div className="flex items-center gap-1">
                    <select
                      value={fwdTarget}
                      onChange={(e) =>
                        setForwardTargets((prev) => ({
                          ...prev,
                          [item.id]: e.target.value as ExchangeRoleKey,
                        }))
                      }
                      aria-label="Yönləndiriləcək vəzifə"
                      className="h-6 px-1.5 rounded bg-[#08121B] border border-slate-700 text-[9.5px] text-white"
                    >
                      {ROLE_OPTIONS.map((rk) => (
                        <option key={rk} value={rk}>
                          {EXCHANGE_ROLE_LABELS[rk]}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      data-testid={`staff-exchange-forward-btn-${item.serialCode}`}
                      onClick={() => {
                        setItems(
                          forwardStaffExchangeItem({
                            itemId: item.id,
                            toRole: fwdTarget,
                            actorRole: currentRole,
                            actorName: currentActorName,
                            actorUid,
                          })
                        );
                        onShowToast(`Yönləndirildi → ${EXCHANGE_ROLE_LABELS[fwdTarget]}`);
                      }}
                      className="!min-w-0 h-6 px-2 rounded bg-amber-600/30 border border-amber-400/60 text-amber-200 text-[9.5px] font-black inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Forward className="w-2.5 h-2.5" /> Yönləndir →
                    </button>
                  </div>
                </div>

                {/* Quick Reply */}
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={replyVal}
                    onChange={(e) =>
                      setReplyDrafts((prev) => ({ ...prev, [item.id]: e.target.value }))
                    }
                    placeholder="Cavab və ya qeyd yaz..."
                    className="flex-1 min-w-0 h-7 px-2.5 rounded-lg bg-[#08121B] border border-slate-700 text-[10.5px] text-white"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!replyVal.trim()) return;
                      setItems(
                        replyStaffExchangeItem({
                          itemId: item.id,
                          authorRole: currentRole,
                          authorName: currentActorName,
                          text: replyVal.trim(),
                          actorUid,
                        })
                      );
                      setReplyDrafts((prev) => ({ ...prev, [item.id]: '' }));
                      onShowToast('Cavab əlavə edildi');
                    }}
                    className="!min-w-0 h-7 px-2.5 rounded-lg bg-sky-600/30 border border-sky-400/60 text-sky-100 text-[10px] font-bold cursor-pointer shrink-0"
                  >
                    Cavab Yaz
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
