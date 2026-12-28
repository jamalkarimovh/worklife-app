import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Info,
  MapPin,
  Search,
  Smartphone,
  WifiOff,
  Wrench,
  Zap,
} from 'lucide-react';
import type {
  ConnectedDeviceInfo,
  LiveTelemetrySnapshot,
} from '../../services/liveTelemetry.ts';
import type {
  MissingReceiptDiagnostic,
  SystemErrorLogEntry,
} from '../../services/worklifeStore.ts';
import { SectionCloseButton } from '../../shared/components/SectionCloseButton.tsx';
import { AdminCornerHelp } from './adminCornerHelp.tsx';

export type TopologyNodeId =
  | 'apple'
  | 'android'
  | 'pc_web'
  | 'gateway'
  | 'app_server'
  | 'db'
  | 'redis'
  | 'ws_hub'
  | 'workers'
  | 'external_api'
  | 'error_rate';

export type LinkHealthState = 'healthy' | 'degraded' | 'error' | 'disconnected';

export interface ErrorDiagnosticAction {
  label: string;
  tone?: 'emerald' | 'amber' | 'sky' | 'rose';
  onClick: () => void;
}

export interface ErrorDiagnosticItem {
  id: string;
  kind: 'receipt' | 'transaction' | 'job' | 'order' | 'system_error' | 'audit';
  kindLabel: string;
  title: string;
  detail: string;
  auditCode: string;
  autoFixable?: boolean;
  onFixSingle?: () => void;
}

export interface ErrorDiagnosticReport {
  id: string;
  title: string;
  source: string;
  severity: 'critical' | 'warning' | 'info' | 'disconnected';
  whatHappened: string;
  rootCause: string;
  remediationSteps: string[];
  liveMetrics?: Array<{ label: string; value: string }>;
  errorItems?: ErrorDiagnosticItem[];
  connectedDevices?: ConnectedDeviceInfo[];
  onShowDeviceOnMap?: (device: ConnectedDeviceInfo) => void;
  onFindInAudit?: (auditCode: string) => void;
  onAutoFixAll?: () => void;
  autoFixLabel?: string;
  timestampIso?: string;
  actions?: ErrorDiagnosticAction[];
}

function platformLabelAz(platform: ConnectedDeviceInfo['platform']): string {
  if (platform === 'android') return 'Android Mobil';
  if (platform === 'apple') return 'Apple iOS / Mac';
  return 'PC / Web Browser';
}

export function buildSystemErrorDiagnostic(
  err: SystemErrorLogEntry,
  options?: {
    actions?: ErrorDiagnosticAction[];
    errorItems?: ErrorDiagnosticItem[];
    onFindInAudit?: (code: string) => void;
    onAutoFixAll?: () => void;
  }
): ErrorDiagnosticReport {
  const srcLower = (err.source || '').toLowerCase();
  const titleLower = (err.title || '').toLowerCase();
  const isNetwork =
    srcLower.includes('network') ||
    srcLower.includes('şəbəkə') ||
    titleLower.includes('əlaqə') ||
    titleLower.includes('sinx');
  const isReceipt =
    titleLower.includes('qaimə') || titleLower.includes('çek') || srcLower.includes('receipt');
  const isAuth =
    titleLower.includes('giriş') || titleLower.includes('token') || srcLower.includes('auth');

  let rootCause =
    'Modulun icrası zamanı gözlənilməz texniki cavab, natamam məlumat və ya xarici xidmət gecikməsi baş verib.';
  let remediationSteps: string[] = [
    'Aşağıdakı xəta kodunu (seriya nömrəsini) kopyalayıb Audit Jurnalının axtarış bölməsində yoxlayın.',
    'Səhifəni yeniləyib (Sinxronlaşdır) eyni əməliyyatın təkrarlanıb-təkrarlanmadığını yoxlayın.',
    'Bərpa edilə bilən xətalar üçün "Avtomatik Düzəlt" düyməsini sıxın.',
  ];

  if (isNetwork) {
    rootCause =
      'Brauzer/mobil tətbiqlə əsas server (/api/v1/state) arasında internet kəsintisi, DNS ləngiməsi və ya serverin müvəqqəti yenidən başlaması baş verib.';
    remediationSteps = [
      'İnternet bağlantısının stabil olduğunu və VPN/firewall bloklaması olmadığını yoxlayın.',
      '"Avtomatik Düzəlt" və ya "Yenidən Sinxronlaşdır" düyməsi ilə canlı bağlantını bərpa edin.',
      'Canlı Sistem Topologiyasında API Gateway və WS Hub xətlərinin yaşıl (Normal) rəngə qayıtdığına əmin olun.',
    ];
  } else if (isReceipt) {
    rootCause =
      'Cüzdan və ya material sifarişi əməliyyatı yekunlaşıb, lakin rəsmi çek/qaimə sənəd qeydi sinxronizasiya zamanı yaradılmayıb.';
    remediationSteps = [
      'Aşağıdakı qaimə / seriya kodunu kopyalayıb Audit Jurnalında tapın.',
      '"Avtomatik Düzəlt" və ya "Qaiməni Bərpa Et" düyməsi ilə rəsmi sənədi yenidən yaradın.',
      'Bərpadan sonra Audit Jurnalında yeni sənəd möhürünü təsdiqləyin.',
    ];
  } else if (isAuth) {
    rootCause =
      'Sessiya müddəti bitib, icazə səviyyəsi (RBAC) kifayət etmir və ya token doğrulaması uğursuz olub.';
    remediationSteps = [
      'Yetkiləndir & Vəzifələndir bölməsində əməkdaşın aktiv icazələrini yoxlayın.',
      'Audit kodu ilə jurnalda giriş cəhdinin mənbəyini araşdırın.',
      'İstifadəçidən yenidən daxil olmasını xahiş edin.',
    ];
  }

  const fallbackItem: ErrorDiagnosticItem = {
    id: err.id,
    kind: 'system_error',
    kindLabel: 'Sistem Xətası',
    title: err.title,
    detail: err.details || err.source,
    auditCode: err.id,
    autoFixable: true,
  };

  return {
    id: `diag_err_${err.id}`,
    title: err.title,
    source: err.source || 'Sistem',
    severity: err.severity === 'critical' ? 'critical' : 'warning',
    whatHappened: err.details || err.title,
    rootCause,
    remediationSteps,
    errorItems: options?.errorItems && options.errorItems.length > 0 ? options.errorItems : [fallbackItem],
    onFindInAudit: options?.onFindInAudit,
    onAutoFixAll: options?.onAutoFixAll,
    timestampIso: err.createdAtIso,
    actions: options?.actions,
  };
}

