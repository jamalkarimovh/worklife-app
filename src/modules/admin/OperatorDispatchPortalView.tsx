import { useEffect, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  Award,
  Bell,
  Bold,
  CheckCircle2,
  Clock,
  Disc,
  GitFork,
  History,
  Home,
  Italic,
  LogOut,
  MapPin,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  Paperclip,
  Plus,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Sliders,
  Ticket,
  Trash2,
  TrendingUp,
  Truck,
  User,
  UserPlus,
  Users,
  Wrench,
} from 'lucide-react';
import { readAuditEvents } from '../../core/security.ts';
import { triggerManualCloudRefresh } from '../../services/cloudSync.ts';
import { getLiveTelemetrySnapshot } from '../../services/liveTelemetry.ts';
import {
  acceptOperatorTicket,
  adminUpdateCourierCalloutStatus,
  adminUpdateMaterialOrderStatus,
  approveWorkerForJob,
  clearResolvedSystemErrors,
  createOperatorTicket,
  formatOperatorTicketRoleAz,
  formatOperatorTicketStatusAz,
  incrementStaffHandledCount,
  loadAdminConfig,
  loadAllMarketStores,
  loadCourierCallouts,
  loadJobs,
  loadMarketOrders,
  loadOperatorTickets,
  loadStaffAccounts,
  loadSupportOperators,
  loadSystemErrors,
  loadUserSuggestions,
  reopenOperatorTicket,
  replyToOperatorTicket,
  reserveJobByWorker,
  resolveOperatorTicket,
  resolveSystemError,
  STAFF_PERMISSION_META,
  STAFF_ROLE_TEMPLATES,
  subscribeWorkLifeState,
  toggleMaintenanceBanner,
  type MaterialOrder,
  type OperatorSupportTicket,
  type OperatorTicketCategory,
  type OperatorTicketRole,
  type OperatorTicketStatus,
  type StaffMemberAccount,
} from '../../services/worklifeStore.ts';
import { SectionCloseButton } from '../../shared/components/SectionCloseButton.tsx';
import { loadOnlinePresenceMap, loadRegisteredUserDirectory } from '../auth/AuthContext.tsx';
import {
  formatCalloutStatusAz,
  formatJobStatusAz,
  formatOrderStatusAz,
  formatPortalLabelAz,
} from './adminLabels.ts';
import { AdminInfoHelpButton } from './AdminInfoHelpButton.tsx';
import {
  STAFF_MODULE_HELP_META,
  STAFF_PERMISSION_HELP_META,
  STAFF_ROLE_HELP_META,
} from './staffHelpCatalog.ts';
import { StaffPermissionIcon } from './StaffRoleIcons.tsx';

interface OperatorDispatchPortalViewProps {
  staffAccount: StaffMemberAccount;
  isPreviewMode?: boolean;
  onExitPreview?: () => void;
  onClose?: () => void;
  onSignOut?: () => void;
  onShowToast: (msg: string) => void;
}

type OperatorNavId =
  | 'panel'
  | 'support_chats'
  | 'dispatch'
  | 'tickets'
  | 'workers'
  | 'notifications'
  | 'telemetry'
  | 'profile';

type OperatorModalId = null | 'new_ticket' | 'dispatch_modal' | 'assign_worker' | 'dispatchers_list';

const CANNED_REPLIES = [
  'Salam, dərhal dispetçerlə əlaqə saxlayıb usta ilə dəqiqləşdirirəm. Zəhmət olmasa gözləyin.',
  'Müraciətiniz qəbul edildi, sifariş statusu nəzarət altındadır.',
  'Kuryer marşrutu təsdiqləndi, xəritədən canlı izləyə bilərsiniz.',
  'Təşəkkür edirik! Başqa kömək lazım olarsa bizə yaza bilərsiniz.',
];

function ticketStatusClass(status: OperatorTicketStatus): string {
  switch (status) {
    case 'open':
      return 'bg-[#10B981] text-slate-950';
    case 'pending':
      return 'bg-[#F59E0B] text-slate-950';
    case 'accepted':
      return 'bg-[#0EA5E9] text-slate-950';
    case 'resolved':
      return 'bg-slate-700 text-slate-200';
  }
}

