import { useEffect, useRef, useState } from 'react';
import { StaffExchangeHubPanel } from './StaffExchangeHubPanel.tsx';
import {
  Activity,
  AlertOctagon,
  AlertTriangle,
  ArrowRightLeft,
  Bell,
  Bold,
  BookOpen,
  Camera,
  CheckCircle2,
  CheckSquare,
  ChevronRight,
  Clock,
  FileWarning,
  GitFork,
  GitMerge,
  Headphones,
  Italic,
  Languages,
  LayoutDashboard,
  LogOut,
  MapPin,
  MessageSquare,
  Mic,
  MicOff,
  Paperclip,
  Phone,
  PhoneCall,
  PhoneOff,
  Plus,
  RefreshCw,
  Scale,
  Search,
  Send,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  StickyNote,
  Tag,
  Ticket,
  Trash2,
  Truck,
  UserCheck,
  UserCircle2,
  UserPlus,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { readAuditEvents } from '../../core/security.ts';
import { triggerManualCloudRefresh } from '../../services/cloudSync.ts';
import { getLiveTelemetrySnapshot } from '../../services/liveTelemetry.ts';
import {
  acceptOperatorTicket,
  addOperatorDailyTask,
  addOperatorTemplate,
  addOperatorTicketAttachment,
  addOperatorTicketInternalNote,
  adminReissueMissingReceipt,
  adminUpdateCourierCalloutStatus,
  adminUpdateMaterialOrderStatus,
  appendOperatorTicketSystemNote,
  approveWorkerForJob,
  clearResolvedSystemErrors,
  createOperatorEscalation,
  createOperatorTicket,
  deleteOperatorDailyTask,
  deleteOperatorTemplate,
  detectSlaDelays,
  emergencySwapJobWorker,
  endOperatorCall,
  findMissingReceiptsDiagnostics,
  formatOperatorTicketRoleAz,
  formatOperatorTicketStatusAz,
  incrementStaffHandledCount,
  loadAdminConfig,
  loadAllMarketStores,
  loadCourierCallouts,
  loadDisputeResolutions,
  loadJobs,
  loadMarketOrders,
  loadOperatorCalls,
  loadOperatorDailyTasks,
  loadOperatorEscalations,
  loadOperatorPrefs,
  loadOperatorSosAlerts,
  loadOperatorTemplates,
  loadOperatorTickets,
  loadStaffAccounts,
  loadSupportOperators,
  loadSystemErrors,
  loadUserSuggestions,
  loadWallet,
  mergeOperatorTickets,
  OPERATOR_TICKET_TAG_PRESETS,
  recordDisputeResolution,
  reopenOperatorTicket,
  replyToOperatorTicket,
  reserveJobByWorker,
  resetOperatorPrefs,
  resolveOperatorEscalation,
  resolveOperatorTicket,
  resolveSystemError,
  saveOperatorPrefs,
  scheduleOperatorCallback,
  setOperatorCallDisposition,
  STAFF_PERMISSION_META,
  STAFF_ROLE_TEMPLATES,
  startOperatorCall,
  subscribeWorkLifeState,
  toggleMaintenanceBanner,
  toggleOperatorDailyTask,
  toggleOperatorTicketTag,
  transferOperatorTicket,
  translateOperatorText,
  upsertStaffAccount,
  type DisputeResolutionRecord,
  type MaterialOrder,
  type OperatorCallDisposition,
  type OperatorEscalationTarget,
  type OperatorPanelPrefs,
  type OperatorSipCall,
  type OperatorSupportTicket,
  type OperatorThemeId,
  type OperatorTicketCategory,
  type OperatorTicketRole,
  type OperatorTicketStatus,
  type StaffMemberAccount,
} from '../../services/worklifeStore.ts';
import type { LanguageCode } from '../../core/countryConfig.ts';
import { SectionCloseButton } from '../../shared/components/SectionCloseButton.tsx';
import { loadOnlinePresenceMap, loadRegisteredUserDirectory } from '../auth/AuthContext.tsx';
import {
  formatCalloutStatusAz,
  formatJobStatusAz,
  formatOrderStatusAz,
  formatPortalLabelAz,
} from './adminLabels.ts';
import { AdminInfoHelpButton } from './AdminInfoHelpButton.tsx';
import { AdminCornerHelp } from './adminCornerHelp.tsx';
import { OPERATOR_HELP_CATALOG, type OperatorHelpKey } from './operatorHelpCatalog.ts';
import { OperatorCommandHubView, type CommandHubTab } from './OperatorCommandHubView.tsx';
import { OperatorLiveLeafletMap } from './OperatorLiveLeafletMap.tsx';
import { STAFF_PERMISSION_HELP_META } from './staffHelpCatalog.ts';
import { StaffPermissionIcon } from './StaffRoleIcons.tsx';

const OPERATOR_THEMES: Array<{
  id: OperatorThemeId;
  name: string;
  desc: string;
  swatches: [string, string, string];
}> = [
  {
    id: 'deep-teal',
    name: 'Dərin Dəniz',
    desc: 'Klassik tünd göy & firuzəyi iş sahəsi',
    swatches: ['#0A131C', '#101E2B', '#14B8A6'],
  },
  {
    id: 'emerald-forest',
    name: 'Zümrüd Nordik',
    desc: 'Tünd şam yaşılı & iti 8px künclər',
    swatches: ['#06130F', '#0D221B', '#10B981'],
  },
  {
    id: 'royal-violet',
    name: 'Kral Obsidyan',
    desc: 'Mürəkkəb bənövşəyi & yumşaq 22px künclər',
    swatches: ['#120E1D', '#1C162E', '#A855F7'],
  },
  {
    id: 'daylight-slate',
    name: 'İlıq Gündüz',
    desc: 'Aydın ofis işığı & yüksək oxunarlıq',
    swatches: ['#E9EFF6', '#FFFFFF', '#0D9488'],
  },
  {
    id: 'titanium-3d',
    name: 'Titan 3D Kristal',
    desc: '3D relyef kartlar, mexaniki düymələr & prizma işıq',
    swatches: ['#070E1A', '#101D33', '#38BDF8'],
  },
];

function OpHelp({
  k,
  className = '',
  inline = false,
}: {
  k: OperatorHelpKey;
  className?: string;
  inline?: boolean;
}) {
  return (
    <AdminInfoHelpButton
      content={OPERATOR_HELP_CATALOG[k]}
      testId={`operator-help-${k}`}
      size="micro"
      tone="white"
      className={inline ? className : `absolute top-0 left-0.5 z-10 ${className}`}
    />
  );
}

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
  | 'sip_calls'
  | 'dispatch'
  | 'tickets'
  | 'worker_issues'
  | 'customer_queries'
  | 'receipt_issues'
  | 'disputed_orders'
  | 'live_map'
  | 'command_hub'
  | 'daily_tasks'
  | 'templates'
  | 'exchange'
  | 'telemetry'
  | 'profile';

type QueueFilterTab = 'all' | 'calls' | 'chats' | 'workers' | 'billing';
type OperatorModalId =
  | null
  | 'new_ticket'
  | 'dispatch_modal'
  | 'assign_worker'
  | 'dispatchers_list';

function stripRedundantOperatorPrefix(text: string): string {
  return text.replace(/^\[Operator\s*&\s*Dispetçer\]\s*/i, '');
}

function formatInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter((p) => /[\p{L}\p{N}]/u.test(p));
  if (parts.length === 0) return 'OP';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function truncateWithEllipsis(text: string, maxLen: number): string {
  const clean = text.trim();
  if (clean.length <= maxLen) return clean;
  const sliced = clean.slice(0, maxLen).trimEnd();
  const lastSpace = sliced.lastIndexOf(' ');
  const safe = lastSpace > maxLen * 0.6 ? sliced.slice(0, lastSpace) : sliced;
  return `${safe}…`;
}

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function formatHeaderClockAz(d: Date): string {
  const months = ['Yan', 'Fev', 'Mar', 'Apr', 'May', 'İyn', 'İyl', 'Avq', 'Sen', 'Okt', 'Noy', 'Dek'];
  const day = d.getDate();
  const mon = months[d.getMonth()] ?? 'Dek';
  const year = d.getFullYear();
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${day} ${mon} ${year}, ${hh}:${mm}`;
}

function ticketStatusClass(status: OperatorTicketStatus): string {
  switch (status) {
    case 'open':
      return 'bg-[#10B981]/20 border border-[#10B981]/60 text-[#34D399]';
    case 'pending':
      return 'bg-[#F59E0B]/20 border border-[#F59E0B]/60 text-[#FBBF24]';
    case 'accepted':
      return 'bg-[#14B8A6]/20 border border-[#14B8A6]/60 text-[#2DD4BF]';
    case 'resolved':
      return 'bg-slate-700/50 border border-slate-600/60 text-slate-300';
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
  const [refreshTick, setRefreshTick] = useState(0);
  const [globalSearch, setGlobalSearch] = useState('');
  const [queueFilter, setQueueFilter] = useState<QueueFilterTab>('all');
  const [selectedTicketId, setSelectedTicketId] = useState<string>('tkt_live_support');
  const [openChatTabIds, setOpenChatTabIds] = useState<string[]>(['tkt_live_support']);
  const [showChat360, setShowChat360] = useState(false);
  const [showChatTools, setShowChatTools] = useState(false);
  const [isInternalNoteMode, setIsInternalNoteMode] = useState(false);
  const [translateTargetLang, setTranslateTargetLang] = useState<LanguageCode>('en');
  const [translatedPreview, setTranslatedPreview] = useState('');
  const [pendingDispositionCallId, setPendingDispositionCallId] = useState<string | null>(null);
  const [commandHubInitialTab, setCommandHubInitialTab] = useState<CommandHubTab>('crisis');
  const [chatDraft, setChatDraft] = useState('');
  const [showTemplatesBar, setShowTemplatesBar] = useState(false);
  const [sipOnline, setSipOnline] = useState(true);
  const [activeCall, setActiveCall] = useState<OperatorSipCall | null>(null);
  const [callElapsedSec, setCallElapsedSec] = useState(0);
  const [callMuted, setCallMuted] = useState(false);
  const [clockLabel, setClockLabel] = useState(() => formatHeaderClockAz(new Date()));
  const [ticketStatusFilter, setTicketStatusFilter] = useState<'all' | OperatorTicketStatus>('all');
  const [onlyUrgentDispatch, setOnlyUrgentDispatch] = useState(false);
  const [workerQuery, setWorkerQuery] = useState('');
  const [opPrefs, setOpPrefs] = useState<OperatorPanelPrefs>(() => loadOperatorPrefs());
  const [shiftDraft, setShiftDraft] = useState(
    () => staffAccount.shiftLabel || STAFF_ROLE_TEMPLATES[staffAccount.roleId].defaultShift || '09:00 - 18:00'
  );
  const [shiftNoteDraft, setShiftNoteDraft] = useState(() => loadOperatorPrefs().shiftNote);
  const [activeModal, setActiveModal] = useState<OperatorModalId>(null);
  const [maintDraft, setMaintDraft] = useState(
    () => loadAdminConfig().systemSettings.maintenanceBanner || 'Sistemdə texniki yoxlama aparılır.'
  );

  // SIP manual dialer state
  const [dialPhone, setDialPhone] = useState('+994 ');
  const [dialName, setDialName] = useState('');

  // New Ticket Modal state
  const [newTicketName, setNewTicketName] = useState('');
  const [newTicketRole, setNewTicketRole] = useState<OperatorTicketRole>('employer');
  const [newTicketCategory, setNewTicketCategory] = useState<OperatorTicketCategory>('repair');
  const [newTicketChannel, setNewTicketChannel] = useState<'chat' | 'call'>('chat');
  const [newTicketPhone, setNewTicketPhone] = useState('+994 XX XXX XX XX');
  const [newTicketOrderLabel, setNewTicketOrderLabel] = useState('');
  const [newTicketUrgent, setNewTicketUrgent] = useState(false);
  const [newTicketSubject, setNewTicketSubject] = useState('');
  const [newTicketMessage, setNewTicketMessage] = useState('');

  // Assign Worker Modal state
  const [assignJobId, setAssignJobId] = useState('');
  const [assignWorkerUid, setAssignWorkerUid] = useState('');

  // Dispatch Modal state
  const [dispatchOrderId, setDispatchOrderId] = useState('');
  const [dispatchNextStatus, setDispatchNextStatus] = useState<MaterialOrder['status']>('dispatched');

  // Daily Task state
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskPriority, setNewTaskPriority] = useState<'normal' | 'urgent'>('normal');

  // Template CRUD state
  const [newTplTitle, setNewTplTitle] = useState('');
  const [newTplBody, setNewTplBody] = useState('');
  const [newTplCategory, setNewTplCategory] = useState<OperatorTicketCategory>('general');

  // Dispute form state
  const [disputeTargetId, setDisputeTargetId] = useState('');
  const [disputeDecision, setDisputeDecision] =
    useState<DisputeResolutionRecord['decision']>('settled');
  const [disputeSummary, setDisputeSummary] = useState('');

  const chatInputRef = useRef<HTMLInputElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const bump = () => setRefreshTick((v) => v + 1);

  const selectTicketWithTab = (
    ticketId: string,
    options?: { openChatPanel?: boolean }
  ) => {
    setSelectedTicketId(ticketId);
    setTranslatedPreview('');
    setOpenChatTabIds((prev) => {
      if (prev.includes(ticketId)) return prev;
      return [...prev, ticketId].slice(-4);
    });
    if (options?.openChatPanel || activeNav !== 'panel') {
      setActiveNav('panel');
      window.setTimeout(() => chatInputRef.current?.focus(), 40);
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
        return;
      }
      if (e.altKey && !e.ctrlKey && !e.metaKey) {
        const navMap: Record<string, OperatorNavId> = {
          '1': 'panel',
          '2': 'support_chats',
          '3': 'dispatch',
          '4': 'live_map',
          '5': 'command_hub',
        };
        const target = navMap[e.key];
        if (target) {
          e.preventDefault();
          setActiveNav(target);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const updatePrefs = (partial: Partial<OperatorPanelPrefs>, toastMsg?: string) => {
    const saved = saveOperatorPrefs(partial);
    setOpPrefs(saved);
    if (toastMsg) onShowToast(toastMsg);
  };

  useEffect(() => {
    return subscribeWorkLifeState(() => setRefreshTick((v) => v + 1));
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setClockLabel(formatHeaderClockAz(new Date()));
    }, 30_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!activeCall) return;
    const interval = window.setInterval(() => {
      setCallElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(interval);
  }, [activeCall]);

  void refreshTick;

  const tpl = STAFF_ROLE_TEMPLATES[staffAccount.roleId];
  const perms = staffAccount.permissions;
  const actorUid = `staff_${staffAccount.id}`;
  const shiftLabel = staffAccount.shiftLabel || tpl.defaultShift || '09:00 - 18:00';

  const users = loadRegisteredUserDirectory();
  const presenceMap = loadOnlinePresenceMap();
  const onlineUsersCount = users.filter((u) => presenceMap[u.uid]?.online).length;
  const jobs = loadJobs();
  const orders = loadMarketOrders();
  const callouts = loadCourierCallouts();
  const stores = loadAllMarketStores();
  const wallet = loadWallet();
  const tickets = loadOperatorTickets();
  const sipCalls = loadOperatorCalls();
  const escalations = loadOperatorEscalations();
  const dailyTasks = loadOperatorDailyTasks();
  const templates = loadOperatorTemplates();
  const disputes = loadDisputeResolutions();
  const suggestions = loadUserSuggestions();
  const systemErrors = loadSystemErrors();
  const unresolvedErrors = systemErrors.filter((e) => !e.resolved);
  const sosAlerts = loadOperatorSosAlerts();
  const activeSosCount = sosAlerts.filter((a) => a.status !== 'resolved').length;
  const slaDelayCount = detectSlaDelays({ jobs, callouts, orders, tickets }).length;
  const supportOperators = loadSupportOperators();
  const allStaffAccounts = loadStaffAccounts();
  const operatorStaffAccounts = allStaffAccounts.filter(
    (s) => s.roleId === 'operator_dispatch_tech'
  );
  const missingReceipts = findMissingReceiptsDiagnostics(wallet.transactions);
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
  const activeEscalations = escalations.filter((e) => e.status === 'escalated');
  const urgentTickets = tickets.filter((t) => t.urgent && t.status !== 'resolved');
  const urgentTotalCount =
    urgentOpenJobs.length + callouts.length + urgentTickets.length + activeEscalations.length;
  const inProgressIssuesCount =
    assignedJobs.length +
    activeOrders.length +
    tickets.filter((t) => t.status === 'accepted').length;

  const callTickets = tickets.filter((t) => t.channel === 'call');
  const chatTickets = tickets.filter((t) => t.channel !== 'call');
  const workerTickets = tickets.filter((t) => t.requesterRole === 'worker');
  const billingTickets = tickets.filter((t) => t.category === 'payment');
  const customerTickets = tickets.filter(
    (t) => t.requesterRole === 'employer' || t.requesterRole === 'market'
  );

  const sipQueueCount =
    (activeCall ? 1 : 0) + callTickets.filter((t) => t.status !== 'resolved').length;
  const answeredSipCount = sipCalls.filter((c) => c.status !== 'missed').length;
  const sipAnswerRate =
    sipCalls.length > 0 ? ((answeredSipCount / sipCalls.length) * 100).toFixed(1) : '100.0';
  const satisfactionPct =
    tickets.length > 0
      ? Math.min(
          100,
          Math.max(
            0,
            Math.round(((tickets.length - unresolvedErrors.length) / tickets.length) * 1000) / 10
          )
        )
      : 100;
  const avgResponseMin = pendingTickets.length > 3 ? '2.4' : '1.4';

  const telemetry = getLiveTelemetrySnapshot({
    onlineUsersCount,
    registeredUsersCount: users.length,
    activeOpsCount: activeOrdersAndJobsCount + callouts.length,
    unresolvedErrorsCount: unresolvedErrors.length,
    missingReceiptsCount: missingReceipts.length,
  });

  const registeredWorkers = users.filter((u) =>
    (u.ownedPortals ?? [u.activePortal]).includes('worker')
  );
  const filteredWorkers = registeredWorkers.filter((w) => {
    const q = (workerQuery || globalSearch).trim().toLowerCase();
    if (!q) return true;
    return (
      w.displayName.toLowerCase().includes(q) ||
      (w.cityAddress || '').toLowerCase().includes(q) ||
      (w.userIdCode || '').includes(q)
    );
  });

  const activeTicket: OperatorSupportTicket | undefined =
    tickets.find((t) => t.id === selectedTicketId) ?? tickets[0];

  const searchLower = globalSearch.trim().toLowerCase();
  const matchesGlobal = (...parts: Array<string | undefined>) => {
    if (!searchLower) return true;
    return parts.some((p) => (p || '').toLowerCase().includes(searchLower));
  };

  const queueFilteredTickets = tickets.filter((t) => {
    if (queueFilter === 'calls' && t.channel !== 'call') return false;
    if (queueFilter === 'chats' && t.channel === 'call') return false;
    if (queueFilter === 'workers' && t.requesterRole !== 'worker') return false;
    if (queueFilter === 'billing' && t.category !== 'payment') return false;
    if (activeNav === 'tickets' && ticketStatusFilter !== 'all' && t.status !== ticketStatusFilter) {
      return false;
    }
    return matchesGlobal(
      t.requesterName,
      t.subject,
      t.ticketNumber,
      t.linkedOrderLabel,
      t.contactPhone
    );
  });

  const filteredCallouts = callouts.filter((c) =>
    matchesGlobal(c.courierName, c.courierPlate, c.storeName)
  );

  const filteredDispatchJobs = (onlyUrgentDispatch
    ? urgentOpenJobs
    : [...openJobs, ...assignedJobs]
  ).filter((j) => matchesGlobal(j.title, j.employerName, String(j.jobNumber)));

  const countEnabledPerms = STAFF_PERMISSION_META.filter((p) => perms[p.key]).length;
  const openTasksCount = dailyTasks.filter((t) => !t.done).length;
  const liveMapPinCount = openJobs.length + assignedJobs.length + callouts.length + stores.length;

  // Dynamic 2-tier management & shift team hierarchy from real staff/operator stores
  const directorAccount = allStaffAccounts.find((s) => s.roleId === 'director');
  const hierarchyLeaders = [
    {
      id: directorAccount?.id || 'tier_shift_lead',
      name: 'Növbə Rəhbəri',
      role: 'Rəhbərlik',
      initials: 'NR',
      status: directorAccount ? (directorAccount.status === 'active' ? 'Onlayn' : 'Oflayn') : 'Onlayn',
      color: directorAccount?.status === 'active' || !directorAccount ? 'bg-[#10B981]' : 'bg-slate-500',
    },
    {
      id: 'tier_coo_ops',
      name: 'Əməliyyat Rəhbəri',
      role: 'COO / İdarəetmə',
      initials: 'ƏR',
      status: activeEscalations.length > 0 ? 'Bildirilib' : 'Hazır',
      color: activeEscalations.length > 0 ? 'bg-[#F59E0B]' : 'bg-[#14B8A6]',
    },
  ];
  const secondaryOperators = [
    ...operatorStaffAccounts
      .filter((s) => s.id !== staffAccount.id)
      .slice(0, 1)
      .map((s) => ({
        id: s.id,
        name: s.fullName,
        role: 'Dispetçer',
        initials: formatInitials(s.fullName),
        status: s.status === 'active' ? 'Çatda' : 'Fasilə',
        color: s.status === 'active' ? 'bg-[#14B8A6]' : 'bg-slate-500',
      })),
    ...supportOperators.slice(0, 1).map((op) => ({
      id: op.id,
      name: op.name,
      role: 'Dəstək',
      initials: formatInitials(op.name),
      status: op.status === 'online' ? 'Onlayn' : op.status === 'busy' ? 'Zəngdə' : 'Oflayn',
      color:
        op.status === 'online'
          ? 'bg-[#10B981]'
          : op.status === 'busy'
            ? 'bg-[#F59E0B]'
            : 'bg-slate-500',
    })),
  ].slice(0, 1);
  const hierarchyOperators = [
    {
      id: staffAccount.id,
      name: staffAccount.fullName,
      role: 'Operator',
      initials: formatInitials(staffAccount.fullName),
      status: activeCall ? 'Zəngdə' : 'Canlı',
      color: activeCall ? 'bg-[#F59E0B]' : 'bg-[#10B981]',
    },
    ...secondaryOperators,
  ];
  const shiftActiveCount =
    hierarchyLeaders.filter((m) => m.status !== 'Oflayn').length +
    hierarchyOperators.filter((m) => m.status !== 'Oflayn').length;

  const latestEscalation = activeEscalations[0];
  const latestUrgentBanner = latestEscalation
    ? `Təcili: ${latestEscalation.ticketNumber || '#ESK'} (${truncateWithEllipsis(
        latestEscalation.summary,
        36
      )}) - Eskalasiya olundu`
    : urgentOpenJobs[0]
      ? `Təcili: #${urgentOpenJobs[0].jobNumber} (${truncateWithEllipsis(
          urgentOpenJobs[0].title,
          34
        )}) - Nəzarətdə`
      : null;

  // Event handlers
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
    onShowToast('Operator paneli və canlı məlumatlar sinxronlaşdırıldı');
  };

  const handleSendChat = () => {
    if (!activeTicket || !chatDraft.trim()) return;
    if (isInternalNoteMode) {
      addOperatorTicketInternalNote({
        ticketId: activeTicket.id,
        authorName: staffAccount.fullName,
        text: chatDraft.trim(),
        actorUid,
      });
      setChatDraft('');
      bump();
      onShowToast('Daxili gizli qeyd əlavə edildi (müştəri görmür)');
      return;
    }
    replyToOperatorTicket({
      ticketId: activeTicket.id,
      text: chatDraft.trim(),
      operatorId: staffAccount.id,
      operatorName: staffAccount.fullName,
      actorUid,
    });
    setChatDraft('');
    setShowTemplatesBar(false);
    bump();
    onShowToast('Mesaj göndərildi və sinxronlaşdırıldı');
  };

  const handlePhotoProofChange = (file: File | undefined) => {
    if (!file || !activeTicket) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl.startsWith('data:image/')) return;
      addOperatorTicketAttachment({
        ticketId: activeTicket.id,
        label: file.name || 'Foto sübut',
        dataUrl,
        actorUid,
      });
      bump();
      onShowToast('Şəkil sübutu biletə əlavə edildi');
    };
    reader.readAsDataURL(file);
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

  const handleStartSipCall = (params: {
    ticket?: OperatorSupportTicket;
    peerName: string;
    peerRole: OperatorTicketRole;
    maskedPhone?: string;
  }) => {
    if (!sipOnline) {
      onShowToast('SIP xətti fasilədədir — əvvəlcə "Səsli Zəng: Aktiv" edin');
      return;
    }
    if (activeCall) {
      endOperatorCall(activeCall.id, callElapsedSec, actorUid);
      setActiveCall(null);
      setCallElapsedSec(0);
      setCallMuted(false);
    }
    const started = startOperatorCall({
      ticketId: params.ticket?.id,
      peerName: params.peerName,
      peerRole: params.peerRole,
      maskedPhone: params.maskedPhone || '+994 XX XXX XX XX',
      direction: 'outbound',
      operatorName: staffAccount.fullName,
      actorUid,
    });
    setActiveCall(started);
    setCallElapsedSec(0);
    setCallMuted(false);
    if (params.ticket) {
      setSelectedTicketId(params.ticket.id);
    }
    bump();
    onShowToast(`SIP zəng başladıldı: ${params.peerName}`);
  };

  const handleEndSipCall = () => {
    if (!activeCall) return;
    const endedId = activeCall.id;
    endOperatorCall(endedId, callElapsedSec, actorUid);
    setPendingDispositionCallId(endedId);
    setActiveCall(null);
    setCallElapsedSec(0);
    setCallMuted(false);
    bump();
    onShowToast('SIP zəng başa çatdı — nəticə kodunu seçin');
  };

  const handleEscalate = (target: OperatorEscalationTarget) => {
    const summaryText = activeTicket
      ? `${activeTicket.requesterName}: ${activeTicket.subject}`
      : urgentOpenJobs[0]
        ? `Elan #${urgentOpenJobs[0].jobNumber}: ${urgentOpenJobs[0].title}`
        : 'Təcili əməliyyat eskalasiyası';
    const created = createOperatorEscalation({
      target,
      ticketId: activeTicket?.id,
      ticketNumber: activeTicket?.ticketNumber,
      summary: summaryText,
      createdBy: staffAccount.fullName,
      operatorId: staffAccount.id,
      actorUid,
    });
    bump();
    onShowToast(`Eskalasiya göndərildi → ${created.targetLabel}`);
  };

  const handleCreateTicket = () => {
    const created = createOperatorTicket({
      requesterName: newTicketName,
      requesterRole: newTicketRole,
      category: newTicketCategory,
      channel: newTicketChannel,
      contactPhone: newTicketPhone || '+994 XX XXX XX XX',
      linkedOrderLabel: newTicketOrderLabel || undefined,
      urgent: newTicketUrgent,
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
    setNewTicketOrderLabel('');
    setNewTicketUrgent(false);
    setActiveModal(null);
    bump();
    onShowToast(`${created.ticketNumber} müraciəti yaradıldı`);
  };

  const handleAssignWorker = () => {
    const targetJobId = assignJobId || openJobs[0]?.id;
    const targetWorker =
      registeredWorkers.find((w) => w.uid === assignWorkerUid) ?? registeredWorkers[0];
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
    if (activeTicket) {
      appendOperatorTicketSystemNote({
        ticketId: activeTicket.id,
        text: `Usta təyin edildi: ${targetWorker.displayName} (#${targetJob.jobNumber})`,
        actorUid,
      });
    }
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
    if (activeTicket) {
      appendOperatorTicketSystemNote({
        ticketId: activeTicket.id,
        text: `Dispetçer yönləndirməsi: Sifariş statusu → ${formatOrderStatusAz(dispatchNextStatus)}`,
        actorUid,
      });
    }
    incrementStaffHandledCount(staffAccount.id);
    setActiveModal(null);
    bump();
    onShowToast(`Sifariş statusu yeniləndi: ${formatOrderStatusAz(dispatchNextStatus)}`);
  };

  // Sidebar navigation definitions (strict RBAC isolation — NO finance or HR tabs!)
  const group1Items: Array<{
    id: OperatorNavId;
    label: string;
    icon: typeof LayoutDashboard;
    badge?: number;
    testId: string;
    helpKey: OperatorHelpKey;
    visible: boolean;
  }> = [
    {
      id: 'panel',
      label: 'Baş Panel',
      icon: LayoutDashboard,
      testId: 'operator-nav-panel',
      helpKey: 'nav_panel',
      visible: true,
    },
    {
      id: 'support_chats',
      label: 'Canlı Çatlar',
      icon: MessageSquare,
      badge: chatTickets.length,
      testId: 'staff-tab-support_chats',
      helpKey: 'nav_support_chats',
      visible: perms.viewLiveSupportChats,
    },
    {
      id: 'sip_calls',
      label: 'Zənglər & SIP Telefon',
      icon: Phone,
      badge: sipQueueCount,
      testId: 'operator-nav-sip_calls',
      helpKey: 'nav_sip_calls',
      visible: true,
    },
    {
      id: 'dispatch',
      label: 'Sifarişlər & Dispetçer',
      icon: GitFork,
      badge: activeOrdersAndJobsCount,
      testId: 'staff-tab-dispatch',
      helpKey: 'nav_dispatch',
      visible: perms.dispatchCouriersWorkers,
    },
    {
      id: 'tickets',
      label: 'Müraciətlər & Biletlər',
      icon: Ticket,
      badge: pendingTickets.length,
      testId: 'operator-nav-tickets',
      helpKey: 'nav_tickets',
      visible: true,
    },
  ];

  const group2Items: Array<{
    id: OperatorNavId;
    label: string;
    icon: typeof Wrench;
    badge?: number;
    testId: string;
    helpKey: OperatorHelpKey;
    visible: boolean;
  }> = [
    {
      id: 'worker_issues',
      label: 'Usta Problemləri',
      icon: Wrench,
      badge: workerTickets.length || undefined,
      testId: 'operator-nav-worker_issues',
      helpKey: 'nav_worker_issues',
      visible: true,
    },
    {
      id: 'customer_queries',
      label: 'Müştəri Sorğuları',
      icon: Headphones,
      badge: customerTickets.length || undefined,
      testId: 'operator-nav-customer_queries',
      helpKey: 'nav_customer_queries',
      visible: true,
    },
    {
      id: 'receipt_issues',
      label: 'Sorunlu Qaimələr',
      icon: FileWarning,
      badge: missingReceipts.length + billingTickets.length || undefined,
      testId: 'operator-nav-receipt_issues',
      helpKey: 'nav_receipt_issues',
      visible: true,
    },
    {
      id: 'disputed_orders',
      label: 'Mübahisəli Sifarişlər',
      icon: Scale,
      badge: disputes.length || undefined,
      testId: 'operator-nav-disputed_orders',
      helpKey: 'nav_disputed_orders',
      visible: true,
    },
    {
      id: 'live_map',
      label: 'Canlı Xəritə (Dispetçer)',
      icon: MapPin,
      badge: liveMapPinCount || undefined,
      testId: 'operator-nav-live_map',
      helpKey: 'nav_live_map',
      visible: true,
    },
    {
      id: 'command_hub',
      label: 'Əməliyyat Mərkəzi & Növbə',
      icon: ShieldAlert,
      badge: activeSosCount + slaDelayCount || undefined,
      testId: 'operator-nav-command_hub',
      helpKey: 'nav_command_hub',
      visible: true,
    },
    {
      id: 'daily_tasks',
      label: 'Gündəlik Tapşırıqlar',
      icon: CheckSquare,
      badge: openTasksCount || undefined,
      testId: 'operator-nav-daily_tasks',
      helpKey: 'nav_daily_tasks',
      visible: true,
    },
    {
      id: 'templates',
      label: 'Şablonlar & Sürətli Cavablar',
      icon: BookOpen,
      testId: 'operator-nav-templates',
      helpKey: 'nav_templates',
      visible: true,
    },
    {
      id: 'exchange',
      label: 'Vəzifə Mübadiləsi',
      icon: ArrowRightLeft,
      testId: 'operator-nav-exchange',
      helpKey: 'nav_templates',
      visible: true,
    },
  ];

  // Clean glassmorphic ticket card for Zone 4 Left Queue
  const renderTicketCard = (ticket: OperatorSupportTicket) => {
    const isSelected = activeTicket?.id === ticket.id;
    const lastMsgTime = ticket.messages[ticket.messages.length - 1]?.time || '—';
    return (
      <div
        key={ticket.id}
        data-testid={`operator-ticket-card-${ticket.id}`}
        onClick={() => selectTicketWithTab(ticket.id)}
        className={`rounded-xl border px-3 py-2.5 transition-all cursor-pointer space-y-1.5 ${
          isSelected
            ? 'bg-[#13293A] border-[#14B8A6] shadow-[0_0_16px_rgba(20,184,166,0.16)]'
            : 'bg-[#0D1A26] border-[#1B3548] hover:border-[#245269]'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            {ticket.channel === 'call' ? (
              <Phone className="w-3 h-3 text-[#2DD4BF] shrink-0" />
            ) : (
              <MessageSquare className="w-3 h-3 text-[#14B8A6] shrink-0" />
            )}
            <p className="text-[11.5px] font-bold text-white truncate">
              {ticket.requesterName}{' '}
              <span className="font-medium text-slate-300">
                ({formatOperatorTicketRoleAz(ticket.requesterRole)})
              </span>{' '}
              <span className="text-[#2DD4BF] font-semibold">· {ticket.ticketNumber}</span>
            </p>
          </div>
          <span
            className={`px-2 py-0.5 rounded-full text-[9px] font-extrabold shrink-0 ${ticketStatusClass(
              ticket.status
            )}`}
          >
            {formatOperatorTicketStatusAz(ticket.status)}
          </span>
        </div>

        <p className="text-[10.5px] text-slate-300 truncate">{ticket.subject}</p>

        <div className="flex items-center justify-between gap-2 pt-0.5">
          <span className="text-[9.5px] text-slate-400 truncate">
            {ticket.linkedOrderLabel ? `${ticket.linkedOrderLabel} · ` : ''}
            {lastMsgTime}
            {ticket.urgent && (
              <span className="ml-1.5 px-1.5 py-0.2 rounded bg-[#EF4444]/20 text-[#FCA5A5] font-bold">
                Təcili
              </span>
            )}
          </span>
          <div className="flex items-center gap-1 shrink-0">
            <div className="relative shrink-0">
              <button
                type="button"
                data-testid={`operator-ticket-reply-btn-${ticket.id}`}
                onClick={(e) => {
                  e.stopPropagation();
                  selectTicketWithTab(ticket.id, { openChatPanel: true });
                }}
                className="!min-w-0 !min-h-0 h-5 pl-3 pr-1.5 rounded-md bg-[#142536] hover:bg-[#1B354B] border border-[#24465E] text-slate-200 text-[8.5px] font-semibold cursor-pointer whitespace-nowrap"
              >
                Cavab Yaz
              </button>
              <OpHelp k="btn_ticket_reply" />
            </div>
            <div className="relative shrink-0">
              <button
                type="button"
                data-testid={`operator-ticket-call-btn-${ticket.id}`}
                onClick={(e) => {
                  e.stopPropagation();
                  handleStartSipCall({
                    ticket,
                    peerName: ticket.requesterName,
                    peerRole: ticket.requesterRole,
                    maskedPhone: ticket.contactPhone,
                  });
                }}
                className="!min-w-0 !min-h-0 h-5 pl-3 pr-1.5 rounded-md bg-[#0E2B33] hover:bg-[#14404C] border border-[#14B8A6]/60 text-[#2DD4BF] text-[8.5px] font-bold inline-flex items-center gap-0.5 cursor-pointer whitespace-nowrap"
              >
                <PhoneCall className="w-2.5 h-2.5" /> Zəng Et
              </button>
              <OpHelp k="btn_ticket_call" />
            </div>
            {(ticket.status === 'open' || ticket.status === 'pending') && (
              <div className="relative shrink-0">
                <button
                  type="button"
                  data-testid={`operator-ticket-accept-btn-${ticket.id}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleAcceptTicket(ticket);
                  }}
                  className="!min-w-0 !min-h-0 h-5 pl-3 pr-1.5 rounded-md bg-[#10B981] hover:bg-[#059669] text-slate-950 text-[8.5px] font-black cursor-pointer whitespace-nowrap"
                >
                  Qəbul Et
                </button>
                <OpHelp k="btn_ticket_accept" />
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  // Pure Right Chat & Communication Window (ZERO mini-map!)
  const renderActiveChatWindow = () => {
    const mergeCandidates = activeTicket
      ? tickets.filter((t) => t.id !== activeTicket.id && t.id !== 'tkt_live_support')
      : [];
    const lastIncomingMsg = activeTicket
      ? [...activeTicket.messages].reverse().find((m) => m.from === 'user')
      : undefined;
    const pendingCall = pendingDispositionCallId
      ? sipCalls.find((c) => c.id === pendingDispositionCallId && !c.disposition)
      : undefined;
    const peerOrders = activeTicket
      ? orders.filter(
          (o) =>
            o.storeName.toLowerCase().includes(activeTicket.requesterName.toLowerCase()) ||
            activeTicket.linkedOrderLabel?.includes(o.id.slice(-4))
        ).slice(0, 3)
      : [];
    const peerJobs = activeTicket
      ? jobs
          .filter(
            (j) =>
              j.employerName === activeTicket.requesterName ||
              j.employerId === activeTicket.requesterUid ||
              activeTicket.linkedOrderLabel?.includes(String(j.jobNumber))
          )
          .slice(0, 3)
      : [];

    return (
    <div className="relative rounded-2xl bg-[#101E2B] border border-[#1B3548] flex flex-col overflow-hidden min-w-0 min-h-0 flex-1 h-full">
      <OpHelp k="section_chat" className="top-1 left-1" />
      {/* Multi-Chat Parallel Tabs (up to 4) */}
      <div
        data-testid="operator-multichat-tabs"
        className="pl-5 pr-2 py-1 bg-[#08121B] border-b border-[#172C3D] flex items-center gap-1 overflow-x-auto wl-desktop-scroll shrink-0 relative"
      >
        <OpHelp k="btn_chat_multi_tabs" className="top-0.5 left-1" />
        {openChatTabIds.map((tid) => {
          const tabTicket = tickets.find((t) => t.id === tid);
          if (!tabTicket) return null;
          const active = tabTicket.id === activeTicket?.id;
          return (
            <div
              key={tid}
              className={`inline-flex items-center gap-1 px-2 h-5 rounded-md border text-[9px] font-bold shrink-0 cursor-pointer ${
                active
                  ? 'bg-[#0E2B33] border-[#14B8A6] text-[#2DD4BF]'
                  : 'bg-[#101E2B] border-[#1E3A4E] text-slate-400 hover:text-slate-200'
              }`}
              onClick={() => selectTicketWithTab(tid)}
            >
              <span className="truncate max-w-[90px]">
                {tabTicket.ticketNumber} {tabTicket.requesterName.split(' ')[0]}
              </span>
              {openChatTabIds.length > 1 && (
                <button
                  type="button"
                  aria-label="Tabı bağla"
                  onClick={(e) => {
                    e.stopPropagation();
                    const rest = openChatTabIds.filter((id) => id !== tid);
                    setOpenChatTabIds(rest);
                    if (selectedTicketId === tid && rest[0]) {
                      setSelectedTicketId(rest[0]);
                    }
                  }}
                  className="!min-w-0 !min-h-0 p-0 text-slate-400 hover:text-rose-400 cursor-pointer"
                >
                  <X className="w-2.5 h-2.5" />
                </button>
              )}
            </div>
          );
        })}
      </div>
      {/* Header */}
      <div className="pl-4 pr-3 py-2 border-b border-[#172C3D] bg-[#0E1A26] flex items-center justify-between gap-2 shrink-0 flex-wrap xl:flex-nowrap">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <div className="relative w-7 h-7 rounded-full bg-[#132C3B] border border-[#14B8A6]/60 text-[#2DD4BF] text-[10px] font-black flex items-center justify-center shrink-0">
            {activeTicket ? formatInitials(activeTicket.requesterName) : 'WL'}
            <span className="absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full bg-[#10B981] border-2 border-[#0E1A26]" />
          </div>
          <div className="min-w-0">
            <h2 className="text-[11px] font-extrabold text-white truncate">
              Aktiv Dəstək &amp; Rabitə Pəncərəsi
            </h2>
            {activeTicket ? (
              <div className="flex items-center gap-2 text-[9px] text-slate-400 truncate">
                <span className="text-[#2DD4BF] font-bold truncate">
                  {activeTicket.requesterName} ({activeTicket.ticketNumber})
                </span>
                {activeTicket.linkedOrderLabel && (
                  <span className="text-teal-300 shrink-0">{activeTicket.linkedOrderLabel}</span>
                )}
                <span className="font-mono text-slate-300 shrink-0">
                  {activeTicket.contactPhone || '+994 XX XXX XX XX'}
                </span>
              </div>
            ) : (
              <p className="text-[9px] text-slate-400">Sol növbədən müraciət seçin.</p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0 flex-wrap justify-end">
          <div className="relative shrink-0">
            <button
              type="button"
              data-testid="operator-chat-sip-call-btn"
              onClick={() => {
                if (activeCall) {
                  handleEndSipCall();
                } else if (activeTicket) {
                  handleStartSipCall({
                    ticket: activeTicket,
                    peerName: activeTicket.requesterName,
                    peerRole: activeTicket.requesterRole,
                    maskedPhone: activeTicket.contactPhone,
                  });
                } else {
                  setActiveNav('sip_calls');
                }
              }}
              className={`!min-w-0 !min-h-0 h-6 pl-3 pr-2 rounded-md border text-[9px] font-bold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                activeCall
                  ? 'bg-[#EF4444]/20 border-[#EF4444] text-rose-200'
                  : 'bg-[#0E2B33] hover:bg-[#14404C] border-[#14B8A6]/70 text-[#2DD4BF]'
              }`}
            >
              {activeCall ? <PhoneOff className="w-2.5 h-2.5" /> : <PhoneCall className="w-2.5 h-2.5" />}
              <span>{activeCall ? `Bitir (${formatDuration(callElapsedSec)})` : 'SIP Zəng Et'}</span>
            </button>
            <OpHelp k="btn_sip_call" />
          </div>

          <div className="relative shrink-0">
            <button
              type="button"
              data-testid="operator-chat-dispatch-btn"
              onClick={() => {
                if (openJobs.length > 0) {
                  setAssignJobId(openJobs[0].id);
                  setAssignWorkerUid(registeredWorkers[0]?.uid ?? '');
                  setActiveModal('assign_worker');
                } else {
                  setDispatchOrderId(orders[0]?.id ?? '');
                  setActiveModal('dispatch_modal');
                }
              }}
              className="!min-w-0 !min-h-0 h-6 pl-3 pr-2 rounded-md bg-[#142536] hover:bg-[#1B354B] border border-[#24465E] text-slate-200 text-[9px] font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <ArrowRightLeft className="w-2.5 h-2.5 text-[#F59E0B]" />
              <span>Yönləndir</span>
            </button>
            <OpHelp k="btn_chat_dispatch" />
          </div>

          {activeTicket && (
            <div className="relative shrink-0">
              <button
                type="button"
                data-testid="operator-chat-360-toggle"
                onClick={() => setShowChat360((v) => !v)}
                className={`!min-w-0 !min-h-0 h-6 pl-3 pr-2 rounded-md border text-[9px] font-bold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                  showChat360
                    ? 'bg-[#0E2B33] border-[#14B8A6] text-[#2DD4BF]'
                    : 'bg-[#142536] border-[#24465E] text-slate-200'
                }`}
              >
                <UserCircle2 className="w-2.5 h-2.5" />
                <span>360°</span>
              </button>
              <OpHelp k="btn_chat_360" />
            </div>
          )}

          {activeTicket && (
            <div className="relative shrink-0">
              <button
                type="button"
                data-testid="operator-chat-tools-toggle"
                onClick={() => setShowChatTools((v) => !v)}
                className={`!min-w-0 !min-h-0 h-6 pl-3 pr-2 rounded-md border text-[9px] font-bold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                  showChatTools
                    ? 'bg-[#2A200E] border-[#F59E0B] text-[#FCD34D]'
                    : 'bg-[#142536] border-[#24465E] text-slate-200'
                }`}
              >
                <Tag className="w-2.5 h-2.5" />
                <span>Alətlər</span>
              </button>
              <OpHelp k="btn_chat_tags" />
            </div>
          )}

          {activeTicket && (
            <div className="relative shrink-0">
              <button
                type="button"
                data-testid="operator-ticket-resolve-btn"
                onClick={() => {
                  if (activeTicket.status === 'resolved') {
                    reopenOperatorTicket({ ticketId: activeTicket.id, actorUid });
                    onShowToast('Müraciət yenidən açıldı');
                  } else {
                    resolveOperatorTicket({ ticketId: activeTicket.id, actorUid });
                    onShowToast('Problem həll edildi kimi bağlandı');
                  }
                  bump();
                }}
                className={`!min-w-0 !min-h-0 h-6 pl-3 pr-2 rounded-md border text-[9px] font-bold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                  activeTicket.status === 'resolved'
                    ? 'bg-[#2A200E] border-[#F59E0B]/70 text-amber-200'
                    : 'bg-[#0B2E26] hover:bg-[#103D33] border-[#10B981]/70 text-[#34D399]'
                }`}
              >
                <CheckCircle2 className="w-2.5 h-2.5" />
                <span>{activeTicket.status === 'resolved' ? 'Yenidən Aç' : 'Həll Et'}</span>
              </button>
              <OpHelp k="btn_resolve_ticket" />
            </div>
          )}
        </div>
      </div>

      {/* Inline Active SIP Call Bar (only shown during live call) */}
      {activeCall && (
        <div className="px-3.5 py-1.5 bg-[#0D2F2C] border-b border-[#14B8A6]/50 flex items-center justify-between gap-2 text-[10px] shrink-0">
          <div className="flex items-center gap-2 text-[#2DD4BF] font-bold min-w-0">
            <span className="w-2 h-2 rounded-full bg-[#10B981] animate-pulse shrink-0" />
            <span className="truncate">
              Canlı SIP Zəng: {activeCall.peerName} ({activeCall.maskedPhone}) ·{' '}
              <span className="tabular-nums text-white">{formatDuration(callElapsedSec)}</span>
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <div className="relative shrink-0">
              <button
                type="button"
                onClick={() => setCallMuted((m) => !m)}
                className="!min-w-0 !min-h-0 h-5 pl-3 pr-2 rounded bg-[#13293A] border border-[#1B3548] text-slate-200 text-[8.5px] font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                {callMuted ? <MicOff className="w-2.5 h-2.5 text-rose-400" /> : <Mic className="w-2.5 h-2.5 text-emerald-400" />}
                {callMuted ? 'Səssiz' : 'Mikrofon'}
              </button>
              <OpHelp k="btn_call_mute" />
            </div>
            <div className="relative shrink-0">
              <button
                type="button"
                onClick={handleEndSipCall}
                className="!min-w-0 !min-h-0 h-5 pl-3 pr-2 rounded bg-[#EF4444] text-white text-[8.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <PhoneOff className="w-2.5 h-2.5" /> Bitir
              </button>
              <OpHelp k="btn_call_end" />
            </div>
          </div>
        </div>
      )}

      {/* Post-Call SIP Disposition Bar */}
      {pendingCall && !activeCall && (
        <div
          data-testid="operator-sip-disposition-bar"
          className="relative px-3.5 pl-5 py-1.5 bg-[#102536] border-b border-[#14B8A6]/40 flex flex-wrap items-center justify-between gap-2 text-[9.5px] shrink-0"
        >
          <OpHelp k="btn_call_disposition" className="top-1 left-1" />
          <span className="font-bold text-[#2DD4BF]">
            Zəng nəticəsi ({pendingCall.peerName}):
          </span>
          <div className="flex flex-wrap items-center gap-1">
            {(
              [
                { id: 'resolved', label: 'Həll olundu', cls: 'bg-[#0B2E26] border-[#10B981] text-[#34D399]' },
                { id: 'no_answer', label: 'Cavab vermədi', cls: 'bg-[#2A200E] border-[#F59E0B] text-[#FCD34D]' },
                { id: 'callback_scheduled', label: '10 dəq geri zəng', cls: 'bg-[#0E2B33] border-[#14B8A6] text-[#2DD4BF]' },
                { id: 'escalated', label: 'Eskalasiya', cls: 'bg-[#2A1519] border-[#EF4444] text-[#FCA5A5]' },
              ] as Array<{ id: OperatorCallDisposition; label: string; cls: string }>
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                data-testid={`operator-call-disposition-${opt.id}`}
                onClick={() => {
                  setOperatorCallDisposition({
                    callId: pendingCall.id,
                    disposition: opt.id,
                    callbackMinutes: opt.id === 'callback_scheduled' ? 10 : undefined,
                    actorUid,
                  });
                  if (opt.id === 'callback_scheduled') {
                    scheduleOperatorCallback({
                      peerName: pendingCall.peerName,
                      maskedPhone: pendingCall.maskedPhone,
                      ticketId: pendingCall.ticketId,
                      delayMinutes: 10,
                      note: 'SIP cavab sonrası geri zəng',
                      actorUid,
                    });
                  }
                  setPendingDispositionCallId(null);
                  bump();
                  onShowToast(`Zəng nəticəsi saxlanıldı: ${opt.label}`);
                }}
                className={`!min-w-0 !min-h-0 h-5 px-2 rounded border font-bold cursor-pointer ${opt.cls}`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Collapsible 360° Quick Card */}
      {showChat360 && activeTicket && (
        <div
          data-testid="operator-chat-360-card"
          className="px-3.5 py-2 bg-[#0D1A26] border-b border-[#1B3548] grid grid-cols-1 md:grid-cols-3 gap-2 text-[9.5px] shrink-0"
        >
          <div>
            <p className="font-bold text-[#2DD4BF]">{activeTicket.requesterName}</p>
            <p className="text-slate-300">
              Rol: {formatOperatorTicketRoleAz(activeTicket.requesterRole)} · {activeTicket.contactPhone || '+994 XX XXX XX XX'}
            </p>
            <p className="text-slate-400">
              Əvvəlki müraciət: {tickets.filter((t) => t.requesterName === activeTicket.requesterName).length}
            </p>
          </div>
          <div>
            <p className="font-bold text-slate-200">Son Elanlar / Sifarişlər</p>
            {peerJobs.length === 0 && peerOrders.length === 0 ? (
              <p className="text-slate-400">Əlaqəli sifariş tapılmadı</p>
            ) : (
              <div className="space-y-0.5 text-slate-300">
                {peerJobs.map((j) => (
                  <p key={j.id} className="truncate">#{j.jobNumber} · {j.title} ({formatJobStatusAz(j.status)})</p>
                ))}
                {peerOrders.map((o) => (
                  <p key={o.id} className="truncate">Market: {o.storeName} ({formatOrderStatusAz(o.status)})</p>
                ))}
              </div>
            )}
          </div>
          <div>
            <p className="font-bold text-slate-200">Təhvil &amp; Etiketlər</p>
            <p className="text-slate-300">
              Aktiv elan/PIN: {peerJobs.some((j) => j.status === 'assigned') ? 'Doğrulama aktiv' : 'Standart'}
            </p>
            <p className="text-amber-300 truncate">
              {(activeTicket.tags ?? []).length > 0
                ? (activeTicket.tags ?? []).join(' ')
                : 'Etiket əlavə edilməyib'}
            </p>
          </div>
        </div>
      )}

      {/* Collapsible Tags + Transfer + Merge + Translate Bar */}
      {showChatTools && activeTicket && (
        <div
          data-testid="operator-chat-tag-bar"
          className="px-3 py-1.5 bg-[#0A1520] border-b border-[#1B3548] flex flex-wrap items-center gap-1.5 text-[9.5px] shrink-0"
        >
          {OPERATOR_TICKET_TAG_PRESETS.map((tg) => {
            const active = (activeTicket.tags ?? []).includes(tg);
            return (
              <button
                key={tg}
                type="button"
                data-testid={`operator-tag-btn-${tg}`}
                onClick={() => {
                  toggleOperatorTicketTag(activeTicket.id, tg, actorUid);
                  bump();
                }}
                className={`!min-w-0 !min-h-0 h-5 px-2 rounded-full border font-bold cursor-pointer ${
                  active
                    ? 'bg-[#0E2B33] border-[#14B8A6] text-[#2DD4BF]'
                    : 'bg-[#101E2B] border-[#1E3A4E] text-slate-400'
                }`}
              >
                {tg}
              </button>
            );
          })}

          <div className="relative">
            <select
              data-testid="operator-chat-transfer-select"
              defaultValue=""
              onChange={(e) => {
                const targetId = e.target.value;
                if (!targetId) return;
                const op = operatorStaffAccounts.find((s) => s.id === targetId);
                if (op) {
                  transferOperatorTicket({
                    ticketId: activeTicket.id,
                    targetOperatorId: op.id,
                    targetOperatorName: op.fullName,
                    actorUid,
                  });
                  bump();
                  onShowToast(`Bilet ötürüldü: ${op.fullName}`);
                }
                e.target.value = '';
              }}
              className="h-5 pl-3.5 pr-1.5 rounded bg-[#101E2B] border border-[#1E3A4E] text-[9px] text-slate-200"
            >
              <option value="">Operatora ötür...</option>
              {operatorStaffAccounts.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.fullName}
                </option>
              ))}
              <option value="op_shift_lead">Növbə Rəhbəri</option>
            </select>
            <OpHelp k="btn_chat_transfer" className="-top-0.5 left-0.5" />
          </div>

          {mergeCandidates.length > 0 && (
            <div className="relative">
              <button
                type="button"
                data-testid="operator-chat-merge-btn"
                onClick={() => {
                  const sec = mergeCandidates[0];
                  mergeOperatorTickets({
                    primaryTicketId: activeTicket.id,
                    secondaryTicketId: sec.id,
                    actorUid,
                  });
                  setOpenChatTabIds((prev) => prev.filter((id) => id !== sec.id));
                  bump();
                  onShowToast(`${sec.ticketNumber} bu biletə birləşdirildi`);
                }}
                className="!min-w-0 !min-h-0 h-5 pl-3.5 pr-2 rounded bg-[#2A200E] border border-[#F59E0B]/60 text-[#FCD34D] text-[9px] font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <GitMerge className="w-2.5 h-2.5" /> Birləşdir ({mergeCandidates[0].ticketNumber})
              </button>
              <OpHelp k="btn_chat_merge" className="-top-0.5 left-0.5" />
            </div>
          )}

          <div className="relative inline-flex items-center gap-1 ml-auto">
            <select
              value={translateTargetLang}
              onChange={(e) => setTranslateTargetLang(e.target.value as LanguageCode)}
              className="h-5 px-1 rounded bg-[#101E2B] border border-[#1E3A4E] text-[9px] text-slate-200"
            >
              <option value="az">AZ</option>
              <option value="tr">TR</option>
              <option value="ru">RU</option>
              <option value="en">EN</option>
            </select>
            <button
              type="button"
              data-testid="operator-chat-translate-btn"
              onClick={() => {
                const source = chatDraft.trim() || lastIncomingMsg?.text || '';
                if (!source) return;
                const trText = translateOperatorText(source, translateTargetLang);
                setTranslatedPreview(trText);
                onShowToast(`Tərcümə hazırdır (${translateTargetLang.toUpperCase()})`);
              }}
              className="!min-w-0 !min-h-0 h-5 pl-3.5 pr-2 rounded bg-[#0E2B33] border border-[#14B8A6] text-[#2DD4BF] text-[9px] font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <Languages className="w-2.5 h-2.5" /> Tərcümə et
            </button>
            <OpHelp k="btn_chat_translate" className="-top-0.5 left-0.5" />
          </div>
        </div>
      )}

      {translatedPreview && (
        <div
          data-testid="operator-chat-translated-preview"
          className="px-3 py-1 bg-[#0E2B33]/70 border-b border-[#14B8A6]/40 flex items-center justify-between gap-2 text-[10px] text-[#5EEAD4] shrink-0"
        >
          <span className="truncate">{translatedPreview}</span>
          <button
            type="button"
            onClick={() => setTranslatedPreview('')}
            className="!min-w-0 !min-h-0 text-slate-300 hover:text-white cursor-pointer"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      )}

      {/* Pure Chat Message Thread (mouse wheel + automatic edge scrollbars) */}
      <div
        data-testid="operator-chat-scroll-area"
        className="flex-1 overflow-auto p-3.5 min-h-[260px] wl-desktop-scroll bg-[#0B1622]/70"
      >
        <div className="space-y-2.5 min-w-[420px]">
          {!activeTicket ? (
            <p className="text-xs text-slate-400 text-center py-8">
              Söhbəti açmaq üçün sol növbədən müraciət seçin.
            </p>
          ) : activeTicket.messages.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-8">
              Hələ mesaj yoxdur. İlk cavabı aşağıdan göndərin.
            </p>
          ) : (
            activeTicket.messages.map((msg) => {
              if (msg.from === 'system') {
                return (
                  <div key={msg.id} className="flex justify-center">
                    <div className="px-3 py-1 rounded-full bg-[#0E2B33] border border-[#14B8A6]/40 text-[#5EEAD4] text-[10px] font-semibold inline-flex items-center gap-1.5">
                      <Clock className="w-3 h-3 shrink-0" />
                      <span>{msg.text}</span>
                      <span className="text-teal-300/60 tabular-nums">{msg.time}</span>
                    </div>
                  </div>
                );
              }
              const isOp = msg.from === 'operator';
              const displayText = isOp ? stripRedundantOperatorPrefix(msg.text) : msg.text;
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isOp ? 'items-end' : 'items-start'} gap-0.5`}
                >
                  <div
                    className={`max-w-[82%] rounded-xl px-3 py-2 text-[11.5px] leading-relaxed border ${
                      isOp
                        ? 'bg-[#12323D] border-[#14B8A6]/40 text-slate-100 rounded-br-sm'
                        : 'bg-[#142230] border-[#213B50] text-slate-100 rounded-bl-sm'
                    }`}
                  >
                    {displayText}
                  </div>
                  <span className="text-[9px] text-slate-500 px-1 tabular-nums">{msg.time}</span>
                </div>
              );
            })
          )}
          {/* Operator-only Yellow Internal Whisper Notes (never sent to client) */}
          {(activeTicket?.internalNotes ?? []).map((note) => (
            <div
              key={note.id}
              data-testid={`operator-internal-note-${note.id}`}
              className="rounded-xl bg-[#2A200E] border border-[#F59E0B]/70 px-3 py-2 text-[10.5px] text-amber-100 space-y-0.5"
            >
              <p className="text-[9px] font-black text-[#FCD34D] uppercase tracking-wider inline-flex items-center gap-1">
                <StickyNote className="w-2.5 h-2.5" /> Daxili Qeyd · Yalnız operatorlar görür · {note.authorName} ({note.time})
              </p>
              <p>{note.text}</p>
            </div>
          ))}
          {/* Ticket Photo Proof Attachments */}
          {(activeTicket?.attachments ?? []).length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {(activeTicket?.attachments ?? []).map((att) => (
                <div
                  key={att.id}
                  className="rounded-lg bg-[#101E2B] border border-[#1B3548] p-1 flex items-center gap-1.5"
                >
                  <img
                    src={att.dataUrl}
                    alt={att.label}
                    className="w-10 h-10 object-cover rounded"
                  />
                  <span className="text-[9px] text-slate-300 max-w-[90px] truncate">{att.label}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Compact Quick Replies + Composer Footer */}
      {perms.replySupportChats && (
        <div className="px-3 py-1.5 border-t border-[#172C3D] bg-[#0D1A26] space-y-1.5 shrink-0">
          {showTemplatesBar && (
            <div className="flex flex-wrap gap-1.5 pb-1">
              {templates.map((tItem) => (
                <div key={tItem.id} className="relative shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setChatDraft(tItem.body);
                      setShowTemplatesBar(false);
                      chatInputRef.current?.focus();
                    }}
                    className="!min-w-0 !min-h-0 h-5 pl-3 pr-2 rounded-md bg-[#0E2B33] border border-[#14B8A6]/40 text-[#5EEAD4] text-[9px] font-semibold cursor-pointer text-left"
                  >
                    {tItem.title}
                  </button>
                  <OpHelp k="btn_template_insert" />
                </div>
              ))}
            </div>
          )}

          <div className="flex items-center gap-1.5">
            <div className="relative shrink-0">
              <button
                type="button"
                onClick={() => setShowTemplatesBar((v) => !v)}
                className={`!min-w-0 !min-h-0 h-7 pl-3 pr-2 rounded-lg border text-[9px] font-bold inline-flex items-center gap-1 cursor-pointer shrink-0 ${
                  showTemplatesBar
                    ? 'bg-[#0E2B33] border-[#14B8A6] text-[#2DD4BF]'
                    : 'bg-[#101E2B] border-[#1E3A4E] text-slate-300 hover:text-white'
                }`}
              >
                <BookOpen className="w-2.5 h-2.5" />
                <span className="hidden sm:inline">Hazır Cavablar</span>
              </button>
              <OpHelp k="btn_quick_replies" />
            </div>

            <div className="relative shrink-0">
              <button
                type="button"
                data-testid="operator-internal-note-toggle"
                onClick={() => setIsInternalNoteMode((v) => !v)}
                className={`!min-w-0 !min-h-0 h-7 pl-3 pr-2 rounded-lg border text-[9px] font-bold inline-flex items-center gap-1 cursor-pointer shrink-0 ${
                  isInternalNoteMode
                    ? 'bg-[#2A200E] border-[#F59E0B] text-[#FCD34D]'
                    : 'bg-[#101E2B] border-[#1E3A4E] text-slate-300 hover:text-white'
                }`}
              >
                <StickyNote className="w-2.5 h-2.5" />
                <span className="hidden sm:inline">Daxili Qeyd</span>
              </button>
              <OpHelp k="btn_chat_internal_note" />
            </div>

            <div
              className={`flex-1 min-w-0 flex items-center gap-1 rounded-lg px-2 h-7 border ${
                isInternalNoteMode
                  ? 'bg-[#2A200E]/60 border-[#F59E0B]'
                  : 'bg-[#08121B] border-[#1E3A4E]'
              }`}
            >
              <input
                ref={chatInputRef}
                type="text"
                data-testid="staff-support-reply-input"
                value={chatDraft}
                onChange={(e) => setChatDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && (!e.shiftKey || e.ctrlKey || e.metaKey)) {
                    e.preventDefault();
                    handleSendChat();
                  }
                }}
                placeholder={
                  isInternalNoteMode
                    ? 'Daxili gizli qeyd yazın (yalnız heyət görür)...'
                    : 'Mesajınızı daxil edin... (Ctrl+Enter)'
                }
                className="flex-1 min-w-0 h-6 bg-transparent text-[11px] text-slate-100 placeholder:text-slate-500 outline-none"
              />
              <input
                ref={photoInputRef}
                type="file"
                accept="image/*"
                data-testid="operator-chat-photo-input"
                className="hidden"
                onChange={(e) => {
                  handlePhotoProofChange(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
              <div className="relative shrink-0">
                <button
                  type="button"
                  onClick={() => photoInputRef.current?.click()}
                  title="Şəkil sübutu əlavə et"
                  aria-label="Şəkil sübutu əlavə et"
                  className="!min-w-0 !min-h-0 w-5 h-5 pl-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white inline-flex items-center justify-center cursor-pointer shrink-0"
                >
                  <Camera className="w-2.5 h-2.5" />
                </button>
                <OpHelp k="btn_chat_attach_photo" />
              </div>
              <div className="relative shrink-0">
                <button
                  type="button"
                  onClick={() => handleFormatWrap('**')}
                  title="Qalın mətn"
                  aria-label="Qalın mətn"
                  className="!min-w-0 !min-h-0 w-5 h-5 pl-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white inline-flex items-center justify-center cursor-pointer shrink-0"
                >
                  <Bold className="w-2.5 h-2.5" />
                </button>
                <OpHelp k="btn_format_bold" />
              </div>
              <div className="relative shrink-0">
                <button
                  type="button"
                  onClick={() => handleFormatWrap('*')}
                  title="Kursiv mətn"
                  aria-label="Kursiv mətn"
                  className="!min-w-0 !min-h-0 w-5 h-5 pl-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white inline-flex items-center justify-center cursor-pointer shrink-0"
                >
                  <Italic className="w-2.5 h-2.5" />
                </button>
                <OpHelp k="btn_format_italic" />
              </div>
              <div className="relative shrink-0">
                <button
                  type="button"
                  onClick={() => setShowTemplatesBar((v) => !v)}
                  title="Şablon əlavə et"
                  aria-label="Şablon əlavə et"
                  className="!min-w-0 !min-h-0 w-5 h-5 pl-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white inline-flex items-center justify-center cursor-pointer shrink-0"
                >
                  <Paperclip className="w-2.5 h-2.5" />
                </button>
                <OpHelp k="btn_attach_template" />
              </div>
            </div>

            <div className="relative shrink-0">
              <button
                type="button"
                data-testid="staff-support-reply-btn"
                onClick={handleSendChat}
                className={`!min-w-0 !min-h-0 h-7 pl-3 pr-3 rounded-lg text-slate-950 text-[10px] font-black cursor-pointer shrink-0 inline-flex items-center gap-1 ${
                  isInternalNoteMode
                    ? 'bg-[#F59E0B] hover:bg-[#D97706]'
                    : 'bg-[#10B981] hover:bg-[#059669] shadow-[0_0_12px_rgba(16,185,129,0.28)]'
                }`}
              >
                <Send className="w-3 h-3" />
                <span>{isInternalNoteMode ? 'Qeyd Saxla' : 'Göndər'}</span>
              </button>
              <OpHelp k="btn_send_chat" />
            </div>
          </div>
        </div>
      )}
    </div>
    );
  };

  return (
    <div
      data-testid="staff-role-portal"
      data-staff-role={staffAccount.roleId}
      data-op-theme={opPrefs.themeId}
      data-op-density={opPrefs.density}
      className="wl-admin-cockpit wl-operator-panel min-h-screen md:h-screen md:overflow-hidden w-full bg-[#0A131C] text-slate-100 flex flex-col md:flex-row font-sans"
    >
      {/* ZONE 1: LEFT SIDEBAR (~18% fixed width, full height) */}
      <aside
        data-testid="staff-portal-tabs"
        aria-label="Operator naviqasiya menyusu"
        className="w-full md:w-[238px] xl:w-[18%] xl:min-w-[244px] xl:max-w-[280px] shrink-0 bg-[#0B1520] border-b md:border-b-0 md:border-r border-[#172C3D] flex flex-col md:h-full justify-between"
      >
        {/* Top-left WL Brand Badge */}
        <div className="h-[58px] px-3.5 border-b border-[#162939] flex items-center gap-2.5 shrink-0">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#14B8A6] to-[#0D9488] text-slate-950 font-black text-sm flex items-center justify-center shadow-[0_0_16px_rgba(20,184,166,0.3)] shrink-0">
            WL
          </div>
          <div className="min-w-0 leading-tight">
            <p className="text-[14px] font-extrabold text-white tracking-tight truncate">
              WorkLife
            </p>
            <p className="text-[9px] font-extrabold tracking-[0.14em] text-[#2DD4BF] uppercase truncate">
              OPERATOR PANELİ
            </p>
          </div>
        </div>

        {/* Profile Card */}
        <div className="hidden md:block px-2.5 pt-2.5 shrink-0">
          <div className="relative rounded-xl bg-[#101E2B] border border-[#1B3548] p-2.5 pl-4 flex items-center gap-2.5">
            <OpHelp k="sidebar_profile" className="top-1 left-1" />
            <div className="relative w-10 h-10 rounded-full bg-gradient-to-br from-[#164E63] to-[#0F766E] border border-[#2DD4BF]/50 text-white text-xs font-black flex items-center justify-center shrink-0">
              {formatInitials(staffAccount.fullName)}
              <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#10B981] border-2 border-[#101E2B]" />
            </div>
            <div className="min-w-0 space-y-0.5">
              <p className="text-[11.5px] font-extrabold text-white truncate">
                {staffAccount.fullName}
              </p>
              <p className="text-[10px] text-slate-400 font-mono truncate">
                ({staffAccount.login})
              </p>
              <span className="inline-block px-1.5 py-0.5 rounded bg-[#0A141F] border border-[#1E3A4E] text-[8.5px] font-semibold text-slate-300">
                Növbə: {shiftLabel}
              </span>
              <p className="text-[9.5px] font-bold text-[#34D399] inline-flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-[#10B981]" />
                Canlı · Onlayn
              </p>
            </div>
          </div>
        </div>

        {/* Two Grouped Navigation Lists */}
        <div className="flex md:flex-col overflow-x-auto md:overflow-y-auto wl-desktop-scroll px-2.5 py-2 gap-1.5 md:gap-2 flex-1 min-w-0">
          {/* Group 1 Header */}
          <p className="hidden md:block px-2 pt-1 text-[9px] font-extrabold tracking-[0.12em] text-slate-500 uppercase">
            ƏSAS / ƏMƏLİYYATLAR
          </p>
          <div className="flex md:flex-col gap-1 shrink-0">
            {group1Items
              .filter((item) => item.visible)
              .map((item) => {
                const Icon = item.icon;
                const isActive = activeNav === item.id;
                return (
                  <div key={item.id} className="relative shrink-0">
                    <button
                      type="button"
                      data-testid={item.testId}
                      onClick={() => setActiveNav(item.id)}
                      className={`w-full !min-w-0 h-8 md:h-[30px] pl-4 pr-2 rounded-lg flex items-center justify-between gap-1.5 text-left transition-all cursor-pointer border whitespace-nowrap ${
                        isActive
                          ? 'border-[#14B8A6] bg-[#0E2B33] text-[#2DD4BF] shadow-[0_0_12px_rgba(20,184,166,0.18)]'
                          : 'border-transparent hover:bg-[#101E2B] text-slate-300 hover:text-white'
                      }`}
                    >
                      <span className="inline-flex items-center gap-1.5 min-w-0">
                        <Icon className="w-3.5 h-3.5 shrink-0" />
                        <span className="text-[10.5px] font-semibold truncate">{item.label}</span>
                      </span>
                      {typeof item.badge === 'number' && (
                        <span
                          className={`px-1.5 py-0.2 rounded-full text-[9px] font-extrabold tabular-nums shrink-0 ${
                            isActive
                              ? 'bg-[#14B8A6]/25 text-[#5EEAD4]'
                              : 'bg-[#152838] text-slate-300'
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </button>
                    <OpHelp k={item.helpKey} className="top-0.5 left-1" />
                  </div>
                );
              })}
          </div>

          {/* Group 2 Header */}
          <p className="hidden md:block px-2 pt-1.5 text-[9px] font-extrabold tracking-[0.12em] text-slate-500 uppercase">
            SƏLAHİYYƏT MODULLARI (DƏSTƏK)
          </p>
          <div className="flex md:flex-col gap-1 shrink-0">
            {group2Items
              .filter((item) => item.visible)
              .map((item) => {
                const Icon = item.icon;
                const isActive = activeNav === item.id;
                return (
                  <div key={item.id} className="relative shrink-0">
                    <button
                      type="button"
                      data-testid={item.testId}
                      onClick={() => setActiveNav(item.id)}
                      className={`w-full !min-w-0 h-8 md:h-[28px] pl-4 pr-2 rounded-lg flex items-center justify-between gap-1.5 text-left transition-all cursor-pointer border whitespace-nowrap ${
                        isActive
                          ? 'border-[#14B8A6] bg-[#0E2B33] text-[#2DD4BF] shadow-[0_0_12px_rgba(20,184,166,0.18)]'
                          : 'border-transparent hover:bg-[#101E2B] text-slate-300 hover:text-white'
                      }`}
                    >
                      <span className="inline-flex items-center gap-1.5 min-w-0">
                        <Icon className="w-3.5 h-3.5 shrink-0" />
                        <span className="text-[10.5px] font-semibold truncate">{item.label}</span>
                      </span>
                      {typeof item.badge === 'number' && (
                        <span className="px-1.5 py-0.2 rounded-full bg-[#152838] text-slate-300 text-[9px] font-bold tabular-nums shrink-0">
                          {item.badge}
                        </span>
                      )}
                    </button>
                    <OpHelp k={item.helpKey} className="top-0.5 left-1" />
                  </div>
                );
              })}
          </div>
        </div>

        {/* Bottom Pinned Items: Ayarlar & Profil + Çıxış */}
        <div className="hidden md:block px-2.5 py-2 border-t border-[#162939] space-y-1 shrink-0">
          <div className="relative">
            <button
              type="button"
              data-testid="staff-tab-profile"
              onClick={() => setActiveNav('profile')}
              className={`w-full !min-w-0 h-8 pl-4 pr-2 rounded-lg flex items-center gap-2 text-[10.5px] font-semibold cursor-pointer border transition-colors ${
                activeNav === 'profile'
                  ? 'border-[#14B8A6] bg-[#0E2B33] text-[#2DD4BF]'
                  : 'border-transparent hover:bg-[#101E2B] text-slate-300 hover:text-white'
              }`}
            >
              <Settings className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Ayarlar &amp; Profil</span>
            </button>
            <OpHelp k="nav_profile" className="top-0.5 left-1" />
          </div>

          {onSignOut && !isPreviewMode && (
            <div className="relative">
              <button
                type="button"
                data-testid="staff-portal-signout-btn"
                onClick={onSignOut}
                className="w-full !min-w-0 h-8 pl-4 pr-2 rounded-lg flex items-center gap-2 text-[10.5px] font-semibold border border-transparent hover:border-[#EF4444]/50 hover:bg-[#2A121B]/70 text-slate-300 hover:text-rose-200 cursor-pointer transition-colors"
              >
                <LogOut className="w-3.5 h-3.5 shrink-0" />
                <span>Çıxış</span>
              </button>
              <OpHelp k="nav_signout" className="top-0.5 left-1" />
            </div>
          )}
        </div>
      </aside>

      {/* RIGHT WORKSPACE (~82% width) */}
      <div className="flex-1 min-w-0 min-h-0 flex flex-col overflow-hidden bg-[#0A131C]">
        {/* ZONE 2: TOP HEADER BAR */}
        <header className="min-h-[58px] shrink-0 bg-[#0B1520] border-b border-[#172C3D] px-4 py-2 flex flex-wrap items-center justify-between gap-2.5">
          {/* Left: Breadcrumb + Title + Live Badge */}
          <div className="min-w-0">
            <button
              type="button"
              onClick={() => setActiveNav('panel')}
              className="!min-w-0 !min-h-0 flex items-center gap-1 text-[9.5px] text-slate-400 hover:text-[#2DD4BF] cursor-pointer"
            >
              <span>Baş səhifə</span>
              <ChevronRight className="w-2.5 h-2.5" />
              <span className="text-slate-300">Operator &amp; Dispetçer Paneli</span>
            </button>
            <div className="flex flex-wrap items-center gap-2 mt-0.5">
              <h1 className="text-[13.5px] sm:text-[14.5px] font-black tracking-wide text-white uppercase leading-none">
                OPERATOR &amp; DİSPETÇER PANELİ
              </h1>
              <span className="px-2 py-0.5 rounded-full bg-[#0B2E26] border border-[#10B981]/60 text-[#34D399] text-[8.5px] font-extrabold tracking-wider uppercase inline-flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-[#10B981]" />
                CANLI · ONLAYN
              </span>
            </div>
          </div>

          {/* Center: Global Search Bar */}
          <div className="relative flex-1 min-w-[200px] max-w-[350px]">
            <OpHelp k="header_search" className="top-0.5 left-1.5" />
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              ref={searchInputRef}
              type="text"
              data-testid="operator-global-search"
              value={globalSearch}
              onChange={(e) => setGlobalSearch(e.target.value)}
              placeholder="Axtar... (Ctrl+K)"
              className="w-full h-8 pl-9 pr-3 rounded-full bg-[#08121B] border border-[#1E3A4E] focus:border-[#14B8A6] text-[11px] text-slate-100 placeholder:text-slate-500 outline-none"
            />
          </div>

          {/* Right: Clock/Shift + Urgent Pill + Yenilə + SIP Status Pill */}
          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            <div className="hidden xl:block text-right leading-tight pr-1">
              <p className="text-[10.5px] font-bold text-slate-200 tabular-nums">{clockLabel}</p>
              <p className="text-[9px] text-slate-400">Növbə: {shiftLabel}</p>
            </div>

            {activeSosCount > 0 && (
              <div className="relative shrink-0">
                <button
                  type="button"
                  data-testid="operator-header-sos-pill"
                  onClick={() => {
                    setCommandHubInitialTab('safety');
                    setActiveNav('command_hub');
                  }}
                  className="!min-w-0 h-8 pl-4 pr-2.5 rounded-full bg-[#EF4444] text-white text-[10px] font-black inline-flex items-center gap-1 cursor-pointer animate-pulse"
                >
                  <AlertOctagon className="w-3 h-3" />
                  <span>SOS: {activeSosCount}</span>
                </button>
                <OpHelp k="btn_sos_trigger" className="top-0.5 left-1.5" />
              </div>
            )}

            <div className="relative shrink-0">
              <span
                data-testid="operator-sla-badge"
                className={`h-8 pl-4 pr-2.5 rounded-full border text-[10px] font-extrabold inline-flex items-center gap-1 tabular-nums ${
                  urgentTotalCount >= 5
                    ? 'bg-[#2A1519] border-[#EF4444]/70 text-[#FCA5A5]'
                    : urgentTotalCount >= 2
                      ? 'bg-[#2A200E] border-[#F59E0B]/70 text-[#FCD34D]'
                      : 'bg-[#0B2E26] border-[#10B981]/70 text-[#34D399]'
                }`}
              >
                SLA: {urgentTotalCount >= 5 ? 'Kritik' : urgentTotalCount >= 2 ? 'Diqqət' : 'Optimal'}
              </span>
              <AdminCornerHelp k="pro_operator_sla" className="top-0.5 left-1" />
            </div>

            <div className="relative shrink-0">
              <button
                type="button"
                onClick={() => {
                  setOnlyUrgentDispatch(true);
                  setActiveNav('dispatch');
                }}
                className="!min-w-0 h-8 pl-4 pr-2.5 rounded-full bg-[#2A1519] hover:bg-[#3A1C21] border border-[#EF4444]/60 text-[#FCA5A5] text-[10px] font-extrabold inline-flex items-center gap-1 cursor-pointer tabular-nums"
              >
                <AlertTriangle className="w-3 h-3 text-[#EF4444]" />
                <span>Təcili: {urgentTotalCount}</span>
              </button>
              <OpHelp k="header_urgent" className="top-0.5 left-1.5" />
            </div>

            <div className="relative shrink-0">
              <button
                type="button"
                data-testid="staff-portal-refresh-btn"
                onClick={handleRefreshAll}
                className="!min-w-0 h-8 pl-4 pr-2.5 rounded-lg bg-[#101E2B] hover:bg-[#172C3D] border border-[#1E3A4E] text-slate-200 text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Yenilə</span>
              </button>
              <OpHelp k="header_refresh" className="top-0.5 left-1" />
            </div>

            <div className="relative shrink-0">
              <button
                type="button"
                data-testid="operator-sip-status-pill"
                onClick={() => {
                  setSipOnline((prev) => !prev);
                  onShowToast(
                    sipOnline ? 'SIP səsli zəng fasiləyə qoyuldu' : 'SIP səsli zəng aktivləşdirildi'
                  );
                }}
                className={`!min-w-0 h-8 pl-4 pr-2.5 rounded-full border text-[10px] font-extrabold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                  sipOnline
                    ? 'bg-[#0B2E26] border-[#10B981]/60 text-[#34D399]'
                    : 'bg-[#2A200E] border-[#F59E0B]/60 text-amber-300'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    sipOnline ? 'bg-[#10B981]' : 'bg-[#F59E0B]'
                  }`}
                />
                <span>Səsli Zəng: {sipOnline ? 'Aktiv' : 'Fasilə'}</span>
              </button>
              <OpHelp k="header_sip_status" className="top-0.5 left-1.5" />
            </div>

            {onSignOut && !isPreviewMode && (
              <button
                type="button"
                onClick={onSignOut}
                aria-label="Çıxış"
                className="md:hidden !min-w-0 h-8 px-2 rounded-lg bg-[#2A121B] border border-[#EF4444]/60 text-rose-200 cursor-pointer inline-flex items-center"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            )}

            {(onClose || isPreviewMode) && (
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
            )}
          </div>
        </header>

        {/* WORKSPACE INNER BODY (automatic edge scrollbars when content overflows) */}
        <div
          data-testid="operator-workspace-scroll-area"
          className="flex-1 min-h-0 overflow-auto wl-desktop-scroll p-3 flex flex-col gap-3 pb-6"
        >
          {/* ZONE 3: KPI METRIC STRIP (4 equal cards) */}
          {perms.viewOverviewKpis && (
            <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 shrink-0">
              <div className="relative">
                <OpHelp k="kpi_calls" className="top-1 left-1.5" />
                <button
                  type="button"
                  data-testid="operator-kpi-calls"
                  onClick={() => setActiveNav('sip_calls')}
                  className="w-full h-full rounded-2xl bg-[#101E2B] border border-[#1B3548] hover:border-[#14B8A6]/70 pl-4 pr-3.5 py-2.5 text-left transition-all cursor-pointer flex flex-col justify-between"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10.5px] font-semibold text-slate-300 truncate">
                      Gələn Zənglər (SIP)
                    </span>
                    <span className="w-7 h-7 rounded-lg bg-[#0E2B33] border border-[#14B8A6]/40 text-[#2DD4BF] inline-flex items-center justify-center shrink-0">
                      <Phone className="w-3.5 h-3.5" />
                    </span>
                  </div>
                  <p className="text-[26px] font-extrabold tracking-tight tabular-nums text-[#2DD4BF] leading-none mt-1">
                    {sipCalls.length}
                  </p>
                  <p className="text-[9.5px] text-slate-400 mt-1 truncate">
                    Növbədə: {sipQueueCount} · Cavab: {sipAnswerRate}%
                  </p>
                </button>
              </div>

              <div className="relative">
                <OpHelp k="kpi_tickets" className="top-1 left-1.5" />
                <button
                  type="button"
                  data-testid="operator-kpi-tickets"
                  onClick={() => setActiveNav('tickets')}
                  className="w-full h-full rounded-2xl bg-[#101E2B] border border-[#1B3548] hover:border-[#F59E0B]/70 pl-4 pr-3.5 py-2.5 text-left transition-all cursor-pointer flex flex-col justify-between"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10.5px] font-semibold text-slate-300 truncate">
                      Gözləyən Müraciətlər
                    </span>
                    <span className="w-7 h-7 rounded-lg bg-[#2A200E] border border-[#F59E0B]/40 text-[#F59E0B] inline-flex items-center justify-center shrink-0">
                      <Bell className="w-3.5 h-3.5" />
                    </span>
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-[26px] font-extrabold tracking-tight tabular-nums text-[#F59E0B] leading-none">
                      {pendingTickets.length}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-[#2A1519] border border-[#EF4444]/60 text-[#FCA5A5] text-[9px] font-bold tabular-nums">
                      Təcili: {urgentTotalCount}
                    </span>
                  </div>
                  <p className="text-[9.5px] text-slate-400 mt-1 truncate">
                    Təcili: {urgentTotalCount} · Orta cavab: {avgResponseMin} dəq
                  </p>
                </button>
              </div>

              <div className="relative">
                <OpHelp k="kpi_orders" className="top-1 left-1.5" />
                <button
                  type="button"
                  data-testid="operator-kpi-orders"
                  onClick={() => setActiveNav('disputed_orders')}
                  className="w-full h-full rounded-2xl bg-[#101E2B] border border-[#1B3548] hover:border-[#14B8A6]/70 pl-4 pr-3.5 py-2.5 text-left transition-all cursor-pointer flex flex-col justify-between"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10.5px] font-semibold text-slate-300 truncate">
                      İcra Olunan Problemlər
                    </span>
                    <span className="w-7 h-7 rounded-lg bg-[#0E2B33] border border-[#14B8A6]/40 text-[#2DD4BF] inline-flex items-center justify-center shrink-0">
                      <Clock className="w-3.5 h-3.5" />
                    </span>
                  </div>
                  <p className="text-[26px] font-extrabold tracking-tight tabular-nums text-[#2DD4BF] leading-none mt-1">
                    {inProgressIssuesCount}
                  </p>
                  <p className="text-[9.5px] text-slate-400 mt-1 truncate">
                    Aktiv həll edilən mübahisələr
                  </p>
                </button>
              </div>

              <div className="relative">
                <OpHelp k="kpi_completed" className="top-1 left-1.5" />
                <button
                  type="button"
                  data-testid="operator-kpi-completed"
                  onClick={() => {
                    setTicketStatusFilter('resolved');
                    setActiveNav('tickets');
                  }}
                  className="w-full h-full rounded-2xl bg-[#101E2B] border border-[#1B3548] hover:border-[#10B981]/70 pl-4 pr-3.5 py-2.5 text-left transition-all cursor-pointer flex flex-col justify-between"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10.5px] font-semibold text-slate-300 truncate">
                      Həll Olunmuş (Bugün)
                    </span>
                    <span className="w-7 h-7 rounded-lg bg-[#0B2E26] border border-[#10B981]/40 text-[#10B981] inline-flex items-center justify-center shrink-0">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    </span>
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-[26px] font-extrabold tracking-tight tabular-nums text-[#10B981] leading-none">
                      {completedCount}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-[#0B2E26] border border-[#10B981]/50 text-[#34D399] text-[9px] font-bold tabular-nums">
                      {satisfactionPct}% məmnuniyyət
                    </span>
                  </div>
                  <p className="text-[9.5px] text-slate-400 mt-1 truncate">
                    {satisfactionPct}% Müsbət rəy · Tamamlanan
                  </p>
                </button>
              </div>
            </section>
          )}

          {/* MAIN VIEW: BAŞ PANEL (SPACIOUS, SCROLLABLE 5-ZONE LAYOUT) */}
          {activeNav === 'panel' && (
            <>
              {/* ZONE 4: 2-COLUMN SPLIT (Comfortable height so neither panel gets squished) */}
              {perms.viewLiveSupportChats ? (
                <section
                  data-testid="staff-module-support_chats"
                  className="grid grid-cols-1 lg:grid-cols-[minmax(0,41fr)_minmax(0,59fr)] gap-3 min-h-[460px] lg:h-[500px] shrink-0 items-stretch"
                >
                  {/* LEFT CARD: Canlı Dəstək & Problem Növbəsi */}
                  <div className="relative rounded-2xl bg-[#101E2B] border border-[#1B3548] flex flex-col overflow-hidden min-w-0 min-h-0 h-full">
                    <OpHelp k="section_queue" className="top-1 left-1" />
                    <div className="pl-4 pr-2.5 py-2 border-b border-[#172C3D] bg-[#0E1A26] flex items-center justify-between gap-1.5 shrink-0 flex-wrap">
                      <h2 className="text-[11.5px] font-extrabold text-white truncate inline-flex items-center gap-1.5">
                        <MessageSquare className="w-3.5 h-3.5 text-[#14B8A6] shrink-0" />
                        <span>Canlı Dəstək &amp; Problem Növbəsi</span>
                      </h2>
                      <div className="inline-flex items-center gap-1 shrink-0">
                        <div className="relative shrink-0">
                          <button
                            type="button"
                            data-testid="operator-new-ticket-btn"
                            onClick={() => setActiveModal('new_ticket')}
                            className="!min-w-0 !min-h-0 h-6 pl-3 pr-2 rounded-md bg-[#0E2B33] hover:bg-[#14404C] border border-[#14B8A6]/60 text-[#2DD4BF] text-[9px] font-bold inline-flex items-center gap-0.5 cursor-pointer shrink-0"
                          >
                            <Plus className="w-2.5 h-2.5" /> Yeni
                          </button>
                          <OpHelp k="btn_new_ticket" />
                        </div>
                      </div>
                    </div>

                    {/* 5 Compact Filter Tabs (wrapped cleanly, top-left white ?) */}
                    <div className="px-2.5 py-1.5 border-b border-[#172C3D] flex flex-wrap items-center gap-1.5 shrink-0">
                      {(
                        [
                          { id: 'all', label: `Hamısı (${tickets.length})`, helpKey: 'filter_all' },
                          { id: 'calls', label: `Zənglər (${callTickets.length})`, helpKey: 'filter_calls' },
                          { id: 'chats', label: `Yazışmalar (${chatTickets.length})`, helpKey: 'filter_chats' },
                          { id: 'workers', label: `Usta (${workerTickets.length})`, helpKey: 'filter_workers' },
                          { id: 'billing', label: `Qaimə (${billingTickets.length})`, helpKey: 'filter_billing' },
                        ] as Array<{ id: QueueFilterTab; label: string; helpKey: OperatorHelpKey }>
                      ).map((tab) => (
                        <div key={tab.id} className="relative shrink-0">
                          <button
                            type="button"
                            onClick={() => setQueueFilter(tab.id)}
                            className={`!min-w-0 !min-h-0 h-5 pl-3 pr-2 rounded-full text-[8.5px] font-bold cursor-pointer whitespace-nowrap shrink-0 border transition-colors ${
                              queueFilter === tab.id
                                ? 'bg-[#0E2B33] border-[#14B8A6] text-[#2DD4BF]'
                                : 'bg-transparent border-[#1B3548] text-slate-400 hover:text-slate-200'
                            }`}
                          >
                            {tab.label}
                          </button>
                          <OpHelp k={tab.helpKey} />
                        </div>
                      ))}
                    </div>

                    {/* Stacked Ticket Cards (mouse wheel + automatic edge scrollbars) */}
                    <div
                      data-testid="operator-queue-scroll-area"
                      className="p-2.5 overflow-auto flex-1 min-h-[260px] wl-desktop-scroll"
                    >
                      <div className="space-y-2 min-w-[360px]">
                        {queueFilteredTickets.length === 0 ? (
                          <p className="text-[11px] text-slate-400 text-center py-6">
                            Seçilmiş filtr üzrə müraciət tapılmadı.
                          </p>
                        ) : (
                          queueFilteredTickets.map(renderTicketCard)
                        )}
                      </div>
                    </div>
                  </div>

                  {/* RIGHT CARD: Pure Chat Window (NO mini-map!) */}
                  {renderActiveChatWindow()}
                </section>
              ) : (
                <div className="rounded-2xl bg-[#101E2B] border border-[#1B3548] p-6 text-center text-xs text-slate-400 flex-1">
                  Canlı dəstək çatları bölməsi Admin tərəfindən bağlanıb.
                </div>
              )}

              {/* ZONE 5: REORGANIZED MANAGEMENT HIERARCHY & COORDINATION HUB (3 SYMMETRICAL PANELS) */}
              <section
                data-testid="operator-quick-actions-dock"
                className="relative rounded-2xl bg-[#101E2B] border border-[#1B3548] pl-4 pr-3 py-2.5 space-y-2 shrink-0"
              >
                <OpHelp k="section_coordination" className="top-1 left-1" />
                <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
                  <div className="inline-flex items-center gap-1.5 min-w-0">
                    <ShieldAlert className="w-3.5 h-3.5 text-[#14B8A6] shrink-0" />
                    <h2 className="text-[12px] font-extrabold text-white truncate">
                      İdarə Heyəti Kooperasiyası &amp; Dispetçer Koordinasiyası
                    </h2>
                  </div>
                  {latestUrgentBanner ? (
                    <span className="px-2.5 py-0.5 rounded-full bg-[#2A1519] border border-[#EF4444]/60 text-[#FCA5A5] text-[9.5px] font-bold inline-flex items-center gap-1 max-w-full truncate">
                      <AlertTriangle className="w-3 h-3 text-[#EF4444] shrink-0" />
                      <span className="truncate">{latestUrgentBanner}</span>
                    </span>
                  ) : (
                    <span className="px-2.5 py-0.5 rounded-full bg-[#0B2E26] border border-[#10B981]/50 text-[#34D399] text-[9.5px] font-bold">
                      Bütün xətlər sabitdir · Açıq eskalasiya yoxdur
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-2.5 items-stretch">
                  {/* SUB-PANEL 1: İdarə Strukturu & Növbə Heyəti */}
                  <div className="relative rounded-xl bg-[#0C1723] border border-[#193042] pl-4 pr-2.5 py-2.5 flex flex-col justify-between gap-2 min-w-0">
                    <OpHelp k="coord_hierarchy" className="top-1 left-1" />
                    <div className="inline-flex items-center gap-1.5 min-w-0">
                      <span className="text-[9.5px] font-extrabold text-[#2DD4BF] uppercase tracking-wider truncate">
                        İdarə Strukturu &amp; Növbə Heyəti
                      </span>
                      <span className="px-1.5 py-0.2 rounded-full bg-[#0B2E26] border border-[#10B981]/45 text-[#34D399] text-[8.5px] font-bold tabular-nums shrink-0">
                        {shiftActiveCount} aktiv
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-1.5">
                      {hierarchyLeaders.map((leader) => (
                        <div key={leader.id} className="relative">
                          <button
                            type="button"
                            onClick={() => setActiveModal('dispatchers_list')}
                            className="w-full !min-w-0 h-8 pl-3.5 pr-2 rounded-lg bg-[#112030] hover:bg-[#172B40] border border-[#1E3B52] flex items-center gap-1.5 text-left cursor-pointer"
                          >
                            <span className="relative w-5 h-5 rounded-full bg-[#2A200E] border border-[#F59E0B]/60 text-[#FCD34D] text-[8px] font-black flex items-center justify-center shrink-0">
                              {leader.initials}
                              <span
                                className={`absolute -bottom-0.5 -right-0.5 w-1.5 h-1.5 rounded-full border border-[#112030] ${leader.color}`}
                              />
                            </span>
                            <span className="min-w-0 leading-tight">
                              <span className="block text-[9.5px] font-bold text-white truncate">
                                {leader.name}
                              </span>
                              <span className="block text-[8px] text-amber-300/80 truncate">
                                {leader.role} · {leader.status}
                              </span>
                            </span>
                          </button>
                          <OpHelp k="btn_hierarchy_card" />
                        </div>
                      ))}
                      {hierarchyOperators.map((op) => (
                        <div
                          key={op.id}
                          className={`relative ${hierarchyOperators.length === 1 ? 'col-span-2' : ''}`}
                        >
                          <button
                            type="button"
                            onClick={() => setActiveModal('dispatchers_list')}
                            className="w-full !min-w-0 h-8 pl-3.5 pr-2 rounded-lg bg-[#101E2B] hover:bg-[#16293B] border border-[#1B3548] flex items-center gap-1.5 text-left cursor-pointer"
                          >
                            <span className="relative w-5 h-5 rounded-full bg-[#0E2B33] border border-[#14B8A6]/60 text-[#5EEAD4] text-[8px] font-black flex items-center justify-center shrink-0">
                              {op.initials}
                              <span
                                className={`absolute -bottom-0.5 -right-0.5 w-1.5 h-1.5 rounded-full border border-[#101E2B] ${op.color}`}
                              />
                            </span>
                            <span className="min-w-0 leading-tight">
                              <span className="block text-[9.5px] font-bold text-slate-100 truncate">
                                {op.name}
                              </span>
                              <span className="block text-[8px] text-[#5EEAD4]/80 truncate">
                                {op.role} · {op.status}
                              </span>
                            </span>
                          </button>
                          <OpHelp k="btn_hierarchy_card" />
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* SUB-PANEL 2: İdarə Heyətinə Eskalasiya */}
                  <div className="relative rounded-xl bg-[#0C1723] border border-[#193042] pl-4 pr-2.5 py-2.5 flex flex-col justify-between gap-2 min-w-0">
                    <OpHelp k="coord_escalation" className="top-1 left-1" />
                    <span className="text-[9.5px] font-extrabold text-[#FCD34D] uppercase tracking-wider truncate">
                      İdarə Heyətinə Eskalasiya
                    </span>

                    <div className="grid grid-cols-2 gap-1.5">
                      <div className="relative">
                        <button
                          type="button"
                          data-testid="operator-escalate-shift-lead"
                          onClick={() => handleEscalate('shift_lead')}
                          className="w-full !min-w-0 h-8 pl-3.5 pr-2 rounded-lg bg-[#2A200E] hover:bg-[#382B13] border border-[#F59E0B]/60 text-[#FCD34D] text-[9.5px] font-bold cursor-pointer whitespace-nowrap truncate"
                        >
                          Növbə Rəhbərinə
                        </button>
                        <OpHelp k="btn_escalate_shift" />
                      </div>

                      <div className="relative">
                        <button
                          type="button"
                          data-testid="operator-escalate-coo"
                          onClick={() => handleEscalate('coo_ops')}
                          className="w-full !min-w-0 h-8 pl-3.5 pr-2 rounded-lg bg-[#2A1519] hover:bg-[#3B1E23] border border-[#EF4444]/60 text-[#FCA5A5] text-[9.5px] font-bold cursor-pointer whitespace-nowrap truncate"
                        >
                          COO / Rəhbərliyə
                        </button>
                        <OpHelp k="btn_escalate_coo" />
                      </div>

                      {perms.viewSystemTelemetryErrors && (
                        <div className="relative col-span-2">
                          <button
                            type="button"
                            data-testid="staff-tab-telemetry"
                            onClick={() => setActiveNav('telemetry')}
                            className="w-full !min-w-0 h-8 pl-4 pr-2.5 rounded-lg bg-[#0E2B33] hover:bg-[#14404C] border border-[#14B8A6]/60 text-[#2DD4BF] text-[10px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                          >
                            <Activity className="w-3.5 h-3.5 shrink-0" />
                            <span>Texniki Dəstəyə Bildir</span>
                          </button>
                          <OpHelp k="btn_escalate_tech" />
                        </div>
                      )}
                    </div>
                  </div>

                  {/* SUB-PANEL 3: Sürətli Dispetçer Əməliyyatları */}
                  <div className="relative rounded-xl bg-[#0C1723] border border-[#193042] pl-4 pr-2.5 py-2.5 flex flex-col justify-between gap-2 min-w-0">
                    <OpHelp k="coord_quick_actions" className="top-1 left-1" />
                    <span className="text-[9.5px] font-extrabold text-slate-200 uppercase tracking-wider truncate">
                      Sürətli Dispetçer Əməliyyatları
                    </span>

                    <div className="space-y-1.5">
                      <div className="grid grid-cols-3 gap-1.5">
                        <div className="relative">
                          <button
                            type="button"
                            data-testid="operator-action-dispatch"
                            onClick={() => {
                              setDispatchOrderId(orders[0]?.id ?? '');
                              setActiveModal('dispatch_modal');
                            }}
                            className="w-full !min-w-0 h-8 pl-3 pr-1.5 rounded-lg bg-[#142536] hover:bg-[#1C364E] border border-[#24465E] text-slate-100 text-[9px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap truncate"
                          >
                            <Send className="w-3 h-3 text-[#2DD4BF] shrink-0" />
                            <span className="truncate">Sifariş</span>
                          </button>
                          <OpHelp k="btn_dispatch_order" />
                        </div>

                        <div className="relative">
                          <button
                            type="button"
                            data-testid="operator-action-assign-worker"
                            onClick={() => {
                              setAssignJobId(openJobs[0]?.id ?? '');
                              setAssignWorkerUid(registeredWorkers[0]?.uid ?? '');
                              setActiveModal('assign_worker');
                            }}
                            className="w-full !min-w-0 h-8 pl-3 pr-1.5 rounded-lg bg-[#142536] hover:bg-[#1C364E] border border-[#24465E] text-slate-100 text-[9px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap truncate"
                          >
                            <UserPlus className="w-3 h-3 text-[#10B981] shrink-0" />
                            <span className="truncate">Usta Təyin Et</span>
                          </button>
                          <OpHelp k="btn_assign_worker" />
                        </div>

                        <div className="relative">
                          <button
                            type="button"
                            data-testid="operator-action-check-receipt"
                            onClick={() => setActiveNav('receipt_issues')}
                            className="w-full !min-w-0 h-8 pl-3 pr-1.5 rounded-lg bg-[#142536] hover:bg-[#1C364E] border border-[#24465E] text-slate-100 text-[9px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap truncate"
                          >
                            <FileWarning className="w-3 h-3 text-[#F59E0B] shrink-0" />
                            <span className="truncate">Qaimə</span>
                          </button>
                          <OpHelp k="btn_check_receipt" />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-1.5">
                        <div className="relative">
                          <button
                            type="button"
                            data-testid="operator-action-urgent"
                            onClick={() => {
                              setOnlyUrgentDispatch(true);
                              setActiveNav('dispatch');
                            }}
                            className="w-full !min-w-0 h-8 pl-3.5 pr-2 rounded-lg bg-[#2A1519] hover:bg-[#3A1C21] border border-[#EF4444]/60 text-[#FCA5A5] text-[9.5px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap tabular-nums"
                          >
                            <AlertTriangle className="w-3 h-3 text-[#EF4444] shrink-0" />
                            <span className="truncate">Təcili ({urgentTotalCount})</span>
                          </button>
                          <OpHelp k="btn_urgent_calls" />
                        </div>

                        <div className="relative">
                          <button
                            type="button"
                            data-testid="operator-action-dispatchers"
                            onClick={() => setActiveModal('dispatchers_list')}
                            className="w-full !min-w-0 h-8 pl-3.5 pr-2 rounded-lg bg-[#142536] hover:bg-[#1C364E] border border-[#24465E] text-slate-100 text-[9.5px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
                          >
                            <Users className="w-3 h-3 text-[#F59E0B] shrink-0" />
                            <span className="truncate">Dispetçer Qrupu</span>
                          </button>
                          <OpHelp k="btn_dispatchers_group" />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            </>
          )}

          {/* SUB-VIEW: FULL LIVE CHATS */}
          {activeNav === 'support_chats' && perms.viewLiveSupportChats && (
            <section
              data-testid="staff-module-support_chats"
              className="grid grid-cols-1 lg:grid-cols-[360px_minmax(0,1fr)] gap-3 min-h-[540px] lg:h-[620px] shrink-0"
            >
              <div className="relative rounded-2xl bg-[#101E2B] border border-[#1B3548] pl-4 pr-3 py-3 flex flex-col gap-2 min-h-0 h-full">
                <OpHelp k="section_queue" className="top-1 left-1" />
                <div className="flex items-center justify-between gap-1.5 shrink-0">
                  <h2 className="text-xs font-extrabold text-[#2DD4BF]">
                    Canlı Çatlar ({queueFilteredTickets.length})
                  </h2>
                  <div className="flex items-center gap-1">
                    <div className="relative shrink-0">
                      <button
                        type="button"
                        onClick={() => setActiveModal('new_ticket')}
                        className="!min-w-0 !min-h-0 h-6 pl-3 pr-2 rounded-md bg-[#0E2B33] border border-[#14B8A6]/60 text-[#2DD4BF] text-[9.5px] font-bold inline-flex items-center gap-0.5 cursor-pointer"
                      >
                        <Plus className="w-2.5 h-2.5" /> Yeni
                      </button>
                      <OpHelp k="btn_new_ticket" />
                    </div>
                    <SectionCloseButton variant="dark" onClick={() => setActiveNav('panel')} />
                  </div>
                </div>
                <div className="space-y-2 overflow-auto flex-1 wl-desktop-scroll">
                  <div className="space-y-2 min-w-[330px]">
                    {queueFilteredTickets.map(renderTicketCard)}
                  </div>
                </div>
              </div>
              {renderActiveChatWindow()}
            </section>
          )}

          {/* SUB-VIEW: SIP PHONE & CALL LOG */}
          {activeNav === 'sip_calls' && (
            <section className="relative rounded-2xl bg-[#101E2B] border border-[#1B3548] pl-5 pr-4 py-4 space-y-3 shrink-0">
              <OpHelp k="sub_sip_calls" className="top-1.5 left-1.5" />
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-extrabold text-white inline-flex items-center gap-2">
                  <PhoneCall className="w-4 h-4 text-[#14B8A6]" />
                  <span>Zənglər &amp; SIP Telefon Mərkəzi ({sipCalls.length} zəng)</span>
                </h2>
                <SectionCloseButton variant="dark" onClick={() => setActiveNav('panel')} />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="p-3.5 rounded-xl bg-[#0D1A26] border border-[#1B3548] space-y-2.5">
                  <p className="text-xs font-extrabold text-[#2DD4BF]">Sürətli SIP Zəng</p>
                  <input
                    type="text"
                    value={dialName}
                    onChange={(e) => setDialName(e.target.value)}
                    placeholder="Abunəçi adı"
                    className="w-full h-9 px-3 rounded-lg bg-[#08121B] border border-[#1E3A4E] text-xs text-white"
                  />
                  <input
                    type="text"
                    value={dialPhone}
                    onChange={(e) => setDialPhone(e.target.value)}
                    placeholder="+994 XX XXX XX XX"
                    className="w-full h-9 px-3 rounded-lg bg-[#08121B] border border-[#1E3A4E] text-xs text-white font-mono"
                  />
                  <div className="relative">
                    <button
                      type="button"
                      data-testid="operator-sip-dial-btn"
                      onClick={() =>
                        handleStartSipCall({
                          peerName: dialName.trim() || 'Abunəçi',
                          peerRole: 'employer',
                          maskedPhone: dialPhone.trim() || '+994 XX XXX XX XX',
                        })
                      }
                      className="w-full h-9 pl-4 pr-3 rounded-lg bg-[#10B981] hover:bg-[#059669] text-slate-950 text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <PhoneCall className="w-3.5 h-3.5" /> SIP Zəng Başlat
                    </button>
                    <OpHelp k="btn_sip_dial" className="top-0.5 left-1" />
                  </div>
                  {activeCall && (
                    <div className="relative">
                      <button
                        type="button"
                        onClick={handleEndSipCall}
                        className="w-full h-9 pl-4 pr-3 rounded-lg bg-[#EF4444] text-white text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <PhoneOff className="w-3.5 h-3.5" /> Aktiv Zəngi Bitir (
                        {formatDuration(callElapsedSec)})
                      </button>
                      <OpHelp k="btn_call_end" className="top-0.5 left-1" />
                    </div>
                  )}
                </div>

                <div className="md:col-span-2 p-3.5 rounded-xl bg-[#0D1A26] border border-[#1B3548] space-y-2">
                  <p className="text-xs font-extrabold text-white">Zəng Tarixçəsi</p>
                  {sipCalls.length === 0 ? (
                    <p className="text-xs text-slate-400">Hələ qeydə alınmış SIP zəngi yoxdur.</p>
                  ) : (
                    <div className="space-y-2 max-h-80 overflow-y-auto wl-desktop-scroll">
                      {sipCalls.map((call) => (
                        <div
                          key={call.id}
                          className="p-2.5 rounded-lg bg-[#101E2B] border border-[#1B3548] flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="font-bold text-white truncate">
                              {call.peerName}{' '}
                              <span className="text-slate-400 font-normal">
                                ({formatOperatorTicketRoleAz(call.peerRole)})
                              </span>
                            </p>
                            <p className="text-[10.5px] font-mono text-slate-400">
                              {call.maskedPhone} · {call.direction === 'inbound' ? 'Gələn' : 'Gedən'}{' '}
                              · {call.operatorName}
                            </p>
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[9.5px] font-bold tabular-nums shrink-0 ${
                              call.status === 'active'
                                ? 'bg-[#10B981]/20 text-[#34D399]'
                                : 'bg-[#152838] text-slate-300'
                            }`}
                          >
                            {call.status === 'active'
                              ? 'Aktiv'
                              : formatDuration(call.durationSec)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </section>
          )}

          {/* SUB-VIEW: DISPATCH & ORDERS */}
          {activeNav === 'dispatch' && perms.dispatchCouriersWorkers && (
            <section
              data-testid="staff-module-dispatch"
              className="relative rounded-2xl bg-[#101E2B] border border-[#1B3548] pl-5 pr-4 py-4 space-y-3 shrink-0"
            >
              <OpHelp k="sub_dispatch" className="top-1.5 left-1.5" />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-extrabold text-white inline-flex items-center gap-2">
                  <Truck className="w-4 h-4 text-[#14B8A6]" />
                  <span>
                    Sifarişlər &amp; Dispetçer Nəzarəti ({filteredDispatchJobs.length} elan ·{' '}
                    {filteredCallouts.length} çağırış · {orders.length} sifariş)
                  </span>
                </h2>
                <div className="flex items-center gap-1.5">
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setOnlyUrgentDispatch((v) => !v)}
                      className={`!min-w-0 h-7 pl-4 pr-2.5 rounded-lg border text-[10px] font-bold cursor-pointer ${
                        onlyUrgentDispatch
                          ? 'bg-[#2A1519] border-[#EF4444] text-[#FCA5A5]'
                          : 'bg-[#0D1A26] border-[#1E3A4E] text-slate-300'
                      }`}
                    >
                      {onlyUrgentDispatch ? 'Yalnız Təcili ✓' : 'Hamısı'}
                    </button>
                    <OpHelp k="btn_dispatch_urgent_toggle" className="top-0.5 left-1" />
                  </div>
                  <SectionCloseButton variant="dark" onClick={() => setActiveNav('panel')} />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="space-y-2">
                  <p className="text-xs font-bold text-[#2DD4BF]">
                    Aktiv Kuryer Çağırışları ({filteredCallouts.length})
                  </p>
                  {filteredCallouts.length === 0 ? (
                    <p className="text-xs text-slate-400">Aktiv kuryer çağırışı yoxdur.</p>
                  ) : (
                    filteredCallouts.map((c) => (
                      <div
                        key={c.id}
                        className="p-2.5 rounded-xl bg-[#0D1A26] border border-[#14B8A6]/40 flex flex-wrap items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-bold text-white truncate">
                            {c.courierName} · {c.courierPlate}
                          </p>
                          <p className="text-[10.5px] text-[#5EEAD4] truncate">
                            {c.storeName} · {formatCalloutStatusAz(c.status)}
                          </p>
                        </div>
                        <div className="flex items-center gap-1">
                          <div className="relative">
                            <button
                              type="button"
                              onClick={() => {
                                adminUpdateCourierCalloutStatus(c.id, 'stop', actorUid);
                                incrementStaffHandledCount(staffAccount.id);
                                bump();
                                onShowToast('Çağırış tamamlandı');
                              }}
                              className="!min-w-0 h-7 pl-3.5 pr-2 rounded-lg bg-[#2A200E] border border-[#F59E0B] text-[#FCD34D] text-[10px] font-bold cursor-pointer"
                            >
                              Tamamla
                            </button>
                            <OpHelp k="btn_callout_complete" className="top-0.5 left-0.5" />
                          </div>
                          <div className="relative">
                            <button
                              type="button"
                              onClick={() => {
                                adminUpdateCourierCalloutStatus(c.id, 'delete', actorUid);
                                bump();
                                onShowToast('Çağırış silindi');
                              }}
                              className="!min-w-0 h-7 pl-3.5 pr-2 rounded-lg bg-[#2A1519] border border-[#EF4444] text-[#FCA5A5] text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" /> Sil
                            </button>
                            <OpHelp k="btn_callout_delete" className="top-0.5 left-0.5" />
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-bold text-[#F59E0B]">
                    İş Elanları ({filteredDispatchJobs.length})
                  </p>
                  {filteredDispatchJobs.length === 0 ? (
                    <p className="text-xs text-slate-400">Uyğun elan tapılmadı.</p>
                  ) : (
                    filteredDispatchJobs.slice(0, 12).map((j) => (
                      <div
                        key={j.id}
                        className="p-2.5 rounded-xl bg-[#0D1A26] border border-[#1B3548] flex flex-wrap items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-bold text-white truncate">
                            #{j.jobNumber} · {j.title}{' '}
                            {j.urgent && (
                              <span className="ml-1 px-1.5 py-0.5 rounded bg-[#EF4444] text-white text-[9px] font-black">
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
                            className="!min-w-0 h-7 px-2 rounded-lg bg-[#0B2E26] border border-[#10B981] text-[#34D399] text-[10px] font-bold cursor-pointer"
                          >
                            Usta Təyin Et
                          </button>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>

              {orders.length > 0 && (
                <div className="pt-2 border-t border-[#172C3D] space-y-2">
                  <p className="text-xs font-bold text-[#34D399]">
                    Market Sifarişləri ({orders.length})
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {orders.slice(0, 10).map((o) => (
                      <div
                        key={o.id}
                        className="p-2.5 rounded-xl bg-[#0D1A26] border border-[#1B3548] flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-bold text-white truncate">
                            {o.storeName} · #{o.jobNumber}
                          </p>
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
                          className="h-7 px-2 rounded-lg bg-[#08121B] border border-[#14B8A6]/50 text-[10px] text-[#5EEAD4] font-bold"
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

          {/* SUB-VIEW: TICKETS & HISTORY */}
          {activeNav === 'tickets' && (
            <section className="relative rounded-2xl bg-[#101E2B] border border-[#1B3548] pl-5 pr-4 py-4 space-y-3 shrink-0">
              <OpHelp k="sub_tickets" className="top-1.5 left-1.5" />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-extrabold text-white inline-flex items-center gap-2">
                  <Ticket className="w-4 h-4 text-[#F59E0B]" />
                  <span>Müraciətlər &amp; Biletlər ({queueFilteredTickets.length})</span>
                </h2>
                <div className="flex items-center gap-1.5">
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setActiveModal('new_ticket')}
                      className="!min-w-0 h-8 pl-4 pr-2.5 rounded-lg bg-[#10B981] text-slate-950 text-[10.5px] font-black inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" /> Yeni Müraciət
                    </button>
                    <OpHelp k="btn_new_ticket" className="top-0.5 left-1" />
                  </div>
                  <SectionCloseButton variant="dark" onClick={() => setActiveNav('panel')} />
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(['all', 'open', 'pending', 'accepted', 'resolved'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setTicketStatusFilter(st)}
                    className={`!min-w-0 h-7 px-2.5 rounded-full border text-[10px] font-bold cursor-pointer ${
                      ticketStatusFilter === st
                        ? 'bg-[#0E2B33] border-[#14B8A6] text-[#2DD4BF]'
                        : 'bg-[#0D1A26] border-[#1B3548] text-slate-400'
                    }`}
                  >
                    {st === 'all' ? 'Hamısı' : formatOperatorTicketStatusAz(st)}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {queueFilteredTickets.map(renderTicketCard)}
              </div>
              {activeEscalations.length > 0 && (
                <div className="pt-2 border-t border-[#172C3D] space-y-2">
                  <p className="text-xs font-bold text-[#FCA5A5]">
                    Aktiv Eskalasiyalar ({activeEscalations.length})
                  </p>
                  {activeEscalations.map((esc) => (
                    <div
                      key={esc.id}
                      className="p-2.5 rounded-xl bg-[#2A1519] border border-[#EF4444]/50 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-white truncate">
                          {esc.targetLabel} {esc.ticketNumber ? `· ${esc.ticketNumber}` : ''}
                        </p>
                        <p className="text-[10.5px] text-rose-200 truncate">{esc.summary}</p>
                      </div>
                      <div className="relative shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            resolveOperatorEscalation(esc.id, actorUid);
                            bump();
                            onShowToast('Eskalasiya həll edildi');
                          }}
                          className="!min-w-0 h-7 pl-3.5 pr-2.5 rounded-lg bg-[#0B2E26] border border-[#10B981] text-[#34D399] text-[10px] font-bold cursor-pointer shrink-0"
                        >
                          Həll et
                        </button>
                        <OpHelp k="btn_escalation_resolve" className="top-0.5 left-0.5" />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* SUB-VIEW: WORKER ISSUES */}
          {activeNav === 'worker_issues' && (
            <section className="relative rounded-2xl bg-[#101E2B] border border-[#1B3548] pl-5 pr-4 py-4 space-y-3 shrink-0">
              <OpHelp k="sub_worker_issues" className="top-1.5 left-1.5" />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-extrabold text-white inline-flex items-center gap-2">
                  <Wrench className="w-4 h-4 text-[#2DD4BF]" />
                  <span>
                    Usta Problemləri ({workerTickets.length} müraciət · {registeredWorkers.length} usta)
                  </span>
                </h2>
                <SectionCloseButton variant="dark" onClick={() => setActiveNav('panel')} />
              </div>
              {workerTickets.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {workerTickets.map(renderTicketCard)}
                </div>
              )}
              <input
                type="text"
                value={workerQuery}
                onChange={(e) => setWorkerQuery(e.target.value)}
                placeholder="Usta adı, şəhər və ya 8-rəqəmli ID axtar..."
                className="w-full h-9 px-3 rounded-xl bg-[#08121B] border border-[#1E3A4E] text-xs text-white"
              />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {filteredWorkers.length === 0 ? (
                  <p className="text-xs text-slate-400">Qeydiyyatlı usta tapılmadı.</p>
                ) : (
                  filteredWorkers.map((w) => {
                    const isOn = Boolean(presenceMap[w.uid]?.online);
                    return (
                      <div
                        key={w.uid}
                        className="p-3 rounded-xl bg-[#0D1A26] border border-[#1B3548] flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-bold text-white truncate">
                            {w.displayName}{' '}
                            <span
                              className={`ml-1 text-[9.5px] font-bold ${
                                isOn ? 'text-[#34D399]' : 'text-slate-500'
                              }`}
                            >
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
                          className="!min-w-0 h-7 px-2.5 rounded-lg bg-[#0B2E26] border border-[#10B981] text-[#34D399] text-[10px] font-bold cursor-pointer shrink-0"
                        >
                          İşə Təyin Et
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </section>
          )}

          {/* SUB-VIEW: CUSTOMER QUERIES */}
          {activeNav === 'customer_queries' && (
            <section className="relative rounded-2xl bg-[#101E2B] border border-[#1B3548] pl-5 pr-4 py-4 space-y-3 shrink-0">
              <OpHelp k="sub_customer_queries" className="top-1.5 left-1.5" />
              <div className="flex items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                  <h2 className="text-sm font-extrabold text-white inline-flex items-center gap-2">
                    <Headphones className="w-4 h-4 text-[#14B8A6]" />
                    <span>
                      Müştəri Sorğuları ({customerTickets.length} müraciət · {suggestions.length} təklif)
                    </span>
                  </h2>
                  <span className="px-2 py-0.5 rounded-full bg-[#0E2B33] border border-[#14B8A6]/50 text-[#2DD4BF] text-[9.5px] font-bold">
                    Sorğuya toxunun → Baş Paneldə Yazışma
                  </span>
                </div>
                <SectionCloseButton variant="dark" onClick={() => setActiveNav('panel')} />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {customerTickets.map(renderTicketCard)}
              </div>
              {suggestions.length > 0 && (
                <div className="pt-2 border-t border-[#172C3D] space-y-2">
                  <p className="text-xs font-bold text-[#2DD4BF]">
                    İstifadəçi Təklif &amp; Şikayətləri ({suggestions.length})
                  </p>
                  {suggestions.map((sg) => {
                    const openSuggestionChat = () => {
                      const targetLower = (sg.target || '').toLowerCase();
                      const textSnippet = (sg.text || '').toLowerCase().slice(0, 28);
                      const existing = tickets.find(
                        (tk) =>
                          (targetLower && tk.requesterName.toLowerCase().includes(targetLower)) ||
                          (textSnippet && tk.subject.toLowerCase().includes(textSnippet))
                      );
                      const chosen =
                        existing ||
                        createOperatorTicket({
                          requesterName: sg.target || 'Müştəri',
                          requesterRole: 'employer',
                          subject: (sg.text || sg.target || 'Müştəri sorğusu').slice(0, 120),
                          category: 'general',
                          channel: 'chat',
                          initialMessage: sg.text || sg.target || 'Müştəri təklif / şikayəti',
                          actorUid,
                        });
                      if (chosen) {
                        selectTicketWithTab(chosen.id, { openChatPanel: true });
                        bump();
                        onShowToast('Baş Paneldə müştəri yazışması açıldı');
                      }
                    };
                    return (
                      <div
                        key={sg.id}
                        role="button"
                        tabIndex={0}
                        data-testid={`operator-customer-suggestion-${sg.id}`}
                        onClick={openSuggestionChat}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            openSuggestionChat();
                          }
                        }}
                        className="p-2.5 rounded-xl bg-[#0D1A26] border border-[#1B3548] hover:border-[#14B8A6] transition-colors cursor-pointer text-xs flex items-start justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="font-bold text-white truncate">{sg.target}</p>
                          <p className="text-[11px] text-slate-300">{sg.text}</p>
                        </div>
                        <span className="px-2 py-0.5 rounded-md bg-[#0E2B33] border border-[#14B8A6]/60 text-[#2DD4BF] text-[9px] font-bold shrink-0 whitespace-nowrap">
                          Yazışmaya keç →
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {/* SUB-VIEW: RECEIPT ISSUES */}
          {activeNav === 'receipt_issues' && (
            <section className="relative rounded-2xl bg-[#101E2B] border border-[#1B3548] pl-5 pr-4 py-4 space-y-3 shrink-0">
              <OpHelp k="sub_receipt_issues" className="top-1.5 left-1.5" />
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-extrabold text-white inline-flex items-center gap-2">
                  <FileWarning className="w-4 h-4 text-[#F59E0B]" />
                  <span>Sorunlu Qaimələr &amp; Ödəniş Sorğuları ({missingReceipts.length})</span>
                </h2>
                <SectionCloseButton variant="dark" onClick={() => setActiveNav('panel')} />
              </div>
              {missingReceipts.length === 0 ? (
                <p className="text-xs text-[#34D399] inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" /> Hazırda çatışmayan və ya xətalı qaimə yoxdur.
                </p>
              ) : (
                <div className="space-y-2">
                  {missingReceipts.map((mr) => (
                    <div
                      key={mr.id}
                      className="p-3 rounded-xl bg-[#0D1A26] border border-[#F59E0B]/50 flex flex-wrap items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-white truncate">{mr.title}</p>
                        <p className="text-[10.5px] text-amber-200 truncate">{mr.reason}</p>
                      </div>
                      <div className="relative shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            adminReissueMissingReceipt({
                              entityType: mr.entityType,
                              entityId: mr.entityId,
                              actorUid,
                            });
                            incrementStaffHandledCount(staffAccount.id);
                            bump();
                            onShowToast('Qaimə yenidən yaradıldı və göndərildi');
                          }}
                          className="!min-w-0 h-7 pl-3.5 pr-2.5 rounded-lg bg-[#10B981] text-slate-950 text-[10px] font-black cursor-pointer shrink-0"
                        >
                          Qaiməni Yenidən Yarat
                        </button>
                        <OpHelp k="btn_receipt_reissue" className="top-0.5 left-0.5" />
                      </div>
                    </div>
                  ))}
                </div>
              )}
              {billingTickets.length > 0 && (
                <div className="pt-2 border-t border-[#172C3D] space-y-2">
                  <p className="text-xs font-bold text-[#F59E0B]">Qaimə / Ödəniş Müraciətləri</p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {billingTickets.map(renderTicketCard)}
                  </div>
                </div>
              )}
            </section>
          )}

          {/* SUB-VIEW: DISPUTED ORDERS */}
          {activeNav === 'disputed_orders' && (
            <section className="relative rounded-2xl bg-[#101E2B] border border-[#1B3548] pl-5 pr-4 py-4 space-y-3 shrink-0">
              <OpHelp k="sub_disputed_orders" className="top-1.5 left-1.5" />
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-extrabold text-white inline-flex items-center gap-2">
                  <Scale className="w-4 h-4 text-[#F59E0B]" />
                  <span>Mübahisəli Sifarişlər &amp; Qərar Qeydiyyatı ({disputes.length})</span>
                </h2>
                <SectionCloseButton variant="dark" onClick={() => setActiveNav('panel')} />
              </div>

              <div className="p-3 rounded-xl bg-[#0D1A26] border border-[#1B3548] grid grid-cols-1 md:grid-cols-[180px_180px_1fr_auto] gap-2">
                <input
                  type="text"
                  value={disputeTargetId}
                  onChange={(e) => setDisputeTargetId(e.target.value)}
                  placeholder="Sifariş / Bilet №"
                  className="h-9 px-2.5 rounded-lg bg-[#08121B] border border-[#1E3A4E] text-xs text-white"
                />
                <select
                  value={disputeDecision}
                  onChange={(e) =>
                    setDisputeDecision(e.target.value as DisputeResolutionRecord['decision'])
                  }
                  className="h-9 px-2 rounded-lg bg-[#08121B] border border-[#1E3A4E] text-xs text-white"
                >
                  <option value="settled">Razılıq əldə olundu</option>
                  <option value="employer_favor">İşsahibi lehinə</option>
                  <option value="worker_favor">Usta lehinə</option>
                  <option value="warning_issued">Xəbərdarlıq verildi</option>
                </select>
                <input
                  type="text"
                  value={disputeSummary}
                  onChange={(e) => setDisputeSummary(e.target.value)}
                  placeholder="Mübahisənin qısa xülasəsi və qərarı..."
                  className="h-9 px-2.5 rounded-lg bg-[#08121B] border border-[#1E3A4E] text-xs text-white"
                />
                <div className="relative shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      if (!disputeSummary.trim()) {
                        onShowToast('Qərar xülasəsini daxil edin');
                        return;
                      }
                      recordDisputeResolution({
                        targetId: disputeTargetId.trim() || activeTicket?.ticketNumber || 'general',
                        summary: disputeSummary.trim(),
                        decision: disputeDecision,
                        actorUid,
                      });
                      setDisputeSummary('');
                      setDisputeTargetId('');
                      bump();
                      onShowToast('Mübahisə qərarı qeydə alındı');
                    }}
                    className="!min-w-0 h-9 pl-4 pr-3 rounded-lg bg-[#10B981] text-slate-950 text-xs font-black cursor-pointer whitespace-nowrap"
                  >
                    Qərarı Saxla
                  </button>
                  <OpHelp k="btn_dispute_save" className="top-0.5 left-1" />
                </div>
              </div>

              <div className="space-y-2">
                {disputes.length === 0 ? (
                  <p className="text-xs text-slate-400">Hələ mübahisə qərarı qeydə alınmayıb.</p>
                ) : (
                  disputes.map((d) => (
                    <div
                      key={d.id}
                      className="p-2.5 rounded-xl bg-[#0D1A26] border border-[#1B3548] text-xs flex items-center justify-between gap-2"
                    >
                      <div>
                        <p className="font-bold text-white">
                          Hədəf: {d.targetId} ·{' '}
                          <span className="text-[#2DD4BF]">{d.decision}</span>
                        </p>
                        <p className="text-[11px] text-slate-300">{d.summary}</p>
                      </div>
                      <span className="text-[9.5px] text-slate-500 tabular-nums shrink-0">
                        {d.createdAtIso.slice(0, 10)}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </section>
          )}

          {/* SUB-VIEW: REAL INTERACTIVE LEAFLET MAP */}
          {activeNav === 'live_map' && (
            <section className="relative rounded-2xl bg-[#101E2B] border border-[#1B3548] pl-5 pr-4 py-4 space-y-3 shrink-0">
              <OpHelp k="sub_live_map" className="top-1.5 left-1.5" />
              <div className="flex items-center justify-between gap-2 shrink-0">
                <h2 className="text-sm font-extrabold text-white inline-flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#14B8A6]" />
                  <span>Canlı Xəritə (Dispetçer — İnteraktiv Küçə Xəritəsi)</span>
                </h2>
                <SectionCloseButton variant="dark" onClick={() => setActiveNav('panel')} />
              </div>
              <OperatorLiveLeafletMap
                jobs={jobs}
                callouts={callouts}
                stores={stores}
                orders={orders}
                workers={registeredWorkers.map((w) => ({
                  uid: w.uid,
                  displayName: w.displayName,
                  cityAddress: w.cityAddress,
                  online: Boolean(presenceMap[w.uid]?.online),
                }))}
                sosAlerts={sosAlerts}
                defaultDaylight={opPrefs.themeId === 'daylight-slate'}
                onQuickAssignWorker={(jobId, workerUid, workerName, isSwap) => {
                  if (isSwap) {
                    emergencySwapJobWorker({
                      jobId,
                      newWorkerId: workerUid,
                      newWorkerName: workerName,
                      reason: 'Xəritədən birbaşa yedək usta əvəzləməsi',
                      actorUid,
                    });
                    onShowToast(`Yedək usta əvəzləndi: ${workerName}`);
                  } else {
                    const targetJob = jobs.find((j) => j.id === jobId);
                    reserveJobByWorker(jobId, {
                      workerId: workerUid,
                      workerName,
                      professionId: targetJob?.professionId ?? 'plumber',
                      rating: 4.9,
                      completedJobs: 12,
                      verified: true,
                      etaMinutes: 15,
                      maskedProxy: `WL-OP-${workerUid.slice(-4).toUpperCase()}`,
                    });
                    approveWorkerForJob(jobId, workerUid, actorUid);
                    onShowToast(`Xəritədən usta təyin edildi: ${workerName}`);
                  }
                  bump();
                }}
                onFocusSos={() => {
                  setCommandHubInitialTab('safety');
                }}
                onShowToast={onShowToast}
              />
            </section>
          )}

          {/* SUB-VIEW: 4-TAB OPERATIONS COMMAND HUB */}
          {activeNav === 'command_hub' && (
            <OperatorCommandHubView
              initialTab={commandHubInitialTab}
              staffAccount={staffAccount}
              shiftLabel={shiftLabel}
              actorUid={actorUid}
              jobs={jobs}
              callouts={callouts}
              orders={orders}
              stores={stores}
              tickets={tickets}
              calls={sipCalls}
              escalations={escalations}
              tasks={dailyTasks}
              users={users.map((u) => ({
                uid: u.uid,
                displayName: u.displayName,
                cityAddress: u.cityAddress,
              }))}
              workers={registeredWorkers.map((w) => ({
                uid: w.uid,
                displayName: w.displayName,
                cityAddress: w.cityAddress,
              }))}
              onCopySopTemplate={(title, body) => {
                addOperatorTemplate({ title, body, category: 'dispatch' });
                setChatDraft(body);
                bump();
              }}
              onJumpToMap={() => setActiveNav('live_map')}
              onClose={() => setActiveNav('panel')}
              onRefresh={bump}
              onShowToast={onShowToast}
            />
          )}

          {/* SUB-VIEW: DAILY SHIFT TASKS */}
          {activeNav === 'daily_tasks' && (
            <section className="relative rounded-2xl bg-[#101E2B] border border-[#1B3548] pl-5 pr-4 py-4 space-y-3 shrink-0">
              <OpHelp k="sub_daily_tasks" className="top-1.5 left-1.5" />
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-extrabold text-white inline-flex items-center gap-2">
                  <CheckSquare className="w-4 h-4 text-[#14B8A6]" />
                  <span>Gündəlik Tapşırıqlar ({openTasksCount} açıq)</span>
                </h2>
                <SectionCloseButton variant="dark" onClick={() => setActiveNav('panel')} />
              </div>
              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  data-testid="operator-task-input"
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.target.value)}
                  placeholder="Yeni növbə tapşırığı..."
                  className="flex-1 min-w-[200px] h-9 px-3 rounded-lg bg-[#08121B] border border-[#1E3A4E] text-xs text-white"
                />
                <select
                  value={newTaskPriority}
                  onChange={(e) => setNewTaskPriority(e.target.value as 'normal' | 'urgent')}
                  className="h-9 px-2.5 rounded-lg bg-[#08121B] border border-[#1E3A4E] text-xs text-white"
                >
                  <option value="normal">Normal</option>
                  <option value="urgent">Təcili</option>
                </select>
                <div className="relative shrink-0">
                  <button
                    type="button"
                    data-testid="operator-task-add-btn"
                    onClick={() => {
                      const added = addOperatorDailyTask({
                        title: newTaskTitle,
                        priority: newTaskPriority,
                        actorUid,
                      });
                      if (!added) {
                        onShowToast('Tapşırıq mətnini daxil edin');
                        return;
                      }
                      setNewTaskTitle('');
                      bump();
                      onShowToast('Tapşırıq əlavə edildi');
                    }}
                    className="!min-w-0 h-9 pl-4 pr-4 rounded-lg bg-[#10B981] text-slate-950 text-xs font-black cursor-pointer"
                  >
                    Əlavə Et
                  </button>
                  <OpHelp k="btn_task_add" className="top-0.5 left-1" />
                </div>
              </div>
              <div className="space-y-2">
                {dailyTasks.length === 0 ? (
                  <p className="text-xs text-slate-400">Hələ gündəlik tapşırıq yoxdur.</p>
                ) : (
                  dailyTasks.map((task) => (
                    <div
                      key={task.id}
                      className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 text-xs ${
                        task.done
                          ? 'bg-[#0B1722] border-[#172C3D] text-slate-500'
                          : 'bg-[#0D1A26] border-[#1B3548] text-white'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          toggleOperatorDailyTask(task.id);
                          bump();
                        }}
                        className="!min-w-0 flex items-center gap-2 text-left cursor-pointer"
                      >
                        <UserCheck
                          className={`w-4 h-4 shrink-0 ${
                            task.done ? 'text-[#10B981]' : 'text-slate-400'
                          }`}
                        />
                        <span className={task.done ? 'line-through' : 'font-semibold'}>
                          {task.title}
                        </span>
                        {task.priority === 'urgent' && (
                          <span className="px-1.5 py-0.5 rounded bg-[#EF4444]/20 text-[#FCA5A5] text-[9px] font-bold">
                            Təcili
                          </span>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          deleteOperatorDailyTask(task.id);
                          bump();
                        }}
                        aria-label="Tapşırığı sil"
                        className="!min-w-0 h-7 w-7 rounded-lg hover:bg-[#2A1519] text-slate-400 hover:text-rose-300 inline-flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </section>
          )}

          {/* SUB-VIEW: INTER-ROLE MESSAGING, DOCUMENT & TASK HANDOFF HUB */}
          {activeNav === 'exchange' && (
            <StaffExchangeHubPanel
              currentRole="operator_dispatch_tech"
              currentActorName={staffAccount.fullName}
              actorUid={`staff_${staffAccount.id}`}
              onShowToast={onShowToast}
            />
          )}

          {/* SUB-VIEW: TEMPLATES & QUICK REPLIES */}
          {activeNav === 'templates' && (
            <section className="relative rounded-2xl bg-[#101E2B] border border-[#1B3548] pl-5 pr-4 py-4 space-y-3 shrink-0">
              <OpHelp k="sub_templates" className="top-1.5 left-1.5" />
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-extrabold text-white inline-flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-[#14B8A6]" />
                  <span>Şablonlar &amp; Sürətli Cavablar ({templates.length})</span>
                </h2>
                <SectionCloseButton variant="dark" onClick={() => setActiveNav('panel')} />
              </div>

              <div className="p-3 rounded-xl bg-[#0D1A26] border border-[#1B3548] grid grid-cols-1 md:grid-cols-[180px_140px_1fr_auto] gap-2">
                <input
                  type="text"
                  data-testid="operator-template-title-input"
                  value={newTplTitle}
                  onChange={(e) => setNewTplTitle(e.target.value)}
                  placeholder="Şablon başlığı"
                  className="h-9 px-2.5 rounded-lg bg-[#08121B] border border-[#1E3A4E] text-xs text-white"
                />
                <select
                  value={newTplCategory}
                  onChange={(e) => setNewTplCategory(e.target.value as OperatorTicketCategory)}
                  className="h-9 px-2 rounded-lg bg-[#08121B] border border-[#1E3A4E] text-xs text-white"
                >
                  <option value="general">Ümumi</option>
                  <option value="dispatch">Dispetçer</option>
                  <option value="order">Sifariş</option>
                  <option value="repair">Təmir</option>
                  <option value="payment">Ödəniş</option>
                </select>
                <input
                  type="text"
                  data-testid="operator-template-body-input"
                  value={newTplBody}
                  onChange={(e) => setNewTplBody(e.target.value)}
                  placeholder="Hazır cavab mətni..."
                  className="h-9 px-2.5 rounded-lg bg-[#08121B] border border-[#1E3A4E] text-xs text-white"
                />
                <div className="relative shrink-0">
                  <button
                    type="button"
                    data-testid="operator-template-add-btn"
                    onClick={() => {
                      const added = addOperatorTemplate({
                        title: newTplTitle,
                        body: newTplBody,
                        category: newTplCategory,
                      });
                      if (!added) {
                        onShowToast('Başlıq və mətn daxil edin');
                        return;
                      }
                      setNewTplTitle('');
                      setNewTplBody('');
                      bump();
                      onShowToast('Şablon əlavə edildi');
                    }}
                    className="!min-w-0 h-9 pl-4 pr-3 rounded-lg bg-[#10B981] text-slate-950 text-xs font-black cursor-pointer"
                  >
                    Yarat
                  </button>
                  <OpHelp k="btn_template_add" className="top-0.5 left-1" />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {templates.map((tItem) => (
                  <div
                    key={tItem.id}
                    className="p-3 rounded-xl bg-[#0D1A26] border border-[#1B3548] space-y-2 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-bold text-[#2DD4BF]">{tItem.title}</p>
                      <button
                        type="button"
                        onClick={() => {
                          deleteOperatorTemplate(tItem.id);
                          bump();
                        }}
                        aria-label="Şablonu sil"
                        className="!min-w-0 h-6 w-6 rounded hover:bg-[#2A1519] text-slate-400 hover:text-rose-300 inline-flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                    <p className="text-[11px] text-slate-300">{tItem.body}</p>
                    <div className="relative inline-block">
                      <button
                        type="button"
                        onClick={() => {
                          setChatDraft(tItem.body);
                          setActiveNav('panel');
                          setTimeout(() => chatInputRef.current?.focus(), 20);
                        }}
                        className="!min-w-0 h-7 pl-3.5 pr-2.5 rounded-lg bg-[#0E2B33] border border-[#14B8A6]/60 text-[#2DD4BF] text-[10px] font-bold cursor-pointer"
                      >
                        Çata əlavə et
                      </button>
                      <OpHelp k="btn_template_insert" className="top-0.5 left-0.5" />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* SUB-VIEW: TELEMETRY & TECHNICAL SUPPORT */}
          {activeNav === 'telemetry' && perms.viewSystemTelemetryErrors && (
            <section
              data-testid="staff-module-telemetry"
              className="relative rounded-2xl bg-[#101E2B] border border-[#14B8A6]/60 pl-5 pr-4 py-4 space-y-3 shrink-0"
            >
              <OpHelp k="sub_telemetry" className="top-1.5 left-1.5" />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-extrabold text-[#2DD4BF] inline-flex items-center gap-2">
                  <Activity className="w-4 h-4" />
                  <span>
                    Texniki Dəstək &amp; Sistem Telemetriyası (Ping: {telemetry.pingMs} ms)
                  </span>
                </h2>
                <div className="flex items-center gap-1.5">
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => handleEscalate('tech_support')}
                      className="!min-w-0 h-7 pl-4 pr-2.5 rounded-lg bg-[#2A1519] border border-[#EF4444]/60 text-[#FCA5A5] text-[10px] font-bold cursor-pointer"
                    >
                      Texniki Xəta Bildir
                    </button>
                    <OpHelp k="btn_tech_report_error" className="top-0.5 left-1" />
                  </div>
                  {systemErrors.some((e) => e.resolved) && (
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => {
                          clearResolvedSystemErrors(actorUid);
                          bump();
                          onShowToast('Həll edilmiş xətalar təmizləndi');
                        }}
                        className="!min-w-0 h-7 pl-4 pr-2.5 rounded-lg bg-[#0B2E26] border border-[#10B981] text-[#34D399] text-[10px] font-bold cursor-pointer"
                      >
                        Təmizlə
                      </button>
                      <OpHelp k="btn_tech_clear_errors" className="top-0.5 left-1" />
                    </div>
                  )}
                  <SectionCloseButton variant="dark" onClick={() => setActiveNav('panel')} />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5 text-center">
                <div className="p-3 rounded-xl bg-[#0D1A26] border border-[#14B8A6]/40">
                  <p className="text-[10px] text-slate-400">CPU Yükü</p>
                  <p className="text-xl font-extrabold tabular-nums text-[#2DD4BF]">
                    {telemetry.cpuPercent}%
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-[#0D1A26] border border-[#10B981]/40">
                  <p className="text-[10px] text-slate-400">RAM</p>
                  <p className="text-xl font-extrabold tabular-nums text-[#34D399]">
                    {telemetry.ramPercent}%
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-[#0D1A26] border border-[#EF4444]/40">
                  <p className="text-[10px] text-slate-400">Açıq Xəta</p>
                  <p className="text-xl font-extrabold tabular-nums text-[#FCA5A5]">
                    {unresolvedErrors.length}
                  </p>
                </div>
              </div>

              {perms.toggleMaintenanceMode && (
                <div className="p-3 rounded-xl bg-[#0D1A26] border border-[#F59E0B]/50 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#FCD34D]">
                      Texniki Baxım Rejimi: {isMaintOn ? 'Açıq' : 'Bağlı'}
                    </span>
                    <div className="relative shrink-0">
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
                          onShowToast(
                            isMaintOn ? 'Texniki baxım söndürüldü' : 'Texniki baxım açıldı'
                          );
                        }}
                        className="!min-w-0 h-8 pl-4 pr-3 rounded-lg bg-[#2A200E] border border-[#F59E0B] text-[#FCD34D] text-[11px] font-black cursor-pointer"
                      >
                        {isMaintOn ? 'Söndür' : 'Aktiv Et'}
                      </button>
                      <OpHelp k="btn_tech_maint_toggle" className="top-0.5 left-1" />
                    </div>
                  </div>
                  <input
                    type="text"
                    value={maintDraft}
                    onChange={(e) => setMaintDraft(e.target.value)}
                    className="w-full h-9 px-2.5 rounded-lg bg-[#08121B] border border-[#1E3A4E] text-xs text-slate-100"
                  />
                </div>
              )}

              {unresolvedErrors.length === 0 ? (
                <p className="text-xs text-[#34D399] inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" /> Açıq sistem xətası yoxdur.
                </p>
              ) : (
                unresolvedErrors.map((err) => (
                  <div
                    key={err.id}
                    className="p-2.5 rounded-xl bg-[#2A1519] border border-[#EF4444]/60 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-white truncate">{err.title}</p>
                      <p className="text-[10.5px] text-rose-200 truncate">{err.details}</p>
                    </div>
                    <div className="relative shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          resolveSystemError({ errorId: err.id, actorUid });
                          incrementStaffHandledCount(staffAccount.id);
                          bump();
                          onShowToast('Xəta həll edildi');
                        }}
                        className="!min-w-0 h-7 pl-3.5 pr-2.5 rounded-lg bg-[#0B2E26] border border-[#10B981] text-[#34D399] text-[10px] font-bold cursor-pointer shrink-0"
                      >
                        Həll et
                      </button>
                      <OpHelp k="btn_tech_error_resolve" className="top-0.5 left-0.5" />
                    </div>
                  </div>
                ))
              )}

              {audits.length > 0 && (
                <div className="pt-2 border-t border-[#172C3D] space-y-1">
                  <p className="text-[11px] font-bold text-slate-300">Son Əməliyyat İzləri</p>
                  {audits.slice(0, 6).map((ev) => (
                    <p key={ev.id} className="text-[10.5px] text-slate-400 truncate">
                      • {ev.summary}
                    </p>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* SUB-VIEW: FULL SETTINGS & PROFILE HUB + 4 DISTINCT THEMES */}
          {activeNav === 'profile' && (
            <section
              data-testid="staff-module-profile"
              className="relative rounded-2xl bg-[#101E2B] border border-[#1B3548] pl-5 pr-4 py-4 space-y-4 shrink-0"
            >
              <OpHelp k="sub_profile" className="top-1.5 left-1.5" />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-extrabold text-[#2DD4BF] inline-flex items-center gap-2">
                  <Sliders className="w-4 h-4" />
                  <span>Ayarlar, Görünüş Temaları &amp; Profil</span>
                </h2>
                <SectionCloseButton variant="dark" onClick={() => setActiveNav('panel')} />
              </div>

              {/* BLOCK 1: 4 Distinct Color & Design Themes + Density */}
              <div className="relative rounded-xl bg-[#0D1A26] border border-[#1B3548] pl-5 pr-3.5 py-3.5 space-y-3">
                <OpHelp k="settings_themes" className="top-1.5 left-1.5" />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-extrabold text-white">
                      Görünüş &amp; 4 Fərqli Dizayn Teması
                    </h3>
                    <p className="text-[10.5px] text-slate-400">
                      Seçilmiş tema bütün Operator Panelində dərhal tətbiq olunur və yadda saxlanılır.
                    </p>
                  </div>
                  <div className="inline-flex items-center gap-1 rounded-lg bg-[#08121B] border border-[#1E3A4E] p-1">
                    {(['compact', 'comfortable'] as const).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        data-testid={`operator-density-${mode}`}
                        onClick={() =>
                          updatePrefs(
                            { density: mode },
                            mode === 'compact' ? 'Yığcam görünüş aktivdir' : 'Rahat görünüş aktivdir'
                          )
                        }
                        className={`!min-w-0 h-6 px-2.5 rounded-md text-[10px] font-bold cursor-pointer ${
                          opPrefs.density === mode
                            ? 'bg-[#0E2B33] border border-[#14B8A6] text-[#2DD4BF]'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {mode === 'compact' ? 'Yığcam' : 'Rahat'}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  {OPERATOR_THEMES.map((themeItem) => {
                    const active = opPrefs.themeId === themeItem.id;
                    return (
                      <button
                        key={themeItem.id}
                        type="button"
                        data-testid={`operator-theme-${themeItem.id}`}
                        onClick={() =>
                          updatePrefs(
                            { themeId: themeItem.id },
                            `Tema dəyişdirildi: ${themeItem.name}`
                          )
                        }
                        className={`p-3 rounded-xl border-2 text-left transition-all cursor-pointer space-y-2 ${
                          active
                            ? 'border-[#14B8A6] bg-[#0E2B33]/60'
                            : 'border-[#1B3548] bg-[#08121B]/60 hover:border-[#2C5573]'
                        }`}
                      >
                        <div className="flex items-center gap-1.5">
                          {themeItem.swatches.map((hex) => (
                            <span
                              key={hex}
                              className="w-5 h-5 rounded-md border border-white/25 shrink-0"
                              style={{ backgroundColor: hex }}
                            />
                          ))}
                          {active && (
                            <span className="ml-auto px-1.5 py-0.5 rounded-full bg-[#10B981] text-slate-950 text-[8.5px] font-black">
                              Aktiv
                            </span>
                          )}
                        </div>
                        <div>
                          <p className="text-[11.5px] font-extrabold text-white">{themeItem.name}</p>
                          <p className="text-[9.5px] text-slate-400 leading-snug">
                            {themeItem.desc}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* BLOCK 2 & BLOCK 3: Profile/Shift + SIP/Notifications/Workflow */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                {/* BLOCK 2: Profile & Shift */}
                <div className="relative rounded-xl bg-[#0D1A26] border border-[#1B3548] pl-5 pr-3.5 py-3.5 space-y-2.5">
                  <OpHelp k="settings_profile_shift" className="top-1.5 left-1.5" />
                  <h3 className="text-xs font-extrabold text-white">
                    Profil &amp; Növbə Tənzimləmələri
                  </h3>
                  <div className="grid grid-cols-2 gap-2 text-[11px]">
                    <div className="p-2 rounded-lg bg-[#08121B] border border-[#1E3A4E]">
                      <span className="text-slate-400 block text-[9.5px]">Vəzifə / Ad</span>
                      <strong className="text-white truncate block">{staffAccount.fullName}</strong>
                    </div>
                    <div className="p-2 rounded-lg bg-[#08121B] border border-[#1E3A4E]">
                      <span className="text-slate-400 block text-[9.5px]">Loqin · İcra Sayı</span>
                      <strong className="text-[#2DD4BF] font-mono">
                        {staffAccount.login} · {staffAccount.handledCount}
                      </strong>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-300 block">
                      İş növbəsi saatları
                    </label>
                    <input
                      type="text"
                      data-testid="operator-settings-shift-input"
                      value={shiftDraft}
                      onChange={(e) => setShiftDraft(e.target.value)}
                      placeholder="09:00 - 18:00"
                      className="w-full h-9 px-3 rounded-lg bg-[#08121B] border border-[#1E3A4E] text-xs text-white"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-300 block">
                      Növbə daxili şəxsi qeyd
                    </label>
                    <input
                      type="text"
                      data-testid="operator-settings-note-input"
                      value={shiftNoteDraft}
                      onChange={(e) => setShiftNoteDraft(e.target.value)}
                      placeholder="Məs: Növbə təhvilində Xətai r. çağırışlarını yoxla..."
                      className="w-full h-9 px-3 rounded-lg bg-[#08121B] border border-[#1E3A4E] text-xs text-white"
                    />
                  </div>
                  <div className="relative inline-block">
                    <button
                      type="button"
                      data-testid="operator-settings-save-shift-btn"
                      onClick={() => {
                        const trimmedShift = shiftDraft.trim() || shiftLabel;
                        upsertStaffAccount(
                          {
                            ...staffAccount,
                            password: '',
                            shiftLabel: trimmedShift,
                          },
                          actorUid
                        );
                        updatePrefs(
                          { shiftNote: shiftNoteDraft },
                          'Profil və növbə ayarları yadda saxlanıldı'
                        );
                        bump();
                      }}
                      className="!min-w-0 h-8 pl-4 pr-3.5 rounded-lg bg-[#10B981] hover:bg-[#059669] text-slate-950 text-xs font-black cursor-pointer"
                    >
                      Yadda Saxla
                    </button>
                    <OpHelp k="btn_settings_save_shift" className="top-0.5 left-1" />
                  </div>
                </div>

                {/* BLOCK 3: SIP, Notifications & Workflow */}
                <div className="relative rounded-xl bg-[#0D1A26] border border-[#1B3548] pl-5 pr-3.5 py-3.5 space-y-2.5">
                  <OpHelp k="settings_workflow" className="top-1.5 left-1.5" />
                  <h3 className="text-xs font-extrabold text-white">
                    SIP Telefon, Bildiriş &amp; İş Axını Ayarları
                  </h3>
                  <div className="space-y-1.5">
                    {(
                      [
                        {
                          key: 'soundAlerts',
                          label: 'Səsli bildiriş siqnalları',
                          desc: 'Yeni müraciət və ya təcili zəng zamanı səs',
                        },
                        {
                          key: 'desktopNotifications',
                          label: 'Masaüstü xəbərdarlıqlar',
                          desc: 'Eskalasiya və təcili çağırış bildirişləri',
                        },
                        {
                          key: 'sipAutoAnswer',
                          label: 'SIP avtomatik cavab',
                          desc: 'Gələn səsli zəngləri 2 saniyəyə aç',
                        },
                        {
                          key: 'sipMicHighSensitivity',
                          label: 'SIP mikrofon yüksək həssaslıq',
                          desc: 'Zəng zamanı səs aydınlığını gücləndir',
                        },
                        {
                          key: 'autoAcceptQueue',
                          label: 'Növbədən avto-qəbul',
                          desc: 'Boş olduqda ilk açıq bileti avtomatik aç',
                        },
                      ] as const
                    ).map((opt) => {
                      const on = opPrefs[opt.key];
                      return (
                        <button
                          key={opt.key}
                          type="button"
                          data-testid={`operator-pref-toggle-${opt.key}`}
                          onClick={() => updatePrefs({ [opt.key]: !on })}
                          className="w-full p-2 rounded-lg bg-[#08121B] border border-[#1E3A4E] hover:border-[#14B8A6]/60 flex items-center justify-between gap-2 text-left cursor-pointer"
                        >
                          <div className="min-w-0">
                            <p className="text-[11px] font-bold text-white truncate">{opt.label}</p>
                            <p className="text-[9.5px] text-slate-400 truncate">{opt.desc}</p>
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[9px] font-black shrink-0 ${
                              on
                                ? 'bg-[#10B981] text-slate-950'
                                : 'bg-slate-700 text-slate-200'
                            }`}
                          >
                            {on ? 'Açıq' : 'Bağlı'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => {
                          setSipOnline((prev) => !prev);
                          onShowToast(
                            sipOnline ? 'SIP xətti fasiləyə qoyuldu' : 'SIP xətti aktivləşdirildi'
                          );
                        }}
                        className={`!min-w-0 h-8 pl-4 pr-3 rounded-lg border text-[10.5px] font-bold cursor-pointer ${
                          sipOnline
                            ? 'bg-[#0B2E26] border-[#10B981] text-[#34D399]'
                            : 'bg-[#2A200E] border-[#F59E0B] text-[#FCD34D]'
                        }`}
                      >
                        SIP Xətti: {sipOnline ? 'Aktiv' : 'Fasilə'}
                      </button>
                      <OpHelp k="header_sip_status" className="top-0.5 left-1" />
                    </div>
                    <div className="relative">
                      <button
                        type="button"
                        data-testid="operator-settings-test-alert-btn"
                        onClick={() =>
                          onShowToast(
                            opPrefs.soundAlerts
                              ? 'Test bildirişi göndərildi (Səsli bildirişlər aktivdir)'
                              : 'Test bildirişi göndərildi (Səs bağlıdır)'
                          )
                        }
                        className="!min-w-0 h-8 pl-4 pr-3 rounded-lg bg-[#0E2B33] border border-[#14B8A6]/60 text-[#2DD4BF] text-[10.5px] font-bold cursor-pointer"
                      >
                        Test Bildirişi Göndər
                      </button>
                      <OpHelp k="btn_settings_test_alert" className="top-0.5 left-1" />
                    </div>
                  </div>
                </div>
              </div>

              {/* BLOCK 4: Security & Session */}
              <div className="relative rounded-xl bg-[#0D1A26] border border-[#1B3548] pl-5 pr-3.5 py-3 flex flex-wrap items-center justify-between gap-2.5">
                <OpHelp k="settings_security" className="top-1.5 left-1.5" />
                <div>
                  <h3 className="text-xs font-extrabold text-white">
                    Təhlükəsizlik &amp; Sessiya İdarəetməsi
                  </h3>
                  <p className="text-[10px] text-slate-400">
                    Canlı bulud sinxronizasiyası, ayarların sıfırlanması və sessiyadan təhlükəsiz çıxış.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <button
                      type="button"
                      onClick={handleRefreshAll}
                      className="!min-w-0 h-8 pl-4 pr-3 rounded-lg bg-[#142536] border border-[#24465E] text-slate-100 text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <RefreshCw className="w-3 h-3" /> Sinxronlaşdır
                    </button>
                    <OpHelp k="header_refresh" className="top-0.5 left-1" />
                  </div>
                  <div className="relative">
                    <button
                      type="button"
                      data-testid="operator-settings-reset-btn"
                      onClick={() => {
                        const reset = resetOperatorPrefs();
                        setOpPrefs(reset);
                        setShiftNoteDraft(reset.shiftNote);
                        onShowToast('Bütün operator ayarları ilkin vəziyyətə qaytarıldı');
                      }}
                      className="!min-w-0 h-8 pl-4 pr-3 rounded-lg bg-[#2A200E] border border-[#F59E0B]/70 text-[#FCD34D] text-[10.5px] font-bold cursor-pointer"
                    >
                      Ayarları Sıfırla
                    </button>
                    <OpHelp k="btn_settings_reset" className="top-0.5 left-1" />
                  </div>
                  {onSignOut && !isPreviewMode && (
                    <div className="relative">
                      <button
                        type="button"
                        onClick={onSignOut}
                        className="!min-w-0 h-8 pl-4 pr-3 rounded-lg bg-[#2A1519] border border-[#EF4444]/70 text-[#FCA5A5] text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <LogOut className="w-3 h-3" /> Təhlükəsiz Çıxış
                      </button>
                      <OpHelp k="nav_signout" className="top-0.5 left-1" />
                    </div>
                  )}
                </div>
              </div>

              {/* BLOCK 5: RBAC Permissions Overview (20 items) */}
              <div className="relative rounded-xl bg-[#0D1A26] border border-[#1B3548] pl-5 pr-3.5 py-3.5 space-y-2.5">
                <OpHelp k="settings_permissions" className="top-1.5 left-1.5" />
                <h3 className="text-xs font-extrabold text-[#2DD4BF]">
                  Vəzifə Səlahiyyətlərim ({countEnabledPerms}/20)
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {STAFF_PERMISSION_META.map((p) => {
                    const enabled = perms[p.key];
                    return (
                      <div
                        key={p.key}
                        className={`relative pl-5 pr-2.5 py-2 rounded-xl border text-[11px] flex items-center gap-2 ${
                          enabled
                            ? 'bg-[#0B2E26] border-[#10B981]/50 text-emerald-100'
                            : 'bg-[#08121B] border-[#1B3548] text-slate-500'
                        }`}
                      >
                        <AdminInfoHelpButton
                          size="micro"
                          tone="white"
                          className="absolute top-1 left-1 z-10"
                          content={STAFF_PERMISSION_HELP_META[p.key]}
                        />
                        <StaffPermissionIcon permKey={p.key} className="w-3.5 h-3.5 shrink-0" />
                        <span className="font-bold truncate">{p.label}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>
          )}
        </div>
      </div>

      {/* MODAL 1: NEW TICKET */}
      {activeModal === 'new_ticket' && (
        <div
          data-testid="operator-modal-new-ticket"
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-3"
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveModal(null);
          }}
        >
          <div className="relative w-full max-w-md rounded-2xl bg-[#101E2B] border border-[#14B8A6] pl-5 pr-4 py-4 space-y-2.5 shadow-2xl">
            <OpHelp k="modal_new_ticket" className="top-1.5 left-1.5" />
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-extrabold text-white">Yeni Müraciət Qeydə Al</h3>
              <SectionCloseButton variant="dark" onClick={() => setActiveModal(null)} />
            </div>
            <input
              type="text"
              value={newTicketName}
              onChange={(e) => setNewTicketName(e.target.value)}
              placeholder="İstifadəçi / usta adı"
              className="w-full h-9 px-3 rounded-xl bg-[#08121B] border border-[#1E3A4E] text-xs text-white"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={newTicketRole}
                onChange={(e) => setNewTicketRole(e.target.value as OperatorTicketRole)}
                className="h-9 px-2 rounded-xl bg-[#08121B] border border-[#1E3A4E] text-xs text-white"
              >
                <option value="employer">İşsahibi</option>
                <option value="worker">Usta</option>
                <option value="market">Market</option>
                <option value="delivery">Kuryer</option>
              </select>
              <select
                value={newTicketCategory}
                onChange={(e) => setNewTicketCategory(e.target.value as OperatorTicketCategory)}
                className="h-9 px-2 rounded-xl bg-[#08121B] border border-[#1E3A4E] text-xs text-white"
              >
                <option value="repair">Təmir problemi</option>
                <option value="order">Sifariş təsdiqi</option>
                <option value="dispatch">Dispetçer</option>
                <option value="payment">Qaimə / Ödəniş</option>
                <option value="general">Ümumi</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={newTicketChannel}
                onChange={(e) => setNewTicketChannel(e.target.value as 'chat' | 'call')}
                className="h-9 px-2 rounded-xl bg-[#08121B] border border-[#1E3A4E] text-xs text-white"
              >
                <option value="chat">Yazışma</option>
                <option value="call">SIP Zəng</option>
              </select>
              <input
                type="text"
                value={newTicketOrderLabel}
                onChange={(e) => setNewTicketOrderLabel(e.target.value)}
                placeholder="Sifariş # (məs: #5021)"
                className="h-9 px-3 rounded-xl bg-[#08121B] border border-[#1E3A4E] text-xs text-white"
              />
            </div>
            <input
              type="text"
              value={newTicketPhone}
              onChange={(e) => setNewTicketPhone(e.target.value)}
              placeholder="+994 XX XXX XX XX"
              className="w-full h-9 px-3 rounded-xl bg-[#08121B] border border-[#1E3A4E] text-xs text-white font-mono"
            />
            <input
              type="text"
              value={newTicketSubject}
              onChange={(e) => setNewTicketSubject(e.target.value)}
              placeholder="Mövzu (qısa başlıq)"
              className="w-full h-9 px-3 rounded-xl bg-[#08121B] border border-[#1E3A4E] text-xs text-white"
            />
            <textarea
              rows={2}
              value={newTicketMessage}
              onChange={(e) => setNewTicketMessage(e.target.value)}
              placeholder="Müraciətin təfərrüatı..."
              className="w-full p-2.5 rounded-xl bg-[#08121B] border border-[#1E3A4E] text-xs text-white"
            />
            <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={newTicketUrgent}
                onChange={(e) => setNewTicketUrgent(e.target.checked)}
              />
              <span>Təcili kimi işarələ</span>
            </label>
            <div className="relative">
              <button
                type="button"
                onClick={handleCreateTicket}
                className="w-full h-10 pl-4 pr-3 rounded-xl bg-[#10B981] text-slate-950 text-xs font-black cursor-pointer"
              >
                Müraciəti Yarat
              </button>
              <OpHelp k="btn_modal_create_ticket" className="top-1 left-1.5" />
            </div>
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
          <div className="relative w-full max-w-md rounded-2xl bg-[#101E2B] border border-[#F59E0B] pl-5 pr-4 py-4 space-y-3 shadow-2xl">
            <OpHelp k="modal_dispatch" className="top-1.5 left-1.5" />
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-extrabold text-[#FCD34D]">Sifariş Yönləndir</h3>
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
                  className="w-full h-9 px-2.5 rounded-xl bg-[#08121B] border border-[#1E3A4E] text-xs text-white"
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
                  className="w-full h-9 px-2.5 rounded-xl bg-[#08121B] border border-[#1E3A4E] text-xs text-white"
                >
                  <option value="employer_approved">Təsdiqləndi</option>
                  <option value="dispatched">Kuryerə yönləndirildi / Yoldadır</option>
                  <option value="courier_delivered">Kuryer çatdırdı</option>
                  <option value="delivered">Təhvil verildi</option>
                </select>
                <div className="relative">
                  <button
                    type="button"
                    data-testid="operator-dispatch-submit-btn"
                    onClick={handleDispatchOrder}
                    className="w-full h-10 pl-4 pr-3 rounded-xl bg-[#F59E0B] text-slate-950 text-xs font-black cursor-pointer"
                  >
                    Sifarişi Yenilə &amp; Yönləndir
                  </button>
                  <OpHelp k="btn_modal_dispatch_submit" className="top-1 left-1.5" />
                </div>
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
          <div className="relative w-full max-w-md rounded-2xl bg-[#101E2B] border border-[#14B8A6] pl-5 pr-4 py-4 space-y-3 shadow-2xl">
            <OpHelp k="modal_assign_worker" className="top-1.5 left-1.5" />
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-extrabold text-[#2DD4BF]">Usta Təyin Et</h3>
              <SectionCloseButton variant="dark" onClick={() => setActiveModal(null)} />
            </div>
            {openJobs.length === 0 || registeredWorkers.length === 0 ? (
              <p className="text-xs text-slate-400">
                Təyinat üçün ən azı 1 açıq elan və 1 qeydiyyatlı usta tələb olunur (hazırda:{' '}
                {openJobs.length} elan, {registeredWorkers.length} usta).
              </p>
            ) : (
              <>
                <select
                  data-testid="operator-assign-job-select"
                  value={assignJobId}
                  onChange={(e) => setAssignJobId(e.target.value)}
                  className="w-full h-9 px-2.5 rounded-xl bg-[#08121B] border border-[#1E3A4E] text-xs text-white"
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
                  className="w-full h-9 px-2.5 rounded-xl bg-[#08121B] border border-[#1E3A4E] text-xs text-white"
                >
                  {registeredWorkers.map((w) => (
                    <option key={w.uid} value={w.uid}>
                      {w.displayName} (ID: {w.userIdCode})
                    </option>
                  ))}
                </select>
                <div className="relative">
                  <button
                    type="button"
                    data-testid="operator-assign-submit-btn"
                    onClick={handleAssignWorker}
                    className="w-full h-10 pl-4 pr-3 rounded-xl bg-[#10B981] text-slate-950 text-xs font-black cursor-pointer"
                  >
                    Ustanı Təyin Et &amp; Sinxronlaşdır
                  </button>
                  <OpHelp k="btn_modal_assign_submit" className="top-1 left-1.5" />
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* MODAL 4: ALL DISPATCHERS & TEAM */}
      {activeModal === 'dispatchers_list' && (
        <div
          data-testid="operator-modal-dispatchers"
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-3"
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveModal(null);
          }}
        >
          <div className="relative w-full max-w-md rounded-2xl bg-[#101E2B] border border-[#14B8A6] pl-5 pr-4 py-4 space-y-3 shadow-2xl">
            <OpHelp k="modal_dispatchers" className="top-1.5 left-1.5" />
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-extrabold text-[#2DD4BF] inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4" /> Bütün Dispetçerlər &amp; Operatorlar
              </h3>
              <SectionCloseButton variant="dark" onClick={() => setActiveModal(null)} />
            </div>
            <div className="space-y-2 max-h-72 overflow-y-auto wl-desktop-scroll">
              {operatorStaffAccounts.map((op) => (
                <div
                  key={op.id}
                  className="p-2.5 rounded-xl bg-[#0D1A26] border border-[#1B3548] flex items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <p className="font-bold text-white">{op.fullName}</p>
                    <p className="text-[10px] font-mono text-slate-400">
                      {op.login} · Növbə: {op.shiftLabel || '09:00 - 18:00'}
                    </p>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-[#0B2E26] border border-[#10B981]/50 text-[#34D399] text-[9.5px] font-bold">
                    {op.status === 'active' ? `Aktiv · ${op.handledCount} icra` : 'Dayandırılıb'}
                  </span>
                </div>
              ))}
              {supportOperators.map((op) => (
                <div
                  key={op.id}
                  className="p-2.5 rounded-xl bg-[#0D1A26] border border-[#1B3548] flex items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <p className="font-bold text-white">{op.name}</p>
                    <p className="text-[10px] font-mono text-slate-400">
                      {op.login} · Cavab: {op.answeredCount}
                    </p>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-[#0E2B33] border border-[#14B8A6]/50 text-[#2DD4BF] text-[9.5px] font-bold inline-flex items-center gap-1">
                    <Clock className="w-2.5 h-2.5" /> {op.status}
                  </span>
                </div>
              ))}
              <p className="text-[10px] text-slate-500 pt-1">
                Portallar üzrə {formatPortalLabelAz('worker')} / {formatPortalLabelAz('delivery')}{' '}
                axını real vaxt rejimində sinxron izlənir.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