export function buildMissingReceiptDiagnostic(
  m: MissingReceiptDiagnostic,
  options?: {
    actions?: ErrorDiagnosticAction[];
    onFindInAudit?: (code: string) => void;
    onAutoFixAll?: () => void;
    onFixSingle?: () => void;
  }
): ErrorDiagnosticReport {
  return {
    id: `diag_receipt_${m.id}`,
    title: m.title,
    source: 'Maliyyə & Qaimə Nəzarəti',
    severity: 'critical',
    whatHappened: `Çatışmayan rəsmi sənəd aşkarlandı: ${m.title} (${m.amountAzn} AZN).`,
    rootCause:
      m.reason ||
      'Əməliyyat qeydə alınıb, lakin uyğun rəsmi elektron qaimə/çek sənədi bazada tapılmayıb.',
    remediationSteps: [
      `Aşağıdakı sənəd kodunu (${m.entityId}) kopyalayıb Audit Jurnalının axtarış bölməsində yoxlayın.`,
      'Aşağıdakı "Avtomatik Düzəlt" və ya "Qaiməni Bərpa Et" düyməsi ilə rəsmi sənədi dərhal yaradın.',
      'Bərpa olunduqdan sonra Maliyyə & Qaimələr siyahısında sənədin mövcudluğunu təsdiqləyin.',
    ],
    errorItems: [
      {
        id: m.id,
        kind: 'receipt',
        kindLabel: 'Qaimə / Çek',
        title: m.title,
        detail: `${m.reason} · ${m.actorName || m.actorUid || 'İstifadəçi'} · ${m.amountAzn} AZN`,
        auditCode: m.entityId,
        autoFixable: true,
        onFixSingle: options?.onFixSingle,
      },
    ],
    onFindInAudit: options?.onFindInAudit,
    onAutoFixAll: options?.onAutoFixAll,
    actions: options?.actions,
  };
}

export function buildAuditChainDiagnostic(options?: {
  actions?: ErrorDiagnosticAction[];
  onFindInAudit?: (code: string) => void;
  onAutoFixAll?: () => void;
}): ErrorDiagnosticReport {
  return {
    id: 'diag_audit_chain',
    title: 'Audit Zənciri Tamlığı Xəbərdarlığı',
    source: 'Kriptoqrafik Audit Jurnalı',
    severity: 'critical',
    whatHappened:
      'Audit jurnalının heş (hash) zəncirində ardıcıllıq və ya imza uyğunsuzluğu aşkarlanıb.',
    rootCause:
      'Brauzer yaddaşının qismən silinməsi, iki cihazda köhnə/yeni audit tarixçəsinin kəsişməsi və ya jurnal qeydinin xarici müdaxilə ilə dəyişdirilməsi ola bilər.',
    remediationSteps: [
      '"Auditdə Tap →" düyməsi ilə son ardıcıllıq qeydlərini yoxlayın.',
      'İki cihazdan eyni anda əməliyyat gedibsə server sinxronizasiyasını yeniləyin.',
      'Təsdiqlənməmiş dəyişiklik aşkarlanarsa SuperAdmin təhlükəsizlik yoxlaması aparın.',
    ],
    errorItems: [
      {
        id: 'audit_chain_warn',
        kind: 'audit',
        kindLabel: 'Audit Zənciri',
        title: 'Kriptoqrafik zəncir xəbərdarlığı',
        detail: 'Hash ardıcıllığında uyğunsuzluq aşkarlandı.',
        auditCode: 'AUDIT_CHAIN',
      },
    ],
    onFindInAudit: options?.onFindInAudit,
    onAutoFixAll: options?.onAutoFixAll,
    actions: options?.actions,
  };
}