export function OperatorDispatchPortalView({
  staffAccount,
  isPreviewMode = false,
  onExitPreview,
  onClose,
  onSignOut,
  onShowToast,
}: OperatorDispatchPortalViewProps) {
  const [activeNav, setActiveNav] = useState<OperatorNavId>('panel');
  const [railCollapsed, setRailCollapsed] = useState(false);
  const [refreshTick, setRefreshTick] = useState(0);
  const [selectedTicketId, setSelectedTicketId] = useState<string>('tkt_live_support');
  const [chatDraft, setChatDraft] = useState('');
  const [showTemplates, setShowTemplates] = useState(false);
  const [ticketFilter, setTicketFilter] = useState<'all' | OperatorTicketStatus>('all');
  const [ticketQuery, setTicketQuery] = useState('');
  const [dispatchQuery, setDispatchQuery] = useState('');
  const [onlyUrgentDispatch, setOnlyUrgentDispatch] = useState(false);
  const [workerQuery, setWorkerQuery] = useState('');
  const [showWorkersMap, setShowWorkersMap] = useState(false);
  const [selectedMapPinId, setSelectedMapPinId] = useState<string | null>(null);
  const [activeModal, setActiveModal] = useState<OperatorModalId>(null);
  const [maintDraft, setMaintDraft] = useState(
    () => loadAdminConfig().systemSettings.maintenanceBanner || 'Sistemdə texniki yoxlama aparılır.'
  );

  // New Ticket Modal state
  const [newTicketName, setNewTicketName] = useState('');
  const [newTicketRole, setNewTicketRole] = useState<OperatorTicketRole>('employer');
  const [newTicketCategory, setNewTicketCategory] = useState<OperatorTicketCategory>('repair');
  const [newTicketSubject, setNewTicketSubject] = useState('');
  const [newTicketMessage, setNewTicketMessage] = useState('');

  // Assign Worker Modal state
  const [assignJobId, setAssignJobId] = useState('');
  const [assignWorkerUid, setAssignWorkerUid] = useState('');

  // Dispatch Modal state
  const [dispatchOrderId, setDispatchOrderId] = useState('');
  const [dispatchNextStatus, setDispatchNextStatus] = useState<MaterialOrder['status']>('dispatched');

  const chatInputRef = useRef<HTMLInputElement | null>(null);
  const bump = () => setRefreshTick((v) => v + 1);

  useEffect(() => {
    return subscribeWorkLifeState(() => setRefreshTick((v) => v + 1));
  }, []);

  void refreshTick;

  const tpl = STAFF_ROLE_TEMPLATES[staffAccount.roleId];
  const perms = staffAccount.permissions;
  const actorUid = `staff_${staffAccount.id}`;

  const users = loadRegisteredUserDirectory();
  const presenceMap = loadOnlinePresenceMap();
  const onlineUsersCount = users.filter((u) => presenceMap[u.uid]?.online).length;
  const jobs = loadJobs();
  const orders = loadMarketOrders();
  const callouts = loadCourierCallouts();
  const stores = loadAllMarketStores();
  const tickets = loadOperatorTickets();
  const suggestions = loadUserSuggestions();
  const systemErrors = loadSystemErrors();
  const unresolvedErrors = systemErrors.filter((e) => !e.resolved);
  const supportOperators = loadSupportOperators();
  const operatorStaffAccounts = loadStaffAccounts().filter(
    (s) => s.roleId === 'operator_dispatch_tech'
  );
  const adminCfg = loadAdminConfig();
  const isMaintOn = Boolean(adminCfg.systemSettings.maintenanceBanner?.trim());
  const audits = readAuditEvents().slice(0, 20);

  const openJobs = jobs.filter((j) => j.status === 'open');
  const assignedJobs = jobs.filter((j) => j.status === 'assigned');
  const urgentOpenJobs = openJobs.filter((j) => j.urgent);
  const activeOrders = orders.filter((o) => o.status !== 'delivered' && o.status !== 'rejected');
  const activeOrdersAndJobsCount = openJobs.length + assignedJobs.length + activeOrders.length;
  const completedCount =
    jobs.filter((j) => j.status === 'completed').length +
    orders.filter((o) => o.status === 'delivered').length +
    tickets.filter((t) => t.status === 'resolved').length;
  const pendingTickets = tickets.filter((t) => t.status === 'open' || t.status === 'pending');
  const urgentCalloutCount = urgentOpenJobs.length + callouts.length;

  const telemetry = getLiveTelemetrySnapshot({
    onlineUsersCount,
    registeredUsersCount: users.length,
    activeOpsCount: activeOrdersAndJobsCount + callouts.length,
    unresolvedErrorsCount: unresolvedErrors.length,
    missingReceiptsCount: 0,
  });

  const registeredWorkers = users.filter((u) =>
    (u.ownedPortals ?? [u.activePortal]).includes('worker')
  );
  const filteredWorkers = registeredWorkers.filter((w) => {
    const q = workerQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      w.displayName.toLowerCase().includes(q) ||
      (w.cityAddress || '').toLowerCase().includes(q) ||
      (w.userIdCode || '').includes(q)
    );
  });

  const activeTicket: OperatorSupportTicket | undefined =
    tickets.find((t) => t.id === selectedTicketId) ?? tickets[0];

  const filteredTickets = tickets.filter((t) => {
    if (ticketFilter !== 'all' && t.status !== ticketFilter) return false;
    const q = ticketQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      t.requesterName.toLowerCase().includes(q) ||
      t.subject.toLowerCase().includes(q) ||
      t.ticketNumber.toLowerCase().includes(q)
    );
  });

  const filteredCallouts = callouts.filter((c) => {
    const q = dispatchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      c.courierName.toLowerCase().includes(q) ||
      c.courierPlate.toLowerCase().includes(q) ||
      c.storeName.toLowerCase().includes(q)
    );
  });

  const filteredDispatchJobs = (onlyUrgentDispatch ? urgentOpenJobs : [...openJobs, ...assignedJobs]).filter(
    (j) => {
      const q = dispatchQuery.trim().toLowerCase();
      if (!q) return true;
      return (
        j.title.toLowerCase().includes(q) ||
        j.employerName.toLowerCase().includes(q) ||
        String(j.jobNumber).includes(q)
      );
    }
  );

  const countEnabledPerms = STAFF_PERMISSION_META.filter((p) => perms[p.key]).length;
  const totalNotifications = pendingTickets.length + urgentCalloutCount + unresolvedErrors.length;

  // Map Radar normalized pins (Azerbaijan / Baku bounding projection)
  const mapPins: Array<{
    id: string;
    kind: 'job' | 'store' | 'callout';
    label: string;
    sub: string;
    lat: number;
    lng: number;
    color: string;
  }> = [];
  for (const j of openJobs.slice(0, 12)) {
    mapPins.push({
      id: `job_${j.id}`,
      kind: 'job',
      label: `#${j.jobNumber} · ${j.title}`,
      sub: `${j.employerName} · ${j.urgent ? 'Təcili' : 'Açıq'}`,
      lat: j.exactCoords.lat,
      lng: j.exactCoords.lng,
      color: j.urgent ? '#EF4444' : '#F59E0B',
    });
  }
  for (const c of callouts.slice(0, 10)) {
    mapPins.push({
      id: `cal_${c.id}`,
      kind: 'callout',
      label: `Kuryer: ${c.courierName}`,
      sub: `${c.courierPlate} · ${formatCalloutStatusAz(c.status)}`,
      lat: c.courierCoords.lat,
      lng: c.courierCoords.lng,
      color: '#06B6D4',
    });
  }
  for (const s of stores.slice(0, 8)) {
    mapPins.push({
      id: `str_${s.id}`,
      kind: 'store',
      label: s.name,
      sub: s.address,
      lat: s.coords.lat,
      lng: s.coords.lng,
      color: '#10B981',
    });
  }

  const mapBounds = (() => {
    if (mapPins.length === 0) {
      return { minLat: 40.32, maxLat: 40.48, minLng: 49.76, maxLng: 50.0 };
    }
    const lats = mapPins.map((p) => p.lat);
    const lngs = mapPins.map((p) => p.lng);
    const padLat = Math.max(0.02, (Math.max(...lats) - Math.min(...lats)) * 0.18);
    const padLng = Math.max(0.03, (Math.max(...lngs) - Math.min(...lngs)) * 0.18);
    return {
      minLat: Math.min(...lats) - padLat,
      maxLat: Math.max(...lats) + padLat,
      minLng: Math.min(...lngs) - padLng,
      maxLng: Math.max(...lngs) + padLng,
    };
  })();

  const handleClosePortal = () => {
    if (isPreviewMode && onExitPreview) {
      onExitPreview();
      return;
    }
    if (onClose) {
      onClose();
      return;
    }
    if (onSignOut) {
      onSignOut();
    }
  };

  const handleRefreshAll = () => {
    bump();
    void triggerManualCloudRefresh();
    onShowToast('Operator paneli və canlı əməliyyatlar sinxronlaşdırıldı');
  };

  const handleSendChat = () => {
    if (!activeTicket || !chatDraft.trim()) return;
    replyToOperatorTicket({
      ticketId: activeTicket.id,
      text: chatDraft.trim(),
      operatorId: staffAccount.id,
      operatorName: staffAccount.fullName,
      actorUid,
    });
    setChatDraft('');
    setShowTemplates(false);
    bump();
    onShowToast('Mesaj göndərildi və sinxronlaşdırıldı');
  };

  const handleFormatWrap = (token: '**' | '*') => {
    setChatDraft((prev) => {
      const trimmed = prev.trim();
      return trimmed ? `${token}${trimmed}${token}` : `${token}mətn${token}`;
    });
    chatInputRef.current?.focus();
  };

  const handleAcceptTicket = (ticket: OperatorSupportTicket) => {
    acceptOperatorTicket({
      ticketId: ticket.id,
      operatorId: staffAccount.id,
      operatorName: staffAccount.fullName,
      actorUid,
    });
    setSelectedTicketId(ticket.id);
    bump();
    onShowToast(`${ticket.ticketNumber} müraciəti qəbul edildi`);
  };

  const handleFocusReply = (ticket: OperatorSupportTicket) => {
    setSelectedTicketId(ticket.id);
    setTimeout(() => chatInputRef.current?.focus(), 20);
  };

  const handleCreateTicket = () => {
    const created = createOperatorTicket({
      requesterName: newTicketName,
      requesterRole: newTicketRole,
      category: newTicketCategory,
      subject: newTicketSubject,
      initialMessage: newTicketMessage || newTicketSubject,
      actorUid,
    });
    if (!created) {
      onShowToast('Ad və müraciət mövzusunu daxil edin');
      return;
    }
    setSelectedTicketId(created.id);
    setNewTicketName('');
    setNewTicketSubject('');
    setNewTicketMessage('');
    setActiveModal(null);
    bump();
    onShowToast(`${created.ticketNumber} müraciəti yaradıldı`);
  };

  const handleAssignWorker = () => {
    const targetJobId = assignJobId || openJobs[0]?.id;
    const targetWorker = registeredWorkers.find((w) => w.uid === assignWorkerUid) ?? registeredWorkers[0];
    if (!targetJobId || !targetWorker) {
      onShowToast('Açıq elan və qeydiyyatlı usta seçin');
      return;
    }
    const targetJob = jobs.find((j) => j.id === targetJobId);
    if (!targetJob) return;

    reserveJobByWorker(targetJobId, {
      workerId: targetWorker.uid,
      workerName: targetWorker.displayName,
      avatarUrl: targetWorker.avatarUrl,
      professionId: targetJob.professionId,
      rating: 4.8,
      completedJobs: 0,
      verified: true,
      etaMinutes: 20,
      maskedProxy: targetWorker.phone || '+994 XX XXX XX XX',
      workerIdCode: targetWorker.userIdCode,
    });
    approveWorkerForJob(targetJobId, targetWorker.uid, targetJob.employerId);
    incrementStaffHandledCount(staffAccount.id);
    setActiveModal(null);
    bump();
    onShowToast(`${targetWorker.displayName} → #${targetJob.jobNumber} elanına təyin edildi`);
  };

  const handleDispatchOrder = () => {
    const targetId = dispatchOrderId || orders[0]?.id;
    if (!targetId) {
      onShowToast('Yönləndiriləcək market sifarişi yoxdur');
      return;
    }
    adminUpdateMaterialOrderStatus({
      orderId: targetId,
      status: dispatchNextStatus,
      actorUid,
    });
    incrementStaffHandledCount(staffAccount.id);
    setActiveModal(null);
    bump();
    onShowToast(`Sifariş statusu yeniləndi: ${formatOrderStatusAz(dispatchNextStatus)}`);
  };

  const navItems: Array<{
    id: OperatorNavId;
    label: string;
    icon: typeof Home;
    testId: string;
    visible: boolean;
    badge?: number;
  }> = [
    { id: 'panel', label: 'Panel', icon: Home, testId: 'operator-nav-panel', visible: true },
    {
      id: 'support_chats',
      label: 'Canlı Çatlar',
      icon: MessageSquare,
      testId: 'staff-tab-support_chats',
      visible: perms.viewLiveSupportChats,
      badge: pendingTickets.length || undefined,
    },
    {
      id: 'dispatch',
      label: 'Sifarişlər & Dispetçer',
      icon: GitFork,
      testId: 'staff-tab-dispatch',
      visible: perms.dispatchCouriersWorkers,
      badge: urgentCalloutCount || undefined,
    },
    {
      id: 'tickets',
      label: 'Müraciətlər',
      icon: Ticket,
      testId: 'operator-nav-tickets',
      visible: true,
    },
    {
      id: 'workers',
      label: 'Ustalar',
      icon: Wrench,
      testId: 'operator-nav-workers',
      visible: perms.viewUsersDirectory || perms.dispatchCouriersWorkers,
    },
    {
      id: 'notifications',
      label: 'Bildirişlər',
      icon: Bell,
      testId: 'operator-nav-notifications',
      visible: true,
      badge: totalNotifications || undefined,
    },
    {
      id: 'profile',
      label: 'Profil',
      icon: User,
      testId: 'staff-tab-profile',
      visible: true,
    },
  ];

  const renderTicketQueueCard = (ticket: OperatorSupportTicket) => {
    const isSelected = activeTicket?.id === ticket.id;
    return (
      <div
        key={ticket.id}
        data-testid={`operator-ticket-card-${ticket.id}`}
        onClick={() => setSelectedTicketId(ticket.id)}
        className={`rounded-xl border p-3 transition-colors cursor-pointer space-y-2 ${
          isSelected
            ? 'bg-[#142238] border-[#10B981]/80'
            : 'bg-[#0F192B] border-[#1E2E47] hover:border-[#334E73]'
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-extrabold text-white truncate">
              {ticket.requesterName}{' '}
              <span className="text-slate-300 font-semibold">
                ({formatOperatorTicketRoleAz(ticket.requesterRole)})
              </span>
            </p>
            <p className="text-[11px] text-slate-400 truncate mt-0.5">
              {ticket.subject} · <span className="font-mono text-slate-300">{ticket.ticketNumber}</span>
            </p>
          </div>
          <span
            className={`px-2 py-0.5 rounded-full text-[9.5px] font-black shrink-0 ${ticketStatusClass(
              ticket.status
            )}`}
          >
            {formatOperatorTicketStatusAz(ticket.status)}
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
          <span className="text-[10px] text-slate-500 font-mono">
            {ticket.assignedOperatorName
              ? `Məsul: ${ticket.assignedOperatorName}`
              : `${ticket.messages.length} mesaj`}
          </span>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              data-testid={`operator-ticket-reply-btn-${ticket.id}`}
              onClick={(e) => {
                e.stopPropagation();
                handleFocusReply(ticket);
              }}
              className="!min-w-0 !min-h-7 px-2.5 py-1 rounded-lg bg-[#1A263A] hover:bg-[#24344D] border border-slate-600/70 text-slate-100 text-[10.5px] font-bold cursor-pointer"
            >
              Cavab Yaz
            </button>
            {ticket.status !== 'resolved' && (
              <button
                type="button"
                data-testid={`operator-ticket-accept-btn-${ticket.id}`}
                onClick={(e) => {
                  e.stopPropagation();
                  handleAcceptTicket(ticket);
                }}
                className="!min-w-0 !min-h-7 px-2.5 py-1 rounded-lg bg-[#10B981] hover:bg-[#059669] text-slate-950 text-[10.5px] font-black cursor-pointer"
              >
                {ticket.status === 'accepted' ? 'Qəbul Edilib' : 'Qəbul Et'}
              </button>
            )}
          </div>
        </div>
      </div>
    );
  };

  const renderActiveChatPane = (heightClass = 'max-h-[290px]') => (
    <div className="rounded-2xl bg-[#0D1627] border border-[#1E2E47] flex flex-col overflow-hidden min-w-0">
      <div className="px-4 py-3 border-b border-[#1E2E47] flex items-start justify-between gap-2 bg-[#0F1A2E]">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-emerald-400 shrink-0" />
            <h2 className="text-xs sm:text-sm font-black text-white truncate">
              Aktiv Çat &amp; Cavab Pəncərəsi
            </h2>
          </div>
          {activeTicket && (
            <p className="text-[11px] text-slate-400 truncate mt-0.5">
              {activeTicket.requesterName} · {formatOperatorTicketRoleAz(activeTicket.requesterRole)} ({activeTicket.ticketNumber})
            </p>
          )}
        </div>
        {activeTicket && (
          <div className="flex items-center gap-1.5 shrink-0">
            <span
              className={`px-2 py-0.5 rounded-full text-[9.5px] font-black ${ticketStatusClass(
                activeTicket.status
              )}`}
            >
              {formatOperatorTicketStatusAz(activeTicket.status)}
            </span>
            {activeTicket.status !== 'resolved' ? (
              <button
                type="button"
                data-testid="operator-ticket-resolve-btn"
                onClick={() => {
                  resolveOperatorTicket({ ticketId: activeTicket.id, actorUid });
                  bump();
                  onShowToast('Müraciət həll edildi kimi bağlandı');
                }}
                className="!min-w-0 !min-h-6 px-2 py-0.5 rounded-lg bg-[#0E2A2F] border border-[#10B981]/60 text-emerald-200 text-[9.5px] font-bold cursor-pointer"
              >
                Bağla ✓
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  reopenOperatorTicket({ ticketId: activeTicket.id, actorUid });
                  bump();
                  onShowToast('Müraciət yenidən açıldı');
                }}
                className="!min-w-0 !min-h-6 px-2 py-0.5 rounded-lg bg-[#162033] border border-[#F59E0B]/60 text-amber-200 text-[9.5px] font-bold cursor-pointer"
              >
                Yenidən Aç
              </button>
            )}
          </div>
        )}
      </div>

      <div className={`flex-1 overflow-y-auto p-3.5 space-y-2.5 ${heightClass} min-h-[180px]`}>
        {!activeTicket ? (
          <p className="text-xs text-slate-400 text-center py-8">
            Söhbəti açmaq üçün sol siyahıdan müraciət seçin.
          </p>
        ) : (
          activeTicket.messages.map((msg) => {
            const isOp = msg.from === 'operator';
            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isOp ? 'items-end' : 'items-start'} gap-1`}
              >
                <div
                  className={`max-w-[86%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed border ${
                    isOp
                      ? 'bg-[#1D2B42] border-slate-600/60 text-slate-100 rounded-br-sm'
                      : 'bg-[#131F33] border-[#253654] text-slate-100 rounded-bl-sm'
                  }`}
                >
                  {msg.text}
                </div>
                <span className="text-[10px] font-mono text-slate-500 px-1">
                  {msg.time}
                </span>
              </div>
            );
          })
        )}
      </div>

      {perms.replySupportChats && (
        <div className="p-3 border-t border-[#1E2E47] bg-[#0B1322] space-y-2">
          {showTemplates && (
            <div className="flex flex-wrap gap-1.5">
              {CANNED_REPLIES.map((txt, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setChatDraft(txt);
                    setShowTemplates(false);
                    chatInputRef.current?.focus();
                  }}
                  className="!min-w-0 !min-h-6 px-2 py-1 rounded-lg bg-[#162338] border border-emerald-500/40 text-emerald-200 text-[10px] font-semibold cursor-pointer text-left"
                >
                  {txt}
                </button>
              ))}
            </div>
          )}

          <div className="flex items-center gap-1.5 bg-[#111C2F] border border-[#253654] rounded-xl px-2 py-1.5">
            <input
              ref={chatInputRef}
              type="text"
              data-testid="staff-support-reply-input"
              value={chatDraft}
              onChange={(e) => setChatDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSendChat();
                }
              }}
              placeholder="Mesajınızı daxil edin..."
              className="flex-1 min-w-0 h-8 bg-transparent text-xs text-slate-100 placeholder:text-slate-500 outline-none px-1.5"
            />
            <button
              type="button"
              onClick={() => handleFormatWrap('**')}
              title="Qalın mətn"
              aria-label="Qalın mətn"
              className="!min-w-0 !min-h-7 w-7 h-7 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white inline-flex items-center justify-center cursor-pointer shrink-0"
            >
              <Bold className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => handleFormatWrap('*')}
              title="Kursiv mətn"
              aria-label="Kursiv mətn"
              className="!min-w-0 !min-h-7 w-7 h-7 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white inline-flex items-center justify-center cursor-pointer shrink-0"
            >
              <Italic className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setShowTemplates((v) => !v)}
              title="Hazır cavab şablonları"
              aria-label="Hazır cavab şablonları"
              className={`!min-w-0 !min-h-7 w-7 h-7 rounded-lg inline-flex items-center justify-center cursor-pointer shrink-0 ${
                showTemplates
                  ? 'bg-emerald-500/20 text-emerald-300'
                  : 'hover:bg-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              <Paperclip className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              data-testid="staff-support-reply-btn"
              onClick={handleSendChat}
              className="!min-w-0 !min-h-8 px-3.5 rounded-lg bg-[#10B981] hover:bg-[#059669] text-slate-950 text-xs font-black inline-flex items-center gap-1 cursor-pointer shrink-0"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Göndər</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div
      data-testid="staff-role-portal"
      data-staff-role={staffAccount.roleId}
      className="wl-admin-cockpit min-h-screen w-full bg-[#070D19] text-slate-100 flex flex-col md:flex-row overflow-x-hidden"
    >
      {/* LEFT COLLAPSIBLE RAIL SIDEBAR */}
      <aside
        data-testid="staff-portal-tabs"
        aria-label="Operator bölmələri"
        className={`shrink-0 bg-[#0A1120] border-b md:border-b-0 md:border-r border-[#1B2940] flex md:flex-col justify-between p-2 gap-1.5 transition-all ${
          railCollapsed ? 'md:w-[72px]' : 'md:w-[116px]'
        }`}
      >
        <div className="flex md:flex-col items-stretch gap-1.5 overflow-x-auto md:overflow-visible wl-hide-scrollbar flex-1 min-w-0">
          {/* Collapse toggle (desktop) */}
          <button
            type="button"
            onClick={() => setRailCollapsed((c) => !c)}
            title={railCollapsed ? 'Menyunu genişləndir' : 'Menyunu yığ'}
            aria-label={railCollapsed ? 'Menyunu genişləndir' : 'Menyunu yığ'}
            className="hidden md:flex !min-w-0 !min-h-9 w-9 h-9 mx-auto mb-1 rounded-xl bg-[#111B2E] border border-[#24344D] text-slate-300 hover:text-white items-center justify-center cursor-pointer"
          >
            {railCollapsed ? (
              <PanelLeftOpen className="w-4 h-4" />
            ) : (
              <PanelLeftClose className="w-4 h-4" />
            )}
          </button>

          {navItems
            .filter((item) => item.visible)
            .map((item) => {
              const Icon = item.icon;
              const isActive = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-testid={item.testId}
                  onClick={() => setActiveNav(item.id)}
                  className={`relative shrink-0 !min-w-[74px] md:!min-w-0 rounded-xl px-2 py-2.5 flex flex-col items-center justify-center gap-1 text-center transition-all cursor-pointer border-2 ${
                    isActive
                      ? 'border-[#F59E0B] bg-[#221B0D] text-amber-300 shadow-[0_0_18px_rgba(245,158,11,0.22)]'
                      : 'border-transparent hover:bg-[#111C2F] text-slate-400 hover:text-slate-100'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {!railCollapsed && (
                    <span className="text-[10px] font-bold leading-tight">{item.label}</span>
                  )}
                  {item.badge !== undefined && item.badge > 0 && (
                    <span className="absolute top-1 right-1 min-w-4 h-4 px-1 rounded-full bg-[#10B981] text-slate-950 font-mono text-[9px] font-black inline-flex items-center justify-center">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
        </div>

        {/* Bottom Pinned Sign Out */}
        {onSignOut && !isPreviewMode && (
          <button
            type="button"
            data-testid="staff-portal-signout-btn"
            onClick={onSignOut}
            className="hidden md:flex !min-w-0 flex-col items-center justify-center gap-1 rounded-xl border border-slate-700/60 hover:border-rose-500/70 bg-[#101827] hover:bg-[#2A121B] text-slate-300 hover:text-rose-200 px-2 py-2.5 mt-2 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            {!railCollapsed && <span className="text-[10px] font-bold">Çıxış</span>}
          </button>
        )}
      </aside>

      {/* MAIN CONTENT SHELL */}
      <div className="flex-1 min-w-0 max-w-[1600px] mx-auto w-full p-3 sm:p-4 lg:p-5 space-y-3.5 lg:space-y-4">
        {/* TOP HEADER BAR */}
        <header className="rounded-2xl bg-[#0C1424] border border-[#1E2E47] px-3.5 py-3 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-full bg-[#092920] border-2 border-[#10B981] shadow-[0_0_16px_rgba(16,185,129,0.35)] text-emerald-400 flex items-center justify-center shrink-0">
              <Award className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-sm sm:text-base font-black tracking-wide text-white uppercase">
                  OPERATOR &amp; DİSPETÇER PANELİ
                </h1>
                <span className="px-2 py-0.5 rounded-full bg-[#092920] border border-[#10B981]/80 text-emerald-300 text-[9.5px] font-black tracking-wider uppercase">
                  CANLI · ONLAYN
                </span>
              </div>
              <p className="text-[11px] text-slate-400 truncate mt-0.5">
                {staffAccount.fullName} (<span className="font-mono text-slate-300">{staffAccount.login}</span>) · İş Növbəsi:{' '}
                {staffAccount.shiftLabel || tpl.defaultShift}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {(isPreviewMode && onExitPreview) || activeNav !== 'panel' ? (
              <button
                type="button"
                data-testid={
                  isPreviewMode && activeNav === 'panel'
                    ? 'staff-portal-exit-preview-btn'
                    : 'operator-back-to-panel-btn'
                }
                onClick={() => {
                  if (activeNav !== 'panel') {
                    setActiveNav('panel');
                  } else if (onExitPreview) {
                    onExitPreview();
                  }
                }}
                className="!min-w-0 !min-h-8 px-2.5 rounded-xl bg-[#131E33] hover:bg-[#1B2B47] border border-[#2B3E5E] text-slate-200 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Geri</span>
              </button>
            ) : null}

            <button
              type="button"
              data-testid="staff-portal-refresh-btn"
              onClick={handleRefreshAll}
              className="!min-w-0 !min-h-8 px-2.5 rounded-xl bg-[#131E33] hover:bg-[#1B2B47] border border-[#2B3E5E] text-slate-200 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Yenilə</span>
            </button>

            <AdminInfoHelpButton
              testId="staff-portal-role-help-btn"
              size="xs"
              content={STAFF_ROLE_HELP_META.operator_dispatch_tech}
            />

            {onSignOut && !isPreviewMode && (
              <button
                type="button"
                onClick={onSignOut}
                aria-label="Çıxış"
                className="md:hidden !min-w-0 !min-h-8 px-2.5 rounded-xl bg-[#2A121B] border border-rose-500/70 text-rose-200 text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            )}

            <SectionCloseButton
              testId="staff-portal-close-x-btn"
              variant="dark"
              label="Paneli bağla"
              onClick={() => {
                if (activeNav !== 'panel') {
                  setActiveNav('panel');
                } else {
                  handleClosePortal();
                }
              }}
            />
          </div>
        </header>

        {/* 4 GLOWING KPI CARDS */}
        {perms.viewOverviewKpis && (
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <button
              type="button"
              data-testid="operator-kpi-users"
              onClick={() => setActiveNav('workers')}
              className="rounded-2xl border border-[#3B2F14] border-t-2 border-t-[#F59E0B] bg-gradient-to-b from-[#2A1F0C] via-[#151822] to-[#0D1422] p-3.5 text-left hover:brightness-110 transition cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-slate-300">Aktiv İstifadəçilər</span>
                <TrendingUp className="w-4 h-4 text-amber-400 shrink-0" />
              </div>
              <p className="font-mono text-2xl font-black text-amber-400 mt-1.5 leading-none">
                {users.length}
              </p>
              <p className="text-[10px] text-slate-400 mt-1">Onlayn: {onlineUsersCount}</p>
            </button>

            <button
              type="button"
              data-testid="operator-kpi-tickets"
              onClick={() => setActiveNav('support_chats')}
              className="rounded-2xl border border-[#12384A] border-t-2 border-t-[#06B6D4] bg-gradient-to-b from-[#0A2536] via-[#0F1B2C] to-[#0D1422] p-3.5 text-left hover:brightness-110 transition cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-slate-300">Gözləyən Müraciətlər</span>
                <AlertTriangle className="w-4 h-4 text-cyan-400 shrink-0" />
              </div>
              <p className="font-mono text-2xl font-black text-cyan-400 mt-1.5 leading-none">
                {pendingTickets.length}
              </p>
              <p className="text-[10px] text-slate-400 mt-1">Ümumi: {tickets.length}</p>
            </button>

            <button
              type="button"
              data-testid="operator-kpi-orders"
              onClick={() => setActiveNav('dispatch')}
              className="rounded-2xl border border-[#103F31] border-t-2 border-t-[#10B981] bg-gradient-to-b from-[#092920] via-[#0E1E24] to-[#0D1422] p-3.5 text-left hover:brightness-110 transition cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-slate-300">Aktiv Sifarişlər</span>
                <Disc className="w-4 h-4 text-emerald-400 shrink-0" />
              </div>
              <p className="font-mono text-2xl font-black text-emerald-400 mt-1.5 leading-none">
                {activeOrdersAndJobsCount}
              </p>
              <p className="text-[10px] text-slate-400 mt-1">Təcili: {urgentCalloutCount}</p>
            </button>

            <button
              type="button"
              data-testid="operator-kpi-completed"
              onClick={() => setActiveNav('tickets')}
              className="rounded-2xl border border-[#2B204A] border-t-2 border-t-[#8B5CF6] bg-gradient-to-b from-[#1D1536] via-[#13172B] to-[#0D1422] p-3.5 text-left hover:brightness-110 transition cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-slate-300">Gündəlik Tamamlanan</span>
                <CheckCircle2 className="w-4 h-4 text-violet-400 shrink-0" />
              </div>
              <p className="font-mono text-2xl font-black text-violet-400 mt-1.5 leading-none">
                {completedCount}
              </p>
              <p className="text-[10px] text-slate-400 mt-1">İcralarım: {staffAccount.handledCount}</p>
            </button>
          </section>
        )}

        {/* VIEW: MAIN PANEL (EXACT MOCKUP LAYOUT) */}
        {activeNav === 'panel' && (
          <>
            {perms.viewLiveSupportChats ? (
              <section
                data-testid="staff-module-support_chats"
                className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 items-stretch"
              >
                {/* Left Card: Live Support Queue */}
                <div className="rounded-2xl bg-[#0D1627] border border-[#1E2E47] flex flex-col overflow-hidden min-w-0">
                  <div className="px-4 py-3 border-b border-[#1E2E47] flex items-center justify-between gap-2 bg-[#0F1A2E]">
                    <div className="flex items-center gap-2 min-w-0">
                      <MessageSquare className="w-4 h-4 text-emerald-400 shrink-0" />
                      <h2 className="text-xs sm:text-sm font-black text-white truncate">
                        Canlı Dəstək Çatları (Müraciət Növbəsi)
                      </h2>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        data-testid="operator-new-ticket-btn"
                        onClick={() => setActiveModal('new_ticket')}
                        className="!min-w-0 !min-h-7 px-2 rounded-lg bg-[#0E2A2F] border border-[#10B981]/60 text-emerald-200 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-3 h-3" /> Yeni
                      </button>
                      <AdminInfoHelpButton size="xs" content={STAFF_MODULE_HELP_META.support_chats} />
                    </div>
                  </div>
                  <div className="p-3 space-y-2.5 max-h-[360px] overflow-y-auto flex-1">
                    {tickets.map(renderTicketQueueCard)}
                  </div>
                </div>

                {/* Right Card: Active Chat Window */}
                {renderActiveChatPane()}
              </section>
            ) : (
              <div className="rounded-2xl bg-[#0D1627] border border-[#1E2E47] p-6 text-center text-xs text-slate-400">
                Canlı dəstək çatları bölməsi Admin tərəfindən bağlanıb.
              </div>
            )}

            {/* BOTTOM QUICK ACTION DOCK */}
            <section
              data-testid="operator-quick-actions-dock"
              className="rounded-2xl bg-[#0D1627] border border-[#1E2E47] p-3.5 lg:p-4 space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Users className="w-4 h-4 text-emerald-400 shrink-0" />
                  <div className="min-w-0">
                    <h2 className="text-xs sm:text-sm font-black text-white">
                      Dispetçer İdarəetməsi &amp; Sürətli Əməliyyatlar
                    </h2>
                    <p className="text-[11px] text-slate-400">
                      Dispetçer idarəetməsi və bütün görmə-icra əməliyyatlarını tək yerdən sinxron idarə edin.
                    </p>
                  </div>
                </div>
                <AdminInfoHelpButton size="xs" content={STAFF_MODULE_HELP_META.dispatch} />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  data-testid="operator-action-dispatch"
                  onClick={() => {
                    setDispatchOrderId(orders[0]?.id ?? '');
                    setActiveModal('dispatch_modal');
                  }}
                  className="!min-w-0 !min-h-9 px-3.5 rounded-xl border border-[#F59E0B] bg-[#221B0D] hover:bg-[#2F2411] text-amber-300 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Sifariş Yönləndir</span>
                </button>

                <button
                  type="button"
                  data-testid="operator-action-assign-worker"
                  onClick={() => {
                    setAssignJobId(openJobs[0]?.id ?? '');
                    setAssignWorkerUid(registeredWorkers[0]?.uid ?? '');
                    setActiveModal('assign_worker');
                  }}
                  className="!min-w-0 !min-h-9 px-3.5 rounded-xl border border-[#2B3E5E] bg-[#111C2F] hover:bg-[#192842] text-slate-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5 text-sky-300" />
                  <span>Usta Təyin Et</span>
                </button>

                {perms.viewSystemTelemetryErrors && (
                  <button
                    type="button"
                    data-testid="staff-tab-telemetry"
                    onClick={() => setActiveNav('telemetry')}
                    className={`!min-w-0 !min-h-9 px-3.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                      isMaintOn
                        ? 'border-amber-500/70 bg-[#221B0D] text-amber-200'
                        : 'border-emerald-500/60 bg-[#092920] text-emerald-300'
                    }`}
                  >
                    <span
                      className={`w-2 h-2 rounded-full ${
                        isMaintOn ? 'bg-amber-400' : 'bg-emerald-400'
                      }`}
                    />
                    <span>
                      Texniki Status: {isMaintOn ? 'Baxım' : 'Aktiv'} ({telemetry.pingMs} ms)
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  data-testid="operator-action-history"
                  onClick={() => setActiveNav('tickets')}
                  className="!min-w-0 !min-h-9 px-3.5 rounded-xl border border-[#2B3E5E] bg-[#111C2F] hover:bg-[#192842] text-slate-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <History className="w-3.5 h-3.5 text-violet-300" />
                  <span>Müraciət Tarixçəsi</span>
                </button>

                <button
                  type="button"
                  data-testid="operator-action-dispatchers"
                  onClick={() => setActiveModal('dispatchers_list')}
                  className="!min-w-0 !min-h-9 px-3.5 rounded-xl border border-[#2B3E5E] bg-[#111C2F] hover:bg-[#192842] text-slate-200 text-xs font-bold cursor-pointer"
                >
                  Bütün Dispetçerlər ({operatorStaffAccounts.length + supportOperators.length})
                </button>

                <button
                  type="button"
                  data-testid="operator-action-urgent"
                  onClick={() => {
                    setOnlyUrgentDispatch(true);
                    setActiveNav('dispatch');
                  }}
                  className="!min-w-0 !min-h-9 px-3.5 rounded-xl border border-[#2B3E5E] bg-[#111C2F] hover:bg-[#192842] text-slate-200 text-xs font-bold cursor-pointer"
                >
                  Təcili Çağırışlar ({urgentCalloutCount})
                </button>

                <button
                  type="button"
                  data-testid="operator-action-workers-map"
                  onClick={() => {
                    setShowWorkersMap(true);
                    setActiveNav('workers');
                  }}
                  className="!min-w-0 !min-h-9 px-3.5 rounded-xl border border-[#2B3E5E] bg-[#111C2F] hover:bg-[#192842] text-slate-200 text-xs font-bold cursor-pointer"
                >
                  Ustalar Xəritədə
                </button>
              </div>
            </section>
          </>
        )}

        {/* VIEW: LIVE SUPPORT CHATS (FULL) */}
        {activeNav === 'support_chats' && perms.viewLiveSupportChats && (
          <section
            data-testid="staff-module-support_chats"
            className="grid grid-cols-1 lg:grid-cols-[360px_minmax(0,1fr)] gap-3.5"
          >
            <div className="rounded-2xl bg-[#0D1627] border border-[#1E2E47] p-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xs font-black text-emerald-300">
                  Bütün Çatlar ({filteredTickets.length})
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveModal('new_ticket')}
                  className="!min-w-0 !min-h-7 px-2 rounded-lg bg-[#0E2A2F] border border-[#10B981]/60 text-emerald-200 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3 h-3" /> Yeni
                </button>
              </div>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={ticketQuery}
                  onChange={(e) => setTicketQuery(e.target.value)}
                  placeholder="Ad, mövzu və ya nömrə axtar..."
                  className="w-full h-8 pl-8 pr-2.5 rounded-lg bg-[#081121] border border-[#253654] text-xs text-slate-100"
                />
              </div>
              <div className="flex flex-wrap gap-1">
                {(['all', 'open', 'pending', 'accepted', 'resolved'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setTicketFilter(st)}
                    className={`!min-w-0 !min-h-6 px-2 rounded-lg border text-[10px] font-bold cursor-pointer ${
                      ticketFilter === st
                        ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                        : 'bg-[#081121] border-slate-700 text-slate-400'
                    }`}
                  >
                    {st === 'all' ? 'Hamısı' : formatOperatorTicketStatusAz(st)}
                  </button>
                ))}
              </div>
              <div className="space-y-2 max-h-[460px] overflow-y-auto">
                {filteredTickets.map(renderTicketQueueCard)}
              </div>
            </div>
            {renderActiveChatPane('max-h-[460px]')}
          </section>
        )}

        {/* VIEW: DISPATCH & ORDERS */}
        {activeNav === 'dispatch' && perms.dispatchCouriersWorkers && (
          <section
            data-testid="staff-module-dispatch"
            className="rounded-2xl bg-[#0D1627] border border-[#1E2E47] p-4 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Truck className="w-4 h-4 text-cyan-400" />
                <h2 className="text-sm font-black text-white">
                  Sifarişlər &amp; Dispetçer Nəzarəti ({filteredDispatchJobs.length} elan · {filteredCallouts.length} çağırış · {orders.length} sifariş)
                </h2>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setOnlyUrgentDispatch((v) => !v)}
                  className={`!min-w-0 !min-h-7 px-2.5 rounded-lg border text-[10.5px] font-bold cursor-pointer ${
                    onlyUrgentDispatch
                      ? 'bg-rose-500/25 border-rose-400 text-rose-200'
                      : 'bg-[#111C2F] border-slate-700 text-slate-300'
                  }`}
                >
                  {onlyUrgentDispatch ? 'Yalnız Təcili ✓' : 'Hamısı'}
                </button>
                <SectionCloseButton
                  testId="operator-dispatch-close-btn"
                  variant="dark"
                  label="Panelə qayıt"
                  onClick={() => setActiveNav('panel')}
                />
              </div>
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={dispatchQuery}
                onChange={(e) => setDispatchQuery(e.target.value)}
                placeholder="Elan, kuryer, nömrə və ya market axtar..."
                className="w-full h-9 pl-8 pr-2.5 rounded-xl bg-[#081121] border border-[#253654] text-xs text-slate-100"
              />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              {/* Courier Callouts */}
              <div className="space-y-2">
                <p className="text-xs font-black text-cyan-300">Aktiv Kuryer Çağırışları ({filteredCallouts.length})</p>
                {filteredCallouts.length === 0 ? (
                  <p className="text-xs text-slate-400">Aktiv kuryer çağırışı yoxdur.</p>
                ) : (
                  filteredCallouts.map((c) => (
                    <div
                      key={c.id}
                      className="p-2.5 rounded-xl bg-[#111C2F] border border-cyan-500/40 flex flex-wrap items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-extrabold text-white truncate">
                          {c.courierName} · {c.courierPlate}
                        </p>
                        <p className="text-[10.5px] text-cyan-300 truncate">
                          {c.storeName} · {formatCalloutStatusAz(c.status)}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            adminUpdateCourierCalloutStatus(c.id, 'stop', actorUid);
                            incrementStaffHandledCount(staffAccount.id);
                            bump();
                            onShowToast('Çağırış tamamlandı/saxlandı');
                          }}
                          className="!min-w-0 !min-h-7 px-2 rounded-lg bg-[#2A220B] border border-[#F59E0B] text-amber-200 text-[10px] font-bold cursor-pointer"
                        >
                          Tamamla
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            adminUpdateCourierCalloutStatus(c.id, 'delete', actorUid);
                            bump();
                            onShowToast('Çağırış silindi');
                          }}
                          className="!min-w-0 !min-h-7 px-2 rounded-lg bg-[#2A121B] border border-rose-500 text-rose-200 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" /> Sil
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Active Jobs */}
              <div className="space-y-2">
                <p className="text-xs font-black text-amber-300">İş Elanları ({filteredDispatchJobs.length})</p>
                {filteredDispatchJobs.length === 0 ? (
                  <p className="text-xs text-slate-400">Uyğun elan tapılmadı.</p>
                ) : (
                  filteredDispatchJobs.slice(0, 10).map((j) => (
                    <div
                      key={j.id}
                      className="p-2.5 rounded-xl bg-[#111C2F] border border-[#253654] flex flex-wrap items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-extrabold text-white truncate">
                          #{j.jobNumber} · {j.title}{' '}
                          {j.urgent && (
                            <span className="ml-1 px-1.5 py-0.5 rounded bg-rose-600 text-white text-[9px] font-black">
                              TƏCİLİ
                            </span>
                          )}
                        </p>
                        <p className="text-[10.5px] text-slate-400 truncate">
                          {j.employerName} · {formatJobStatusAz(j.status)}
                        </p>
                      </div>
                      {j.status === 'open' && (
                        <button
                          type="button"
                          onClick={() => {
                            setAssignJobId(j.id);
                            setAssignWorkerUid(registeredWorkers[0]?.uid ?? '');
                            setActiveModal('assign_worker');
                          }}
                          className="!min-w-0 !min-h-7 px-2 rounded-lg bg-[#092920] border border-[#10B981] text-emerald-200 text-[10px] font-bold cursor-pointer"
                        >
                          Usta Təyin Et
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Material Orders */}
            {orders.length > 0 && (
              <div className="pt-2 border-t border-[#1E2E47] space-y-2">
                <p className="text-xs font-black text-emerald-300">Market Sifarişləri ({orders.length})</p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {orders.slice(0, 8).map((o) => (
                    <div
                      key={o.id}
                      className="p-2.5 rounded-xl bg-[#111C2F] border border-[#253654] flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-white truncate">{o.storeName} · #{o.jobNumber}</p>
                        <p className="text-[10px] text-slate-400 truncate">{o.itemsSummary}</p>
                      </div>
                      <select
                        value={o.status}
                        onChange={(e) => {
                          adminUpdateMaterialOrderStatus({
                            orderId: o.id,
                            status: e.target.value as MaterialOrder['status'],
                            actorUid,
                          });
                          bump();
                          onShowToast('Sifariş statusu yeniləndi');
                        }}
                        className="h-7 px-2 rounded-lg bg-[#081121] border border-emerald-500/50 text-[10px] text-emerald-200 font-bold"
                      >
                        <option value="requested">Sorğu göndərilib</option>
                        <option value="employer_approved">Təsdiqlənib</option>
                        <option value="dispatched">Yoldadır</option>
                        <option value="courier_delivered">Kuryer çatdırdı</option>
                        <option value="delivered">Təhvil verildi</option>
                      </select>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        {/* VIEW: TICKETS HISTORY & SUGGESTIONS */}
        {activeNav === 'tickets' && (
          <section className="rounded-2xl bg-[#0D1627] border border-[#1E2E47] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-black text-white inline-flex items-center gap-2">
                <Ticket className="w-4 h-4 text-amber-400" />
                Müraciətlər &amp; Tarixçə ({tickets.length})
              </h2>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setActiveModal('new_ticket')}
                  className="!min-w-0 !min-h-8 px-2.5 rounded-lg bg-[#10B981] text-slate-950 text-[10.5px] font-black inline-flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Yeni Müraciət
                </button>
                <SectionCloseButton
                  variant="dark"
                  label="Panelə qayıt"
                  onClick={() => setActiveNav('panel')}
                />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {tickets.map(renderTicketQueueCard)}
            </div>
            {suggestions.length > 0 && (
              <div className="pt-3 border-t border-[#1E2E47] space-y-2">
                <p className="text-xs font-black text-sky-300">İstifadəçi Təklif &amp; Şikayətləri ({suggestions.length})</p>
                {suggestions.map((sg) => (
                  <div key={sg.id} className="p-2.5 rounded-xl bg-[#111C2F] border border-[#253654] text-xs">
                    <p className="font-bold text-white">{sg.target}</p>
                    <p className="text-slate-300 text-[11px]">{sg.text}</p>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* VIEW: WORKERS DIRECTORY & LIVE MAP */}
        {activeNav === 'workers' && (
          <section className="rounded-2xl bg-[#0D1627] border border-[#1E2E47] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-black text-white inline-flex items-center gap-2">
                <Wrench className="w-4 h-4 text-sky-400" />
                Ustalar &amp; Xəritə ({registeredWorkers.length} usta · {mapPins.length} canlı nöqtə)
              </h2>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowWorkersMap((v) => !v)}
                  className={`!min-w-0 !min-h-8 px-2.5 rounded-lg border text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                    showWorkersMap
                      ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                      : 'bg-[#111C2F] border-slate-700 text-slate-200'
                  }`}
                >
                  <MapPin className="w-3.5 h-3.5" />
                  {showWorkersMap ? 'Siyahıya Qayıt' : 'Xəritə Görünüşü'}
                </button>
                <SectionCloseButton
                  variant="dark"
                  label="Panelə qayıt"
                  onClick={() => setActiveNav('panel')}
                />
              </div>
            </div>

            {showWorkersMap && (
              <div
                data-testid="operator-live-radar-map"
                className="rounded-2xl bg-[#081224] border border-cyan-500/40 p-3 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px]">
                  <span className="font-black text-cyan-300 inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" /> Bakı / Azərbaycan Canlı Dispetçer Radarı
                  </span>
                  <div className="flex flex-wrap gap-2 text-slate-300">
                    <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-amber-400" /> Elan</span>
                    <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-cyan-400" /> Kuryer</span>
                    <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-400" /> Market</span>
                  </div>
                </div>
                <div className="relative h-64 rounded-xl bg-[radial-gradient(circle_at_center,rgba(14,116,144,0.18),rgba(7,13,25,0.95))] border border-[#1E3352] overflow-hidden">
                  <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(56,189,248,0.08)_1px,transparent_1px),linear-gradient(to_bottom,rgba(56,189,248,0.08)_1px,transparent_1px)] bg-[size:32px_32px]" />
                  {mapPins.map((pin) => {
                    const xPct =
                      8 + ((pin.lng - mapBounds.minLng) / (mapBounds.maxLng - mapBounds.minLng || 1)) * 84;
                    const yPct =
                      88 - ((pin.lat - mapBounds.minLat) / (mapBounds.maxLat - mapBounds.minLat || 1)) * 76;
                    return (
                      <button
                        key={pin.id}
                        type="button"
                        onClick={() => setSelectedMapPinId(pin.id)}
                        style={{
                          left: `${Math.min(92, Math.max(8, xPct))}%`,
                          top: `${Math.min(90, Math.max(10, yPct))}%`,
                          borderColor: pin.color,
                        }}
                        className="absolute -translate-x-1/2 -translate-y-1/2 !min-w-0 !min-h-0 px-2 py-0.5 rounded-full bg-[#0C1526]/95 border-2 text-[9.5px] font-bold text-white shadow-lg whitespace-nowrap cursor-pointer hover:scale-105 transition"
                      >
                        <span
                          className="inline-block w-1.5 h-1.5 rounded-full mr-1"
                          style={{ backgroundColor: pin.color }}
                        />
                        {pin.label.slice(0, 18)}
                      </button>
                    );
                  })}
                  {mapPins.length === 0 && (
                    <p className="absolute inset-0 flex items-center justify-center text-xs text-slate-400">
                      Aktiv koordinatlı nöqtə hələ yoxdur.
                    </p>
                  )}
                </div>
                {selectedMapPinId && (() => {
                  const chosen = mapPins.find((p) => p.id === selectedMapPinId);
                  if (!chosen) return null;
                  return (
                    <div className="p-2.5 rounded-xl bg-[#111C2F] border border-cyan-500/40 text-xs flex items-center justify-between gap-2">
                      <div>
                        <p className="font-bold text-white">{chosen.label}</p>
                        <p className="text-[10.5px] text-slate-300">
                          {chosen.sub} · {chosen.lat.toFixed(4)}, {chosen.lng.toFixed(4)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedMapPinId(null)}
                        className="!min-w-0 !min-h-6 px-2 rounded bg-slate-800 text-slate-300 text-[10px] cursor-pointer"
                      >
                        Bağla
                      </button>
                    </div>
                  );
                })()}
              </div>
            )}

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={workerQuery}
                onChange={(e) => setWorkerQuery(e.target.value)}
                placeholder="Usta adı, şəhər və ya 8-rəqəmli ID axtar..."
                className="w-full h-9 pl-8 pr-2.5 rounded-xl bg-[#081121] border border-[#253654] text-xs text-slate-100"
              />
            </div>

            {filteredWorkers.length === 0 ? (
              <p className="text-xs text-slate-400">Qeydiyyatlı usta tapılmadı.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {filteredWorkers.map((w) => {
                  const isOn = Boolean(presenceMap[w.uid]?.online);
                  return (
                    <div
                      key={w.uid}
                      className="p-3 rounded-xl bg-[#111C2F] border border-[#253654] flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-extrabold text-white truncate">
                          {w.displayName}{' '}
                          <span className={`ml-1 text-[9.5px] font-bold ${isOn ? 'text-emerald-400' : 'text-slate-500'}`}>
                            {isOn ? '● Onlayn' : '○ Oflayn'}
                          </span>
                        </p>
                        <p className="text-[10.5px] text-slate-400 truncate">
                          ID: {w.userIdCode} · {w.cityAddress || 'Bakı, Azərbaycan'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setAssignWorkerUid(w.uid);
                          setAssignJobId(openJobs[0]?.id ?? '');
                          setActiveModal('assign_worker');
                        }}
                        className="!min-w-0 !min-h-7 px-2.5 rounded-lg bg-[#092920] border border-[#10B981] text-emerald-200 text-[10px] font-bold shrink-0 cursor-pointer"
                      >
                        Təyin Et
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* VIEW: TELEMETRY & TECHNICAL STATUS */}
        {activeNav === 'telemetry' && perms.viewSystemTelemetryErrors && (
          <section
            data-testid="staff-module-telemetry"
            className="rounded-2xl bg-[#0D1627] border border-[#0EA5E9]/70 p-4 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-black text-sky-300 inline-flex items-center gap-2">
                <Activity className="w-4 h-4" />
                Sistem Sürəti &amp; Texniki Nəzarət (Ping: {telemetry.pingMs} ms)
              </h2>
              <div className="flex items-center gap-1.5">
                {systemErrors.some((e) => e.resolved) && (
                  <button
                    type="button"
                    onClick={() => {
                      clearResolvedSystemErrors(actorUid);
                      bump();
                      onShowToast('Həll edilmiş xətalar təmizləndi');
                    }}
                    className="!min-w-0 !min-h-7 px-2.5 rounded-lg bg-[#092920] border border-[#10B981] text-emerald-200 text-[10px] font-bold cursor-pointer"
                  >
                    Təmizlə
                  </button>
                )}
                <SectionCloseButton
                  variant="dark"
                  label="Panelə qayıt"
                  onClick={() => setActiveNav('panel')}
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5 text-center">
              <div className="p-3 rounded-xl bg-[#111C2F] border border-sky-500/40">
                <p className="text-[10px] text-slate-400">CPU Yükü</p>
                <p className="font-mono text-base font-black text-sky-300">{telemetry.cpuPercent}%</p>
              </div>
              <div className="p-3 rounded-xl bg-[#111C2F] border border-emerald-500/40">
                <p className="text-[10px] text-slate-400">RAM</p>
                <p className="font-mono text-base font-black text-emerald-300">{telemetry.ramPercent}%</p>
              </div>
              <div className="p-3 rounded-xl bg-[#111C2F] border border-rose-500/40">
                <p className="text-[10px] text-slate-400">Açıq Xəta</p>
                <p className="font-mono text-base font-black text-rose-300">{unresolvedErrors.length}</p>
              </div>
            </div>

            {perms.toggleMaintenanceMode && (
              <div className="p-3 rounded-xl bg-[#111C2F] border border-amber-500/50 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-amber-300">
                    Texniki Baxım Rejimi: {isMaintOn ? 'Açıq' : 'Bağlı'}
                  </span>
                  <button
                    type="button"
                    data-testid="staff-maint-toggle-btn"
                    onClick={() => {
                      toggleMaintenanceBanner({
                        enabled: !isMaintOn,
                        message: maintDraft,
                        actorUid,
                      });
                      bump();
                      onShowToast(isMaintOn ? 'Texniki baxım söndürüldü' : 'Texniki baxım açıldı');
                    }}
                    className="!min-w-0 !min-h-8 px-3 rounded-lg bg-[#221B0D] border border-[#F59E0B] text-amber-200 text-[11px] font-black cursor-pointer"
                  >
                    {isMaintOn ? 'Söndür' : 'Aktiv Et'}
                  </button>
                </div>
                <input
                  type="text"
                  value={maintDraft}
                  onChange={(e) => setMaintDraft(e.target.value)}
                  className="w-full h-9 px-2.5 rounded-lg bg-[#081121] border border-[#253654] text-xs text-slate-100"
                />
              </div>
            )}

            {unresolvedErrors.length === 0 ? (
              <p className="text-xs text-emerald-300 inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" /> Açıq sistem xətası yoxdur.
              </p>
            ) : (
              unresolvedErrors.map((err) => (
                <div
                  key={err.id}
                  className="p-2.5 rounded-xl bg-[#2A121B] border border-rose-500/60 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-white truncate">{err.title}</p>
                    <p className="text-[10.5px] text-rose-200 truncate">{err.details}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      resolveSystemError({ errorId: err.id, actorUid });
                      incrementStaffHandledCount(staffAccount.id);
                      bump();
                      onShowToast('Xəta həll edildi');
                    }}
                    className="!min-w-0 !min-h-7 px-2.5 rounded-lg bg-[#092920] border border-[#10B981] text-emerald-200 text-[10px] font-bold shrink-0 cursor-pointer"
                  >
                    Həll et
                  </button>
                </div>
              ))
            )}
          </section>
        )}

        {/* VIEW: NOTIFICATIONS */}
        {activeNav === 'notifications' && (
          <section className="rounded-2xl bg-[#0D1627] border border-[#1E2E47] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-black text-white inline-flex items-center gap-2">
                <Bell className="w-4 h-4 text-amber-400" />
                Bildirişlər &amp; Sistem Hadisələri ({totalNotifications})
              </h2>
              <SectionCloseButton
                variant="dark"
                label="Panelə qayıt"
                onClick={() => setActiveNav('panel')}
              />
            </div>

            {pendingTickets.length === 0 && urgentCalloutCount === 0 && unresolvedErrors.length === 0 ? (
              <p className="text-xs text-emerald-300">Hazırda təcili bildiriş yoxdur.</p>
            ) : (
              <div className="space-y-2">
                {pendingTickets.map((t) => (
                  <div
                    key={t.id}
                    className="p-2.5 rounded-xl bg-[#111C2F] border border-cyan-500/40 flex items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <p className="font-bold text-white">Gözləyən müraciət: {t.requesterName} ({t.ticketNumber})</p>
                      <p className="text-[10.5px] text-slate-400">{t.subject}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedTicketId(t.id);
                        setActiveNav('support_chats');
                      }}
                      className="!min-w-0 !min-h-7 px-2.5 rounded-lg bg-[#10B981] text-slate-950 text-[10px] font-black cursor-pointer"
                    >
                      Aç
                    </button>
                  </div>
                ))}
                {urgentOpenJobs.map((j) => (
                  <div
                    key={j.id}
                    className="p-2.5 rounded-xl bg-[#2A121B] border border-rose-500/50 flex items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <p className="font-bold text-rose-200">Təcili elan #{j.jobNumber}: {j.title}</p>
                      <p className="text-[10.5px] text-rose-300/80">{j.employerName}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setOnlyUrgentDispatch(true);
                        setActiveNav('dispatch');
                      }}
                      className="!min-w-0 !min-h-7 px-2.5 rounded-lg bg-rose-600 text-white text-[10px] font-bold cursor-pointer"
                    >
                      Bax
                    </button>
                  </div>
                ))}
              </div>
            )}

            {audits.length > 0 && (
              <div className="pt-2 border-t border-[#1E2E47] space-y-1">
                <p className="text-[11px] font-black text-slate-300">Son Əməliyyat İzləri</p>
                {audits.slice(0, 6).map((ev) => (
                  <p key={ev.id} className="text-[10.5px] text-slate-400 truncate">
                    • {ev.summary}
                  </p>
                ))}
              </div>
            )}
          </section>
        )}

        {/* VIEW: PROFILE & PERMISSIONS */}
        {activeNav === 'profile' && (
          <section
            data-testid="staff-module-profile"
            className="rounded-2xl bg-[#0D1627] border border-[#1E2E47] p-4 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-black text-sky-300 inline-flex items-center gap-2">
                <Sliders className="w-4 h-4" />
                Profil &amp; Vəzifə Səlahiyyətlərim ({countEnabledPerms}/20)
              </h2>
              <SectionCloseButton
                variant="dark"
                label="Panelə qayıt"
                onClick={() => setActiveNav('panel')}
              />
            </div>
            <p className="text-xs text-slate-300">
              <strong className="text-white">{staffAccount.fullName}</strong> · Loqin:{' '}
              <span className="font-mono text-amber-300">{staffAccount.login}</span> · Növbə:{' '}
              {staffAccount.shiftLabel || tpl.defaultShift} · İcra sayı:{' '}
              <strong className="text-emerald-300">{staffAccount.handledCount}</strong>
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {STAFF_PERMISSION_META.map((p) => {
                const enabled = perms[p.key];
                return (
                  <div
                    key={p.key}
                    className={`p-2 rounded-xl border text-[11px] flex items-center justify-between gap-2 ${
                      enabled
                        ? 'bg-[#092920] border-emerald-500/60 text-emerald-100'
                        : 'bg-[#111C2F] border-[#253654] text-slate-500'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <StaffPermissionIcon permKey={p.key} className="w-3.5 h-3.5 shrink-0" />
                      <span className="font-bold truncate">{p.label}</span>
                    </div>
                    <AdminInfoHelpButton size="xs" content={STAFF_PERMISSION_HELP_META[p.key]} />
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </div>

      {/* MODAL 1: NEW SUPPORT TICKET */}
      {activeModal === 'new_ticket' && (
        <div
          data-testid="operator-modal-new-ticket"
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-3"
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveModal(null);
          }}
        >
          <div className="w-full max-w-md rounded-2xl bg-[#0D1627] border-2 border-[#10B981] p-4 space-y-3 shadow-2xl">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-black text-white">Yeni Müraciət Qeydə Al</h3>
              <SectionCloseButton variant="dark" onClick={() => setActiveModal(null)} />
            </div>
            <input
              type="text"
              value={newTicketName}
              onChange={(e) => setNewTicketName(e.target.value)}
              placeholder="İstifadəçi / usta adı"
              className="w-full h-9 px-3 rounded-xl bg-[#081121] border border-[#253654] text-xs text-white"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={newTicketRole}
                onChange={(e) => setNewTicketRole(e.target.value as OperatorTicketRole)}
                className="h-9 px-2 rounded-xl bg-[#081121] border border-[#253654] text-xs text-white"
              >
                <option value="employer">İşsahibi</option>
                <option value="worker">Usta</option>
                <option value="market">Market</option>
                <option value="delivery">Kuryer</option>
              </select>
              <select
                value={newTicketCategory}
                onChange={(e) => setNewTicketCategory(e.target.value as OperatorTicketCategory)}
                className="h-9 px-2 rounded-xl bg-[#081121] border border-[#253654] text-xs text-white"
              >
                <option value="repair">Təmir problemi</option>
                <option value="order">Sifariş təsdiqi</option>
                <option value="dispatch">Dispetçer</option>
                <option value="payment">Ödəniş sorğusu</option>
                <option value="general">Ümumi</option>
              </select>
            </div>
            <input
              type="text"
              value={newTicketSubject}
              onChange={(e) => setNewTicketSubject(e.target.value)}
              placeholder="Mövzu (qısa başlıq)"
              className="w-full h-9 px-3 rounded-xl bg-[#081121] border border-[#253654] text-xs text-white"
            />
            <textarea
              rows={3}
              value={newTicketMessage}
              onChange={(e) => setNewTicketMessage(e.target.value)}
              placeholder="Müraciətin təfərrüatı..."
              className="w-full p-2.5 rounded-xl bg-[#081121] border border-[#253654] text-xs text-white"
            />
            <button
              type="button"
              onClick={handleCreateTicket}
              className="w-full min-h-10 rounded-xl bg-[#10B981] text-slate-950 text-xs font-black cursor-pointer"
            >
              Müraciəti Yarat
            </button>
          </div>
        </div>
      )}

      {/* MODAL 2: DISPATCH ORDER */}
      {activeModal === 'dispatch_modal' && (
        <div
          data-testid="operator-modal-dispatch"
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-3"
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveModal(null);
          }}
        >
          <div className="w-full max-w-md rounded-2xl bg-[#0D1627] border-2 border-[#F59E0B] p-4 space-y-3 shadow-2xl">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-black text-amber-300">Sifariş Yönləndir</h3>
              <SectionCloseButton variant="dark" onClick={() => setActiveModal(null)} />
            </div>
            {orders.length === 0 ? (
              <p className="text-xs text-slate-400">
                Hazırda yönləndiriləcək market sifarişi yoxdur. Yeni sifariş yarandıqda burada canlı görünəcək.
              </p>
            ) : (
              <>
                <select
                  value={dispatchOrderId}
                  onChange={(e) => setDispatchOrderId(e.target.value)}
                  className="w-full h-9 px-2.5 rounded-xl bg-[#081121] border border-[#253654] text-xs text-white"
                >
                  {orders.map((o) => (
                    <option key={o.id} value={o.id}>
                      #{o.jobNumber} · {o.storeName} ({formatOrderStatusAz(o.status)})
                    </option>
                  ))}
                </select>
                <select
                  value={dispatchNextStatus}
                  onChange={(e) => setDispatchNextStatus(e.target.value as MaterialOrder['status'])}
                  className="w-full h-9 px-2.5 rounded-xl bg-[#081121] border border-[#253654] text-xs text-white"
                >
                  <option value="employer_approved">Təsdiqləndi</option>
                  <option value="dispatched">Kuryerə yönləndirildi / Yoldadır</option>
                  <option value="courier_delivered">Kuryer çatdırdı</option>
                  <option value="delivered">Təhvil verildi</option>
                </select>
                <button
                  type="button"
                  data-testid="operator-dispatch-submit-btn"
                  onClick={handleDispatchOrder}
                  className="w-full min-h-10 rounded-xl bg-[#F59E0B] text-slate-950 text-xs font-black cursor-pointer"
                >
                  Sifarişi Yenilə &amp; Yönləndir
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* MODAL 3: ASSIGN WORKER */}
      {activeModal === 'assign_worker' && (
        <div
          data-testid="operator-modal-assign-worker"
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-3"
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveModal(null);
          }}
        >
          <div className="w-full max-w-md rounded-2xl bg-[#0D1627] border-2 border-[#38BDF8] p-4 space-y-3 shadow-2xl">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-black text-sky-300">Usta Təyin Et</h3>
              <SectionCloseButton variant="dark" onClick={() => setActiveModal(null)} />
            </div>
            {openJobs.length === 0 || registeredWorkers.length === 0 ? (
              <p className="text-xs text-slate-400">
                Təyinat üçün ən azı 1 açıq elan və 1 qeydiyyatlı usta tələb olunur (hazırda: {openJobs.length} elan, {registeredWorkers.length} usta).
              </p>
            ) : (
              <>
                <select
                  data-testid="operator-assign-job-select"
                  value={assignJobId}
                  onChange={(e) => setAssignJobId(e.target.value)}
                  className="w-full h-9 px-2.5 rounded-xl bg-[#081121] border border-[#253654] text-xs text-white"
                >
                  {openJobs.map((j) => (
                    <option key={j.id} value={j.id}>
                      #{j.jobNumber} · {j.title} ({j.employerName})
                    </option>
                  ))}
                </select>
                <select
                  data-testid="operator-assign-worker-select"
                  value={assignWorkerUid}
                  onChange={(e) => setAssignWorkerUid(e.target.value)}
                  className="w-full h-9 px-2.5 rounded-xl bg-[#081121] border border-[#253654] text-xs text-white"
                >
                  {registeredWorkers.map((w) => (
                    <option key={w.uid} value={w.uid}>
                      {w.displayName} (ID: {w.userIdCode})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  data-testid="operator-assign-submit-btn"
                  onClick={handleAssignWorker}
                  className="w-full min-h-10 rounded-xl bg-[#10B981] text-slate-950 text-xs font-black cursor-pointer"
                >
                  Ustanı Təyin Et &amp; Sinxronlaşdır
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* MODAL 4: ALL DISPATCHERS */}
      {activeModal === 'dispatchers_list' && (
        <div
          data-testid="operator-modal-dispatchers"
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-3"
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveModal(null);
          }}
        >
          <div className="w-full max-w-md rounded-2xl bg-[#0D1627] border-2 border-[#10B981] p-4 space-y-3 shadow-2xl">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-black text-emerald-300 inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4" /> Bütün Dispetçerlər &amp; Operatorlar
              </h3>
              <SectionCloseButton variant="dark" onClick={() => setActiveModal(null)} />
            </div>
            <div className="space-y-2 max-h-72 overflow-y-auto">
              {operatorStaffAccounts.map((op) => (
                <div
                  key={op.id}
                  className="p-2.5 rounded-xl bg-[#111C2F] border border-[#253654] flex items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <p className="font-bold text-white">{op.fullName}</p>
                    <p className="text-[10px] font-mono text-slate-400">
                      {op.login} · Növbə: {op.shiftLabel || '09:00–18:00'}
                    </p>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-[#092920] border border-emerald-500/60 text-emerald-300 text-[9.5px] font-black">
                    {op.status === 'active' ? `Aktiv · ${op.handledCount} icra` : 'Dayandırılıb'}
                  </span>
                </div>
              ))}
              {supportOperators.map((op) => (
                <div
                  key={op.id}
                  className="p-2.5 rounded-xl bg-[#111C2F] border border-[#253654] flex items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <p className="font-bold text-white">{op.name}</p>
                    <p className="text-[10px] font-mono text-slate-400">
                      {op.login} · Cavab: {op.answeredCount}
                    </p>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-[#0A2536] border border-cyan-500/50 text-cyan-300 text-[9.5px] font-black inline-flex items-center gap-1">
                    <Clock className="w-2.5 h-2.5" /> {op.status}
                  </span>
                </div>
              ))}
              <p className="text-[10px] text-slate-500 pt-1">
                Qeyd: Portallar üzrə {formatPortalLabelAz('worker')} / {formatPortalLabelAz('delivery')} aktiv axını real vaxt rejimində izlənir.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