export function buildTopologyNodeDiagnostic(params: {
  nodeId: TopologyNodeId;
  state: LinkHealthState;
  telemetry: LiveTelemetrySnapshot;
  unresolvedErrorsCount: number;
  missingReceiptsCount: number;
  errorItems?: ErrorDiagnosticItem[];
  onShowDeviceOnMap?: (device: ConnectedDeviceInfo) => void;
  onFindInAudit?: (code: string) => void;
  onAutoFixAll?: () => void;
  actions?: ErrorDiagnosticAction[];
}): ErrorDiagnosticReport {
  const {
    nodeId,
    state,
    telemetry,
    unresolvedErrorsCount,
    missingReceiptsCount,
    errorItems = [],
    onShowDeviceOnMap,
    onFindInAudit,
    onAutoFixAll,
    actions,
  } = params;
  const { pcWeb, android, apple, totalDevices } = telemetry.onlinePlatforms;
  const allDevices = telemetry.connectedDevices || [];
  const filteredDevices =
    nodeId === 'pc_web'
      ? allDevices.filter((d) => d.platform === 'pc_web')
      : nodeId === 'android'
        ? allDevices.filter((d) => d.platform === 'android')
        : nodeId === 'apple'
          ? allDevices.filter((d) => d.platform === 'apple')
          : allDevices;

  const severity: ErrorDiagnosticReport['severity'] =
    state === 'error'
      ? 'critical'
      : state === 'degraded'
        ? 'warning'
        : state === 'disconnected'
          ? 'disconnected'
          : 'info';

  const relevantErrors =
    nodeId === 'workers'
      ? errorItems.filter((i) => i.kind === 'receipt' || i.kind === 'order')
      : nodeId === 'error_rate' || nodeId === 'gateway' || nodeId === 'external_api' || nodeId === 'db'
        ? errorItems
        : [];

  const commonExtras = {
    connectedDevices: filteredDevices,
    onShowDeviceOnMap,
    onFindInAudit,
    onAutoFixAll: relevantErrors.length > 0 || nodeId === 'error_rate' ? onAutoFixAll : undefined,
    errorItems: relevantErrors.length > 0 ? relevantErrors : undefined,
    actions,
  };

  switch (nodeId) {
    case 'pc_web':
      return {
        id: 'topo_pc_web',
        title: 'PC / Web Browser Qovşağı',
        source: 'İstifadəçi Platforması',
        severity,
        whatHappened:
          pcWeb > 0
            ? `Hazırda kompüter brauzerindən ${pcWeb} aktiv cihaz (o cümlədən cari sessiyanız) canlı olaraq qoşuludur.`
            : 'Hazırda aktiv PC / Web brauzer bağlantısı qeydə alınmayıb.',
        rootCause:
          pcWeb > 0
            ? 'Brauzer SSE (/api/v1/state/stream) və /api/v1/telemetry sorğuları ilə real vaxtda serverə qoşuludur.'
            : 'Heç bir kompüter brauzeri serverə aktiv heartbeat göndərmir və ya internet əlaqəsi kəsilib.',
        remediationSteps:
          pcWeb > 0
            ? [
                'Aşağıdakı siyahıdan cihazın IP ünvanını görüb "Xəritədə yerini göstər" düyməsi ilə mövqeyini açın.',
                'Əlaqə normal işləyir, əlavə müdaxilə tələb olunmur.',
              ]
            : [
                'Brauzerdə səhifəni yeniləyin və internet bağlantısını yoxlayın.',
                'Serverin (localhost:5179 və ya Render) aktiv olduğuna əmin olun.',
              ],
        liveMetrics: [
          { label: 'Onlayn PC', value: String(pcWeb) },
          { label: 'Ping', value: `${telemetry.pingMs} ms` },
          { label: 'Status', value: state === 'disconnected' ? 'Əlaqə yoxdur' : 'Normal' },
        ],
        ...commonExtras,
      };

    case 'android':
      return {
        id: 'topo_android',
        title: 'Android Mobile Qovşağı',
        source: 'Mobil Tətbiq (APK)',
        severity,
        whatHappened:
          android > 0
            ? `Hazırda ${android} Android cihazı / mobil tətbiq canlı olaraq platformaya qoşuludur.`
            : 'Hazırda serverdə aktiv Android cihazı / mobil tətbiq sessiyası aşkarlanmayıb (0 onlayn).',
        rootCause:
          android > 0
            ? 'Android tətbiqi real platform=android heartbeat və SSE kanalı ilə sinxron işləyir.'
            : 'Ya hazırda Android tətbiqi açıq deyil, ya da tətbiqdəki bulud sinxronizasiyası fərqli/köhnə server ünvanına bağlanır.',
        remediationSteps:
          android > 0
            ? [
                'Aşağıdakı siyahıdan Android cihazının IP ünvanını yoxlayıb xəritədə yerini göstərə bilərsiniz.',
              ]
            : [
                'Android mobil tətbiqini açın və internetə qoşulu olduğunu yoxlayın.',
                'Mobil tətbiqin eyni serverə (https://worklife-app.onrender.com/) qoşulduğunu təsdiqləyin.',
              ],
        liveMetrics: [
          { label: 'Onlayn Android', value: String(android) },
          { label: 'Ping', value: `${telemetry.pingMs + 4} ms` },
          { label: 'Status', value: android > 0 ? 'Aktiv' : 'Gözləyir' },
        ],
        ...commonExtras,
      };

    case 'apple':
      return {
        id: 'topo_apple',
        title: 'Apple iOS / Mac Qovşağı',
        source: 'Gələcək Platforma',
        severity: apple > 0 ? severity : 'disconnected',
        whatHappened:
          apple > 0
            ? `${apple} Apple/Safari cihazı brauzer üzərindən qoşuludur.`
            : 'Apple iOS / macOS platformasına hələ çıxışımız yoxdur və qoşulmuş cihaz qeydə alınmayıb.',
        rootCause:
          apple > 0
            ? 'İstifadəçi iPhone/iPad və ya macOS cihazından veb versiyaya daxil olub.'
            : 'WorkLife-ın rəsmi iOS App Store tətbiqi gələcək mərhələdə planlaşdırılıb; hazırda yalnız Web və Android aktivdir.',
        remediationSteps: [
          'Bu status normaldır — heç bir sistem xətası yoxdur.',
          'Gələcəkdə Apple App Store çıxışı açıldıqda bu xətt avtomatik yaşıl (Normal) rəngə keçəcək.',
        ],
        liveMetrics: [
          { label: 'Onlayn Apple', value: String(apple) },
          { label: 'Plan', value: 'Gələcək mərhələ' },
          { label: 'Status', value: apple > 0 ? 'Veb Aktiv' : 'Çıxış yoxdur' },
        ],
        ...commonExtras,
      };

    case 'gateway':
      return {
        id: 'topo_gateway',
        title: 'API Gateway (/api/v1/*)',
        source: 'Şəbəkə Girişi',
        severity,
        whatHappened:
          state === 'error'
            ? `Gateway üzərində ${unresolvedErrorsCount} açıq xəta qeydə alınıb.`
            : state === 'degraded'
              ? `API cavab müddəti artıb (${telemetry.apiAvgMs} ms).`
              : state === 'disconnected'
                ? 'API Gateway ilə bağlantı kəsilib.'
                : `API Gateway normal işləyir (${telemetry.reqPerSec} req/s).`,
        rootCause:
          state === 'error'
            ? 'Ardıcıl HTTP 5xx / sinxronizasiya uğursuzluğu və ya həll olunmamış sistem xətaları mövcuddur.'
            : state === 'degraded'
              ? 'Yüksək sorğu yükü, xarici marşrut/geocoding gecikməsi və ya yavaş internet bağlantısı.'
              : state === 'disconnected'
                ? 'Server əlçatmazdır və ya istifadəçi cihazı oflayn rejimdədir.'
                : 'Bütün API sorğuları normal HTTP 200 statusu ilə cavablandırılır.',
        remediationSteps: [
          'Aşağıdakı xəta siyahısındakı kodu kopyalayıb Audit Jurnalında araşdırın.',
          'Qoşulu cihazların IP və mövqelərini xəritədən yoxlayın.',
          'Bərpa üçün "Avtomatik Düzəlt" düyməsini sıxın.',
        ],
        liveMetrics: [
          { label: 'Sorğu/san', value: `${telemetry.reqPerSec} req/s` },
          { label: 'p95 / Ort.', value: `${telemetry.apiAvgMs} ms` },
          { label: 'Açıq Xəta', value: String(unresolvedErrorsCount) },
        ],
        ...commonExtras,
      };

    case 'app_server':
      return {
        id: 'topo_app_server',
        title: 'App Server (Express + React)',
        source: 'Tətbiq Nüvəsi',
        severity,
        whatHappened:
          state === 'error'
            ? `Server resursu kritik həddədir (CPU ${telemetry.cpuPercent}%, RAM ${telemetry.ramPercent}%).`
            : state === 'degraded'
              ? `Server yük altında işləyir (CPU ${telemetry.cpuPercent}%, RAM ${telemetry.ramPercent}%).`
              : `App Server sabit və sağlam işləyir (CPU ${telemetry.cpuPercent}%, RAM ${telemetry.ramPercent}%).`,
        rootCause:
          state === 'error' || state === 'degraded'
            ? 'Çoxsaylı paralel sinxronizasiya sorğuları, böyük yaddaş payload-ı və ya konteyner limitinin dolması.'
            : 'CPU və RAM istifadəsi normal diapazondadır.',
        remediationSteps: [
          'Aktiv cihaz və IP siyahısını yoxlayın.',
          'Əgər RAM dolubsa serveri yenidən başladın və ya planı genişləndirin.',
        ],
        liveMetrics: [
          { label: 'CPU', value: `${telemetry.cpuPercent}%` },
          { label: 'RAM', value: `${telemetry.ramPercent}%` },
          { label: 'Uptime', value: `${telemetry.uptimePercent}%` },
        ],
        ...commonExtras,
      };

    case 'db':
      return {
        id: 'topo_db',
        title: 'Baza / State Store (CRDT)',
        source: 'Məlumat Saxlanması',
        severity,
        whatHappened:
          state === 'error'
            ? `Baza sağlamlıq dərəcəsi aşağı düşüb (${telemetry.dbHealthPercent}%).`
            : state === 'degraded'
              ? `Baza cavab gecikməsi yüksəlib (${telemetry.dbLatencyMs} ms).`
              : `Baza stabil işləyir (${telemetry.dbHealthPercent}% Up · ${telemetry.dbLatencyMs} ms).`,
        rootCause:
          state === 'healthy'
            ? 'Oxuma/yazma əməliyyatları və CRDT birləşməsi problemsiz icra olunur.'
            : 'Yüksək paralel yazma əməliyyatı, həll olunmamış xətalar və ya disk/yaddaş gecikməsi.',
        remediationSteps: [
          'Xətalı sənəd kodlarını kopyalayıb Audit Jurnalında yoxlayın.',
          'Sinxronizasiya versiyasının (v' + telemetry.stateVersion + ') yeniləndiyini təsdiqləyin.',
        ],
        liveMetrics: [
          { label: 'Sağlamlıq', value: `${telemetry.dbHealthPercent}%` },
          { label: 'Gecikmə', value: `${telemetry.dbLatencyMs} ms` },
          { label: 'Sorğu/san', value: `${telemetry.dbQueriesPerSec}/s` },
        ],
        ...commonExtras,
      };

    case 'redis':
      return {
        id: 'topo_redis',
        title: 'Keş / Sync Cache Layer',
        source: 'Sürətli Oxuma Qatı',
        severity,
        whatHappened:
          state === 'degraded'
            ? `Keş uğur faizi (Hit Rate) aşağıdır: ${telemetry.cacheHitRatePercent}%.`
            : `Keş optimal işləyir: ${telemetry.cacheHitRatePercent}% Hit (${telemetry.cacheLatencyMs} ms).`,
        rootCause:
          state === 'degraded'
            ? 'Tez-tez dəyişən məlumatlar və ya yeni cihaz qoşulması səbəbindən keş yenidən qurulur.'
            : 'Dəyişməmiş state sorğuları birbaşa keşdən qaytarıldığı üçün server yükü minimaldır.',
        remediationSteps: [
          'Keş faizi 30%-dən aşağı düşdükdə server və client poll intervallarını yoxlayın.',
          'Davamlı aşağıdırsa səhifəni bir dəfə yenidən sinxronlaşdırın.',
        ],
        liveMetrics: [
          { label: 'Hit Rate', value: `${telemetry.cacheHitRatePercent}%` },
          { label: 'Gecikmə', value: `${telemetry.cacheLatencyMs} ms` },
          { label: 'Həcm', value: `${telemetry.cacheMb} MB` },
        ],
        ...commonExtras,
      };

    case 'ws_hub':
      return {
        id: 'topo_ws_hub',
        title: 'WebSocket / SSE Hub',
        source: 'Real-Vaxt Yayım',
        severity,
        whatHappened:
          state === 'disconnected'
            ? 'Canlı SSE / WebSocket axını hazırda bağlı deyil.'
            : `Real-vaxt yayım mərkəzi aktivdir (${totalDevices} aktiv cihaz · ${telemetry.pingMs} ms ping).`,
        rootCause:
          state === 'disconnected'
            ? 'Şəbəkə proxy-si uzunömürlü SSE bağlantısını kəsib, server yenidən başlayıb və ya lokal test rejimindədir.'
            : 'Bütün qoşulmuş PC və mobil cihazlar anlıq yeniləmələri qəbul edir.',
        remediationSteps: [
          'Aşağıdakı qoşulu cihazların IP və xəritə mövqelərini nəzərdən keçirin.',
          'Əgər kanal bağlıdırsa "Yenidən Sinxronlaşdır" düyməsini sıxın.',
        ],
        liveMetrics: [
          { label: 'Aktiv Cihaz', value: String(totalDevices) },
          { label: 'SSE Kanal', value: telemetry.sseConnected ? 'Qoşuludur' : 'Gözləyir' },
          { label: 'Ping', value: `${telemetry.pingMs} ms` },
        ],
        ...commonExtras,
      };

    case 'workers':
      return {
        id: 'topo_workers',
        title: 'Workers & Sənəd Növbəsi',
        source: 'Arxa Plan Prosesləri',
        severity,
        whatHappened:
          missingReceiptsCount > 0
            ? `Sənəd növbəsində ${missingReceiptsCount} çatışmayan / gözləyən qaimə var.`
            : 'Bütün arxa plan prosesləri və qaimə növbəsi təmizdir (0 backlog).',
        rootCause:
          missingReceiptsCount > 0
            ? 'Əməliyyat qeydə alınarkən avtomatik qaimə generasiyası natamam qalıb.'
            : 'Heç bir gözləyən və ya ilişmiş tapşırıq yoxdur.',
        remediationSteps:
          missingReceiptsCount > 0
            ? [
                'Aşağıdakı qaimə kodunu kopyalayıb Audit Jurnalında yoxlayın.',
                '"Avtomatik Düzəlt" düyməsi ilə bütün çatışmayan qaimələri bərpa edin.',
              ]
            : ['Növbə təmizdir, əlavə addım tələb olunmur.'],
        liveMetrics: [
          { label: 'Gözləyən Qaimə', value: String(missingReceiptsCount) },
          { label: 'Status', value: missingReceiptsCount > 0 ? 'Diqqət' : '0 backlog' },
        ],
        ...commonExtras,
      };

    case 'external_api':
      return {
        id: 'topo_external_api',
        title: 'Xarici API (OSRM / Xəritə / Sync)',
        source: 'Xarici İnteqrasiya',
        severity,
        whatHappened:
          unresolvedErrorsCount > 0
            ? `Xarici xidmət və ya API səviyyəsində ${unresolvedErrorsCount} açıq xəta var.`
            : 'Xarici API əlaqələri normaldır (OSRM marşrut & xəritə xidmətləri aktivdir).',
        rootCause:
          unresolvedErrorsCount > 0
            ? 'OSRM marşrut serveri, nominatim ünvan xidməti və ya şəbəkə sinxronizasiyasında müvəqqəti cavab xətası yaranıb.'
            : 'Bütün xarici sorğular gözlənilən vaxtda cavablanır.',
        remediationSteps: [
          'Aşağıdakı xəta kodunu kopyalayıb Audit Jurnalında araşdırın.',
          'İnternet kəsilərsə daxili oflayn Bakı/Azərbaycan xəritəsi avtomatik işləməyə davam edir.',
          '"Avtomatik Düzəlt" ilə həll edilə bilən xətaları bağlayın.',
        ],
        liveMetrics: [
          { label: 'Açıq Xəta', value: String(unresolvedErrorsCount) },
          { label: 'API Ort.', value: `${telemetry.apiAvgMs} ms` },
        ],
        ...commonExtras,
      };

    case 'error_rate': {
      const totalIssues = unresolvedErrorsCount + missingReceiptsCount;
      return {
        id: 'topo_error_rate',
        title: 'Xəta / 5xx Dərəcəsi Analizi',
        source: 'Ümumi Sistem Diaqnostikası',
        severity: totalIssues > 0 ? 'critical' : 'info',
        whatHappened:
          totalIssues > 0
            ? `Hazırda sistemdə cəmi ${totalIssues} açıq problem (${unresolvedErrorsCount} sistem xətası/xəbərdarlıq, ${missingReceiptsCount} çatışmayan qaimə) mövcuddur.`
            : 'Hazırda heç bir sistem xətası və ya çatışmayan qaimə yoxdur (100% uğurlu).',
        rootCause:
          totalIssues > 0
            ? 'Xətalar əsasən sinxronlaşmamış qaimələrdən, ardıcıl şəbəkə kəsintilərindən və ya audit zənciri xəbərdarlığından qaynaqlanır.'
            : 'Bütün modullar və əlaqələr sinxron işləyir.',
        remediationSteps:
          totalIssues > 0
            ? [
                'Hər bir xətalı sənədin kodunu (seriya nömrəsini) kopyalayıb Audit Jurnalında axtarın.',
                'Qoşulu cihazların IP ünvanlarını və xəritə mövqelərini nəzərdən keçirin.',
                'Bütün bərpa olunan xətaları "Avtomatik Düzəlt" düyməsi ilə bir kliklə həll edin.',
              ]
            : ['Sistem tam sağlamdır. Müntəzəm izləməyə davam edin.'],
        liveMetrics: [
          { label: 'Açıq Xəta', value: String(unresolvedErrorsCount) },
          { label: 'Çatışmayan Qaimə', value: String(missingReceiptsCount) },
          { label: 'Aktiv Cihaz', value: String(totalDevices) },
        ],
        ...commonExtras,
      };
    }
  }
}

export function AdminErrorDiagnosticsModal({
  report,
  onClose,
  onShowToast,
}: {
  report: ErrorDiagnosticReport | null;
  onClose: () => void;
  onShowToast?: (msg: string) => void;
}) {
  useEffect(() => {
    if (!report) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [report, onClose]);

  if (!report) return null;

  const badgeMeta =
    report.severity === 'critical'
      ? {
          label: 'Kritik Xəta / Diqqət',
          border: '#EF4444',
          badgeClass: 'bg-rose-950/80 border-rose-500 text-rose-200',
          icon: AlertTriangle,
        }
      : report.severity === 'warning'
        ? {
            label: 'Xəbərdarlıq / Yükdə',
            border: '#F59E0B',
            badgeClass: 'bg-amber-950/80 border-amber-500 text-amber-200',
            icon: AlertTriangle,
          }
        : report.severity === 'disconnected'
          ? {
              label: 'Əlaqə Yoxdur / Aktiv Deyil',
              border: '#64748B',
              badgeClass: 'bg-slate-800 border-slate-500 text-slate-200',
              icon: WifiOff,
            }
          : {
              label: 'Normal İşləyir',
              border: '#10B981',
              badgeClass: 'bg-emerald-950/80 border-emerald-500 text-emerald-200',
              icon: CheckCircle2,
            };
  const BadgeIcon = badgeMeta.icon;

  const copyText = async (text: string, msg: string) => {
    try {
      await navigator.clipboard.writeText(text);
      onShowToast?.(msg);
    } catch {
      onShowToast?.('Kopyalama dəstəklənmir');
    }
  };

  const handleCopyDiagnostic = async () => {
    const itemLines =
      report.errorItems && report.errorItems.length > 0
        ? `\nXəta kodları:\n${report.errorItems
            .map((it) => `   - [${it.kindLabel}] ${it.title} | Kod: ${it.auditCode}`)
            .join('\n')}`
        : '';
    const text = [
      `[${report.source}] ${report.title}`,
      `1) Nədir: ${report.whatHappened}`,
      `2) Yaranma səbəbi: ${report.rootCause}`,
      `3) Həll addımları:\n${report.remediationSteps.map((s, i) => `   ${i + 1}. ${s}`).join('\n')}`,
      itemLines,
    ]
      .filter(Boolean)
      .join('\n');
    await copyText(text, 'Diaqnostika məlumatı kopyalandı');
  };

  const modalNode = (
    <div
      data-testid="admin-error-diagnostics-modal"
      role="dialog"
      aria-modal="true"
      aria-label={report.title}
      onClick={(e) => {
        e.stopPropagation();
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[90] bg-slate-950/85 backdrop-blur-xs flex items-center justify-center p-3"
    >
      <div
        className="relative w-full max-w-2xl rounded-2xl bg-[#0B1220] border-2 text-slate-100 shadow-2xl overflow-hidden"
        style={{ borderColor: badgeMeta.border }}
        onClick={(e) => e.stopPropagation()}
      >
        <AdminCornerHelp k="error_diagnostics_modal" className="top-1.5 left-1.5" />
        {/* Header */}
        <div className="flex items-start justify-between gap-2 pl-6 pr-3.5 py-3 border-b border-slate-800 bg-[#0E1729]">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[9.5px] font-black uppercase tracking-wider ${badgeMeta.badgeClass}`}
              >
                <BadgeIcon className="w-3 h-3" />
                {badgeMeta.label}
              </span>
              <span className="text-[10px] font-bold text-slate-400">{report.source}</span>
              {report.errorItems && report.errorItems.length > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-rose-950 border border-rose-500/60 text-rose-200 text-[9.5px] font-black">
                  Cəmi: {report.errorItems.length}
                </span>
              )}
            </div>
            <h3 className="font-display text-sm font-black text-white leading-snug">
              {report.title}
            </h3>
          </div>
          <SectionCloseButton
            testId="error-diagnostics-close-btn"
            variant="dark"
            label="Diaqnostika pəncərəsini bağla"
            onClick={onClose}
          />
        </div>

        {/* Body */}
        <div className="p-4 space-y-2.5 text-xs max-h-[75vh] overflow-y-auto wl-desktop-scroll">
          {report.liveMetrics && report.liveMetrics.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {report.liveMetrics.map((m) => (
                <div
                  key={m.label}
                  className="px-2.5 py-1.5 rounded-xl bg-[#111B2E] border border-slate-700/80"
                >
                  <p className="text-[9.5px] text-slate-400">{m.label}</p>
                  <p className="text-xs font-black font-mono text-white">{m.value}</p>
                </div>
              ))}
            </div>
          )}

          {/* Specific Error Items & Copyable Audit Codes */}
          {report.errorItems && report.errorItems.length > 0 && (
            <div
              data-testid="error-diag-items-list"
              className="p-3 rounded-xl bg-[#1D0F16] border border-rose-500/50 space-y-2"
            >
              <p className="text-[10.5px] font-black uppercase tracking-wide text-rose-300 inline-flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5" />
                Aşkarlanan Xətalar və Sənədlər ({report.errorItems.length})
              </p>
              <div className="space-y-1.5 max-h-48 overflow-y-auto wl-desktop-scroll pr-1">
                {report.errorItems.map((item) => (
                  <div
                    key={item.id}
                    className="p-2.5 rounded-xl bg-[#0B1220] border border-rose-500/35 space-y-1.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="px-1.5 py-0.5 rounded bg-rose-950 border border-rose-500/50 text-rose-200 text-[9px] font-black shrink-0">
                          {item.kindLabel}
                        </span>
                        <span className="font-extrabold text-white truncate">{item.title}</span>
                      </div>
                    </div>
                    <p className="text-[10.5px] text-slate-300">{item.detail}</p>
                    <div className="flex flex-wrap items-center justify-between gap-1.5 pt-0.5">
                      <code className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 font-mono text-[10px] text-amber-300 select-all">
                        Kod: {item.auditCode}
                      </code>
                      <div className="flex flex-wrap items-center gap-1">
                        <button
                          type="button"
                          data-testid={`error-diag-copy-code-${item.id}`}
                          onClick={() =>
                            void copyText(item.auditCode, `Kod kopyalandı: ${item.auditCode}`)
                          }
                          className="!min-w-0 h-6 px-2 rounded-lg bg-slate-800 border border-slate-600 text-slate-200 text-[9.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Copy className="w-2.5 h-2.5" /> Kodu Kopyala
                        </button>
                        {report.onFindInAudit && (
                          <button
                            type="button"
                            data-testid={`error-diag-find-audit-${item.id}`}
                            onClick={() => {
                              report.onFindInAudit?.(item.auditCode);
                              onClose();
                            }}
                            className="!min-w-0 h-6 px-2 rounded-lg bg-sky-600/30 border border-sky-400/60 text-sky-200 text-[9.5px] font-black inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Search className="w-2.5 h-2.5" /> Auditdə Tap →
                          </button>
                        )}
                        {item.onFixSingle && (
                          <button
                            type="button"
                            onClick={() => {
                              item.onFixSingle?.();
                              onClose();
                            }}
                            className="!min-w-0 h-6 px-2 rounded-lg bg-emerald-600/35 border border-emerald-400/60 text-emerald-200 text-[9.5px] font-black cursor-pointer"
                          >
                            Düzəlt
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Connected Devices, IP Addresses & "Xəritədə yerini göstər" */}
          {report.connectedDevices && (
            <div
              data-testid="error-diag-devices-list"
              className="p-3 rounded-xl bg-[#0D1A2B] border border-sky-500/40 space-y-2"
            >
              <p className="text-[10.5px] font-black uppercase tracking-wide text-sky-300 inline-flex items-center gap-1.5">
                <Smartphone className="w-3.5 h-3.5" />
                Qoşulu Cihazlar &amp; IP Ünvanları ({report.connectedDevices.length})
              </p>
              {report.connectedDevices.length === 0 ? (
                <p className="text-[11px] text-slate-400">
                  Hazırda bu bölməyə qoşulu aktiv cihaz yoxdur.
                </p>
              ) : (
                <div className="space-y-1.5 max-h-44 overflow-y-auto wl-desktop-scroll pr-1">
                  {report.connectedDevices.map((dev) => (
                    <div
                      key={dev.clientId}
                      className="p-2 rounded-xl bg-[#08121E] border border-slate-700/80 flex flex-wrap items-center justify-between gap-2 text-[10.5px]"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-extrabold text-white">
                            {platformLabelAz(dev.platform)}
                          </span>
                          <span className="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-600 font-mono text-[9.5px] text-emerald-300">
                            IP: {dev.ip}
                          </span>
                          {dev.connectedViaSse && (
                            <span className="px-1.5 py-0.5 rounded bg-emerald-950 text-emerald-300 text-[9px] font-bold">
                              ● Canlı
                            </span>
                          )}
                        </div>
                        <p className="text-[9.5px] text-slate-400 truncate">
                          {dev.userAgentShort} · {dev.cityLabel}
                        </p>
                      </div>
                      {report.onShowDeviceOnMap && (
                        <div className="relative shrink-0">
                          <AdminCornerHelp k="device_show_on_map" className="top-0.5 left-0.5" />
                          <button
                            type="button"
                            data-testid={`diag-device-map-btn-${dev.clientId}`}
                            onClick={() => {
                              report.onShowDeviceOnMap?.(dev);
                              onClose();
                            }}
                            className="!min-w-0 h-7 pl-4 pr-2.5 rounded-lg bg-sky-600/30 border border-sky-400/70 hover:bg-sky-600/45 text-sky-100 text-[10px] font-black inline-flex items-center gap-1 cursor-pointer"
                          >
                            <MapPin className="w-3 h-3" /> Xəritədə yerini göstər
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="p-3 rounded-xl bg-[#111B2E] border border-sky-500/40 space-y-1">
            <p className="text-[10.5px] font-black uppercase tracking-wide text-sky-300 inline-flex items-center gap-1.5">
              <Info className="w-3.5 h-3.5" />
              1. Xəta / Vəziyyət Nədir?
            </p>
            <p className="text-slate-100 leading-relaxed">{report.whatHappened}</p>
          </div>

          <div className="p-3 rounded-xl bg-[#1A160B] border border-amber-500/45 space-y-1">
            <p className="text-[10.5px] font-black uppercase tracking-wide text-amber-300 inline-flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5" />
              2. Yaranma Səbəbi
            </p>
            <p className="text-amber-100/95 leading-relaxed">{report.rootCause}</p>
          </div>

          <div className="p-3 rounded-xl bg-[#0B2420] border border-emerald-500/45 space-y-1.5">
            <p className="text-[10.5px] font-black uppercase tracking-wide text-emerald-300 inline-flex items-center gap-1.5">
              <Wrench className="w-3.5 h-3.5" />
              3. Aradan Qaldırmaq Üçün Addımlar
            </p>
            <ol className="space-y-1 text-[11.5px] text-emerald-100/95 list-decimal pl-4">
              {report.remediationSteps.map((step, idx) => (
                <li key={idx} className="leading-relaxed">
                  {step}
                </li>
              ))}
            </ol>
          </div>

          {report.timestampIso && (
            <p className="text-[10px] font-mono text-slate-400">
              Vaxt möhürü: {new Date(report.timestampIso).toLocaleString('az-AZ')}
            </p>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-4 py-2.5 border-t border-slate-800 bg-[#0E1729] flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {report.onAutoFixAll && (
              <div className="relative">
                <AdminCornerHelp k="error_autofix" className="top-0.5 left-0.5" />
                <button
                  type="button"
                  data-testid="error-diag-autofix-btn"
                  onClick={() => {
                    report.onAutoFixAll?.();
                    onClose();
                  }}
                  className="!min-w-0 h-8 pl-4 pr-3 rounded-xl bg-emerald-600/35 border border-emerald-400/80 hover:bg-emerald-600/50 text-emerald-100 text-[11px] font-black inline-flex items-center gap-1 cursor-pointer"
                >
                  <Zap className="w-3.5 h-3.5" />
                  {report.autoFixLabel || 'Avtomatik Düzəlt'}
                </button>
              </div>
            )}
            {report.actions?.map((act, idx) => {
              const cls =
                act.tone === 'emerald'
                  ? 'bg-emerald-600/30 border-emerald-400/70 text-emerald-200 hover:bg-emerald-600/45'
                  : act.tone === 'amber'
                    ? 'bg-amber-600/30 border-amber-400/70 text-amber-200 hover:bg-amber-600/45'
                    : act.tone === 'rose'
                      ? 'bg-rose-600/30 border-rose-400/70 text-rose-200 hover:bg-rose-600/45'
                      : 'bg-sky-600/30 border-sky-400/70 text-sky-200 hover:bg-sky-600/45';
              return (
                <button
                  key={`${act.label}_${idx}`}
                  type="button"
                  onClick={() => {
                    act.onClick();
                    onClose();
                  }}
                  className={`!min-w-0 h-8 px-3 rounded-xl border text-[11px] font-extrabold cursor-pointer transition-colors ${cls}`}
                >
                  {act.label}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => void handleCopyDiagnostic()}
            className="!min-w-0 h-8 px-2.5 rounded-xl bg-slate-800 border border-slate-600 text-slate-200 text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <Copy className="w-3 h-3" /> Hamısını Kopyala
          </button>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalNode, document.body) : modalNode;
}
