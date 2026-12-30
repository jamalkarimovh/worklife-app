import type { ReactNode } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  ArrowUpDown,
  Clock,
  Cpu,
  Database,
  Gauge,
  Layers,
  Link2,
  Radio,
  RefreshCw,
  ScrollText,
  TrendingUp,
} from 'lucide-react';
import type { AuditLogEntry } from '../../core/auditLedger.ts';
import { formatTransferRate, type LiveTelemetrySnapshot } from '../../services/liveTelemetry.ts';
import type { MissingReceiptDiagnostic, SystemErrorLogEntry } from '../../services/worklifeStore.ts';
import { SectionCloseButton } from '../../shared/components/SectionCloseButton.tsx';
import { AdminCornerHelp } from './adminCornerHelp.tsx';
import {
  BigMatteSpeedometerSvg,
  LOAD_ZONES,
  resolveActiveZoneColor,
  SPEED_ZONES,
  type GaugeZone,
  type MetricDetailId,
} from './MatteSpeedometerPrimitives.tsx';
import { QuantumChronoSpeedometerSvg } from './QuantumSpeedometerPrimitives.tsx';

interface BreakdownCard {
  label: string;
  value: string;
  hint: string;
  borderColor: string;
}

interface MetricDetailSpec {
  id: MetricDetailId;
  shortTitle: string;
  title: string;
  subtitle: string;
  description: string;
  ratio: number;
  valueText: string;
  zoneText: string;
  zones: GaugeZone[];
  tickLabels: string[];
  accentHex: string;
  icon: ReactNode;
  seriesLabel: string;
  seriesUnit: string;
  seriesValues: number[];
  breakdowns: BreakdownCard[];
}

export interface AdminMetricDetailViewProps {
  metric: MetricDetailId;
  speedScore: number;
  telemetry: LiveTelemetrySnapshot;
  activeUsersCount: number;
  newUsers24hCount: number;
  registeredUsersCount: number;
  onlineUsersCount: number;
  financialOpsCount: number;
  jobsCount: number;
  activeJobsCount: number;
  ordersCount: number;
  unresolvedErrors: SystemErrorLogEntry[];
  missingReceipts: MissingReceiptDiagnostic[];
  audits: AuditLogEntry[];
  quantumMode?: boolean;
  onSelectMetric: (next: MetricDetailId) => void;
  onRefresh: () => void;
  onBack: () => void;
}

const METRIC_SWITCHER_ITEMS: Array<{ id: MetricDetailId; label: string; color: string }> = [
  { id: 'speed', label: 'Sürət İndeksi', color: '#10B981' },
  { id: 'latency', label: 'Sistem MS', color: '#38BDF8' },
  { id: 'ops', label: 'Maliyyə', color: '#FACC15' },
  { id: 'up', label: 'Göndərmə', color: '#10B981' },
  { id: 'down', label: 'Qəbul', color: '#38BDF8' },
  { id: 'ping', label: 'Ping', color: '#FACC15' },
  { id: 'cpu', label: 'CPU', color: '#38BDF8' },
  { id: 'ram', label: 'RAM', color: '#10B981' },
  { id: 'db', label: 'Baza', color: '#A855F7' },
  { id: 'ws', label: 'WebSocket', color: '#FACC15' },
  { id: 'api', label: 'API', color: '#F97316' },
  { id: 'network', label: 'Şəbəkə', color: '#EF4444' },
];

function summarizeSeries(values: number[], unit: string): { min: string; avg: string; max: string } {
  if (!values.length) {
    return { min: `0${unit}`, avg: `0${unit}`, max: `0${unit}` };
  }
  const minVal = Math.min(...values);
  const maxVal = Math.max(...values);
  const avgVal = values.reduce((acc, v) => acc + v, 0) / values.length;
  const fmt = (n: number) => (Number.isInteger(n) ? `${n}` : n.toFixed(1));
  return { min: `${fmt(minVal)}${unit}`, avg: `${fmt(avgVal)}${unit}`, max: `${fmt(maxVal)}${unit}` };
}

function getSpeedZoneLabel(score: number): string {
  if (score >= 7.8) return 'Maksimum';
  if (score >= 5.5) return 'Yaxşı';
  if (score >= 3.2) return 'Orta';
  return 'Minimum';
}

function getLoadZoneLabel(ratio: number): string {
  if (ratio <= 0.30) return 'İdeal';
  if (ratio <= 0.58) return 'Normal';
  if (ratio <= 0.80) return 'Yüksələn';
  return 'Kritik';
}

function buildMetricSpec(props: AdminMetricDetailViewProps): MetricDetailSpec {
  const {
    metric,
    speedScore,
    telemetry,
    activeUsersCount,
    newUsers24hCount,
    registeredUsersCount,
    onlineUsersCount,
    financialOpsCount,
    jobsCount,
    activeJobsCount,
    ordersCount,
    unresolvedErrors,
    missingReceipts,
  } = props;

  const clampedScore = Math.min(10, Math.max(1, Number(speedScore.toFixed(1))));
  const opsPercent = Math.max(
    18,
    Math.min(
      100,
      98 - missingReceipts.length * 10 - unresolvedErrors.length * 4 + Math.min(8, financialOpsCount)
    )
  );
  const msRatio = Math.min(0.98, Math.max(0.04, telemetry.apiAvgMs / 340));
  const pingRatio = Math.min(0.98, Math.max(0.04, telemetry.pingMs / 220));
  const upRatio = Math.min(0.98, Math.max(0.06, telemetry.upKbps / 40));
  const downRatio = Math.min(0.98, Math.max(0.06, telemetry.downKbps / 65));
  const dbRatio = Math.min(0.98, Math.max(0.08, telemetry.dbQueriesPerSec / 220));
  const wsRatio = Math.min(0.98, Math.max(0.08, (telemetry.wsActiveConnections + 8) / 220));
  const netRatio = Math.min(0.98, Math.max(0.08, telemetry.totalNetKbps / 95));

  switch (metric) {
    case 'latency':
      return {
        id: 'latency',
        shortTitle: 'Sistem MS',
        title: 'Sistem MS Dəyəri',
        subtitle: 'Sorğuların sistem daxilində ümumi cavab gecikməsi',
        description:
          'Soldan-sağa artım: aşağı gecikmə (Yaşıl/Göy) sürətli sistem, 260+ ms isə yüksək yüklənmə deməkdir.',
        ratio: msRatio,
        valueText: `${telemetry.apiAvgMs} ms`,
        zoneText: getLoadZoneLabel(msRatio),
        zones: LOAD_ZONES,
        tickLabels: ['0', '85', '170', '255', '340'],
        accentHex: '#38BDF8',
        icon: <Clock className="w-4 h-4 text-sky-400" />,
        seriesLabel: 'Son ölçmələr (API/Sistem ms)',
        seriesUnit: ' ms',
        seriesValues: telemetry.apiSeries,
        breakdowns: [
          { label: 'Orta Cavab', value: `${telemetry.apiAvgMs} ms`, hint: 'Əsas server cavabı', borderColor: '#38BDF8' },
          { label: 'P95 Həddi', value: `${telemetry.apiP95Ms} ms`, hint: 'Pik 95% sorğu vaxtı', borderColor: '#FACC15' },
          { label: 'Baza Gecikməsi', value: `${telemetry.dbLatencyMs} ms`, hint: 'Sorğu icra vaxtı', borderColor: '#A855F7' },
          { label: 'Keş Cavabı', value: `${telemetry.cacheLatencyMs} ms`, hint: `${telemetry.cacheHitRatePercent}% hit`, borderColor: '#10B981' },
          { label: 'Anlıq Ping', value: `${telemetry.pingMs} ms`, hint: 'Şəbəkə paket gedişi', borderColor: '#F97316' },
          { label: 'Gateway Sürəti', value: `${telemetry.reqPerSec} req/s`, hint: `Uptime: ${telemetry.uptimePercent}%`, borderColor: '#06B6D4' },
        ],
      };

    case 'ops':
      return {
        id: 'ops',
        shortTitle: 'Maliyyə',
        title: 'Maliyyə & İş Sürəti',
        subtitle: 'Ödəniş, qaimə və sifariş əməliyyatlarının sağlamlıq indeksi',
        description:
          'Qaimə uğursuzluqları və sistem xətaları azaldıqca göstərici sağdakı Yaşıl maksimum zonaya yüksəlir.',
        ratio: opsPercent / 100,
        valueText: `${opsPercent}%`,
        zoneText: opsPercent >= 80 ? 'Maksimum' : opsPercent >= 55 ? 'Normal' : 'Riskli',
        zones: SPEED_ZONES,
        tickLabels: ['0%', '25%', '50%', '75%', '100%'],
        accentHex: '#10B981',
        icon: <TrendingUp className="w-4 h-4 text-emerald-400" />,
        seriesLabel: 'Əməliyyat stabilliyi dinamikası',
        seriesUnit: '%',
        seriesValues: telemetry.cpuSeries.map((v) => Math.max(40, Math.min(100, 115 - Math.round(v / 2)))),
        breakdowns: [
          { label: 'İcra İndeksi', value: `${opsPercent}%`, hint: 'Maliyyə axını səmərəliliyi', borderColor: '#10B981' },
          { label: 'Maliyyə Əməliyyatı', value: `${financialOpsCount}`, hint: 'Köçürmə və qaimə sayı', borderColor: '#FACC15' },
          { label: 'Çatışmayan Qaimə', value: `${missingReceipts.length}`, hint: missingReceipts.length === 0 ? 'Kəsir yoxdur' : 'Bərpa gözləyir', borderColor: missingReceipts.length > 0 ? '#EF4444' : '#10B981' },
          { label: 'Aktiv İş Elanları', value: `${activeJobsCount} / ${jobsCount}`, hint: 'Açıq və icrada olanlar', borderColor: '#38BDF8' },
          { label: 'Market Sifarişləri', value: `${ordersCount}`, hint: 'Sistemdə ümumi sifariş', borderColor: '#A855F7' },
          { label: 'Xidmət Sabitliyi', value: `${telemetry.uptimePercent}%`, hint: `${telemetry.apiAvgMs} ms API`, borderColor: '#06B6D4' },
        ],
      };

    case 'up':
      return {
        id: 'up',
        shortTitle: 'Göndərmə',
        title: 'Məlumat Göndərmə (Upload)',
        subtitle: 'Cihazdan və admin paneldən serverə gedən məlumat sürəti',
        description:
          'Elan şəkli, qaimə PDF-i, çat və telemetriya paketlərinin serverə ötürülmə sürətini ölçür.',
        ratio: upRatio,
        valueText: formatTransferRate(telemetry.upKbps),
        zoneText: upRatio >= 0.72 ? 'Yüksək' : upRatio >= 0.4 ? 'Stabil' : 'Aşağı',
        zones: SPEED_ZONES,
        tickLabels: ['0', '10K', '20K', '30K', '40K+'],
        accentHex: '#10B981',
        icon: <ArrowUp className="w-4 h-4 text-emerald-400" />,
        seriesLabel: 'Son göndərmə ölçmələri (KB/s)',
        seriesUnit: ' KB/s',
        seriesValues: telemetry.upSeries,
        breakdowns: [
          { label: 'Cari Göndərmə', value: formatTransferRate(telemetry.upKbps), hint: 'Aktiv çıxış kanalı', borderColor: '#10B981' },
          { label: 'Qəbul (Download)', value: formatTransferRate(telemetry.downKbps), hint: 'Giriş sürəti ilə müqayisə', borderColor: '#38BDF8' },
          { label: 'Cəmi Trafik', value: formatTransferRate(telemetry.totalNetKbps), hint: 'İkitərəfli cəm', borderColor: '#A855F7' },
          { label: 'Sorğu Sıxlığı', value: `${telemetry.reqPerSec} req/s`, hint: 'API Gateway yükü', borderColor: '#FACC15' },
          { label: 'Sinxron Versiya', value: `v${telemetry.stateVersion}`, hint: 'Bulud sinxron sayğacı', borderColor: '#06B6D4' },
          { label: 'Ping Gecikməsi', value: `${telemetry.pingMs} ms`, hint: 'Göndərmə cavab müddəti', borderColor: '#F97316' },
        ],
      };

    case 'down':
      return {
        id: 'down',
        shortTitle: 'Qəbul',
        title: 'Məlumat Qəbulu (Download)',
        subtitle: 'Server və bazadan tətbiqə gələn axın sürəti',
        description:
          'Xəritə, elan siyahıları, canlı bildirişlər və bazar məlumatlarının qəbul sürətini göstərir.',
        ratio: downRatio,
        valueText: formatTransferRate(telemetry.downKbps),
        zoneText: downRatio >= 0.72 ? 'Maksimum' : downRatio >= 0.35 ? 'Stabil' : 'Minimum',
        zones: SPEED_ZONES,
        tickLabels: ['0', '15K', '30K', '45K', '65K+'],
        accentHex: '#38BDF8',
        icon: <ArrowDown className="w-4 h-4 text-sky-400" />,
        seriesLabel: 'Son qəbul axını (KB/s)',
        seriesUnit: ' KB/s',
        seriesValues: telemetry.downSeries,
        breakdowns: [
          { label: 'Cari Qəbul', value: formatTransferRate(telemetry.downKbps), hint: 'Aktiv giriş axını', borderColor: '#38BDF8' },
          { label: 'Göndərmə (Up)', value: formatTransferRate(telemetry.upKbps), hint: 'Çıxış ötürmə sürəti', borderColor: '#10B981' },
          { label: 'Keş Dəqiqliyi', value: `${telemetry.cacheHitRatePercent}%`, hint: `${telemetry.cacheMb} MB keş`, borderColor: '#FACC15' },
          { label: 'Baza Oxuma', value: `${telemetry.dbReadRatioPercent}%`, hint: `${telemetry.dbQueriesPerSec} sorğu/s`, borderColor: '#A855F7' },
          { label: 'WebSocket', value: `${telemetry.wsActiveConnections} aktiv`, hint: telemetry.sseConnected ? 'Canlı SSE aktiv' : 'Sinxron', borderColor: '#06B6D4' },
          { label: 'API Orta Cavab', value: `${telemetry.apiAvgMs} ms`, hint: `P95: ${telemetry.apiP95Ms} ms`, borderColor: '#F97316' },
        ],
      };

    case 'ping':
      return {
        id: 'ping',
        shortTitle: 'Ping',
        title: 'Anlıq Gecikmə (Ping)',
        subtitle: 'Şəbəkə paketlərinin gediş-gəliş müddəti və siqnal keyfiyyəti',
        description:
          'Həssas canlı izləmə: aşağı ms (Yaşıl/Göy) gecikməsiz bağlantı, yüksək ms (Sarı/Qırmızı) siqnal ləngiməsidir.',
        ratio: pingRatio,
        valueText: `${telemetry.pingMs} ms`,
        zoneText: getLoadZoneLabel(pingRatio),
        zones: LOAD_ZONES,
        tickLabels: ['0', '55', '110', '165', '220'],
        accentHex: '#FACC15',
        icon: <Radio className="w-4 h-4 text-yellow-400" />,
        seriesLabel: 'Son Ping ölçmələri (ms)',
        seriesUnit: ' ms',
        seriesValues: telemetry.pingSeries,
        breakdowns: [
          { label: 'Anlıq Ping', value: `${telemetry.pingMs} ms`, hint: 'Cari paket gecikməsi', borderColor: '#FACC15' },
          { label: 'API P95 Gecikmə', value: `${telemetry.apiP95Ms} ms`, hint: 'Pik cavab gecikməsi', borderColor: '#F97316' },
          { label: 'Canlı Kanal', value: telemetry.sseConnected ? 'SSE Aktiv' : 'HTTP Sinxron', hint: `${telemetry.wsActiveConnections} qoşulma`, borderColor: '#10B981' },
          { label: 'Baza Cavabı', value: `${telemetry.dbLatencyMs} ms`, hint: `Sağlamlıq: ${telemetry.dbHealthPercent}%`, borderColor: '#A855F7' },
          { label: 'Şəbəkə Trafiki', value: formatTransferRate(telemetry.totalNetKbps), hint: `Up/Down cəmi`, borderColor: '#38BDF8' },
          { label: 'Sistem Uptime', value: `${telemetry.uptimePercent}%`, hint: `${unresolvedErrors.length} aktiv xəta`, borderColor: unresolvedErrors.length > 0 ? '#EF4444' : '#10B981' },
        ],
      };

    case 'cpu':
      return {
        id: 'cpu',
        shortTitle: 'CPU',
        title: 'CPU Yüklənməsi',
        subtitle: 'Əsas server prosessorunun hesablama yükü',
        description:
          'Soldan-sağa prosessor istifadəsi (%): 75%-dən yuxarı göstəricilər pik yük xəbərdarlığı verir.',
        ratio: telemetry.cpuPercent / 100,
        valueText: `${telemetry.cpuPercent}%`,
        zoneText: getLoadZoneLabel(telemetry.cpuPercent / 100),
        zones: LOAD_ZONES,
        tickLabels: ['0%', '25%', '50%', '75%', '100%'],
        accentHex: '#38BDF8',
        icon: <Cpu className="w-4 h-4 text-sky-400" />,
        seriesLabel: 'CPU yükü tarixçəsi (%)',
        seriesUnit: '%',
        seriesValues: telemetry.cpuSeries,
        breakdowns: [
          { label: 'Cari CPU Yükü', value: `${telemetry.cpuPercent}%`, hint: telemetry.cpuPercent > 75 ? 'Yüksək yük' : 'Stabil · Optimal', borderColor: '#38BDF8' },
          { label: 'RAM İstifadəsi', value: `${telemetry.ramPercent}%`, hint: `${telemetry.ramUsedGb}/${telemetry.ramTotalGb} GB`, borderColor: '#10B981' },
          { label: 'API Gateway', value: `${telemetry.reqPerSec} req/s`, hint: 'Saniyəlik müraciət', borderColor: '#FACC15' },
          { label: 'Baza Sorğuları', value: `${telemetry.dbQueriesPerSec} s/san`, hint: `${telemetry.dbLatencyMs} ms cavab`, borderColor: '#A855F7' },
          { label: 'Aktiv Sessiya', value: `${onlineUsersCount} onlayn`, hint: `Cəmi üzv: ${registeredUsersCount}`, borderColor: '#06B6D4' },
          { label: 'Orta Cavab', value: `${telemetry.apiAvgMs} ms`, hint: 'Yük təsiri altında cavab', borderColor: '#F97316' },
        ],
      };

    case 'ram':
      return {
        id: 'ram',
        shortTitle: 'RAM',
        title: 'RAM Yaddaş İstifadəsi',
        subtitle: 'Operativ yaddaş və Redis keş paylanması',
        description:
          'Aktiv istifadəçi sessiyaları, xəritə indeksləri və keş məlumatlarının RAM tutumu.',
        ratio: telemetry.ramPercent / 100,
        valueText: `${telemetry.ramPercent}%`,
        zoneText: getLoadZoneLabel(telemetry.ramPercent / 100),
        zones: LOAD_ZONES,
        tickLabels: ['0%', '25%', '50%', '75%', '100%'],
        accentHex: '#10B981',
        icon: <Layers className="w-4 h-4 text-emerald-400" />,
        seriesLabel: 'RAM doluluğu tarixçəsi (%)',
        seriesUnit: '%',
        seriesValues: telemetry.ramSeries,
        breakdowns: [
          { label: 'İstifadə Olunan RAM', value: `${telemetry.ramUsedGb} GB`, hint: `Cəmi: ${telemetry.ramTotalGb} GB`, borderColor: '#10B981' },
          { label: 'Doluluq Faizi', value: `${telemetry.ramPercent}%`, hint: telemetry.ramPercent > 80 ? 'Yüksək sıxlıq' : 'Normal balans', borderColor: '#38BDF8' },
          { label: 'Keşlənmiş Məlumat', value: `${telemetry.cacheMb} MB`, hint: `${telemetry.cacheHitRatePercent}% Hit`, borderColor: '#A855F7' },
          { label: 'Keş Cavabı', value: `${telemetry.cacheLatencyMs} ms`, hint: 'Redis / State yaddaşı', borderColor: '#06B6D4' },
          { label: 'CPU Yükü', value: `${telemetry.cpuPercent}%`, hint: 'Paralel proses yükü', borderColor: '#FACC15' },
          { label: 'Aktiv Üzvlər', value: `${activeUsersCount}`, hint: `+24s yeni: ${newUsers24hCount}`, borderColor: '#F97316' },
        ],
      };

    case 'db':
      return {
        id: 'db',
        shortTitle: 'Baza',
        title: 'Verilənlər Bazası (DB)',
        subtitle: 'Sorğu sürəti, oxuma/yazma balansı və sağlamlıq',
        description:
          'Soldan-sağa sorğu gücü: daha çox uğurlu sorğu və yüksək sağlamlıq faizi Yaşıl zonanı doldurur.',
        ratio: dbRatio,
        valueText: `${telemetry.dbQueriesPerSec}/s`,
        zoneText: telemetry.dbHealthPercent >= 95 ? 'Sağlam' : 'Nəzarətdə',
        zones: SPEED_ZONES,
        tickLabels: ['0', '55', '110', '165', '220'],
        accentHex: '#A855F7',
        icon: <Database className="w-4 h-4 text-purple-400" />,
        seriesLabel: 'Saniyəlik baza sorğuları',
        seriesUnit: '/s',
        seriesValues: telemetry.dbSeries,
        breakdowns: [
          { label: 'Sorğu Sürəti', value: `${telemetry.dbQueriesPerSec}/san`, hint: 'Cari əməliyyat yükü', borderColor: '#A855F7' },
          { label: 'Baza Gecikməsi', value: `${telemetry.dbLatencyMs} ms`, hint: 'Sorğu icra vaxtı', borderColor: '#38BDF8' },
          { label: 'Oxuma Payı', value: `${telemetry.dbReadRatioPercent}%`, hint: 'Yazma ilə nisbət', borderColor: '#10B981' },
          { label: 'Baza Sağlamlığı', value: `${telemetry.dbHealthPercent}%`, hint: 'Bağlantı stabilliyi', borderColor: '#FACC15' },
          { label: 'Keş Dəstəyi', value: `${telemetry.cacheHitRatePercent}% Hit`, hint: `${telemetry.cacheMb} MB`, borderColor: '#06B6D4' },
          { label: 'Qeydlər Cəmi', value: `${jobsCount + registeredUsersCount}`, hint: `${registeredUsersCount} üzv · ${jobsCount} elan`, borderColor: '#F97316' },
        ],
      };

    case 'ws':
      return {
        id: 'ws',
        shortTitle: 'WebSocket',
        title: 'WebSocket & Canlı Axın',
        subtitle: 'Real-vaxt ikiistiqamətli bağlantılar və canlı yeniləmələr',
        description:
          'Çat, kuryer GPS izləməsi, elan bildirişləri və cihazlararası sinxronizasiyanın aktiv bağlantıları.',
        ratio: wsRatio,
        valueText: `${telemetry.wsActiveConnections}`,
        zoneText: telemetry.sseConnected ? 'Canlı Aktiv' : 'Sinxron',
        zones: SPEED_ZONES,
        tickLabels: ['0', '55', '110', '165', '220'],
        accentHex: '#FACC15',
        icon: <Link2 className="w-4 h-4 text-yellow-400" />,
        seriesLabel: 'Aktiv WebSocket bağlantı tarixçəsi',
        seriesUnit: '',
        seriesValues: telemetry.wsSeries,
        breakdowns: [
          { label: 'Aktiv Bağlantı', value: `${telemetry.wsActiveConnections}`, hint: 'Açıq real-vaxt soket', borderColor: '#FACC15' },
          { label: 'SSE Axın Kanalı', value: telemetry.sseConnected ? 'Bağlı ✓' : 'Sinxron Mod', hint: 'Push hadisə axını', borderColor: '#10B981' },
          { label: 'Onlayn İstifadəçi', value: `${onlineUsersCount}`, hint: `Cəmi qeydiyyat: ${registeredUsersCount}`, borderColor: '#38BDF8' },
          { label: 'State Versiyası', value: `v${telemetry.stateVersion}`, hint: 'Sinxronizasiya sayğacı', borderColor: '#A855F7' },
          { label: 'Paket Pingi', value: `${telemetry.pingMs} ms`, hint: 'Soket gecikməsi', borderColor: '#F97316' },
          { label: 'Şəbəkə Axını', value: formatTransferRate(telemetry.totalNetKbps), hint: 'Aktiv trafik', borderColor: '#06B6D4' },
        ],
      };

    case 'api':
      return {
        id: 'api',
        shortTitle: 'API Cavab',
        title: 'API Server Cavab Sürəti',
        subtitle: 'REST endpoint-lərinin cavab vermə müddəti və P95 profili',
        description:
          'Qeydiyyat, elan paylaşımı, ödəniş və xəritə sorğularının server cavab performansını izləyir.',
        ratio: msRatio,
        valueText: `${telemetry.apiAvgMs} ms`,
        zoneText: getLoadZoneLabel(msRatio),
        zones: LOAD_ZONES,
        tickLabels: ['0', '85', '170', '255', '340'],
        accentHex: '#F97316',
        icon: <Activity className="w-4 h-4 text-orange-400" />,
        seriesLabel: 'API cavab müddəti (ms)',
        seriesUnit: ' ms',
        seriesValues: telemetry.apiSeries,
        breakdowns: [
          { label: 'Orta API Cavab', value: `${telemetry.apiAvgMs} ms`, hint: 'Endpoint orta vaxtı', borderColor: '#F97316' },
          { label: 'P95 Cavab Həddi', value: `${telemetry.apiP95Ms} ms`, hint: 'Ən yavaş 5% həddi', borderColor: '#EF4444' },
          { label: 'Saniyəlik Sorğu', value: `${telemetry.reqPerSec} req/s`, hint: 'API Gateway yükü', borderColor: '#FACC15' },
          { label: 'Baza Gecikməsi', value: `${telemetry.dbLatencyMs} ms`, hint: 'DB sorğu hissəsi', borderColor: '#A855F7' },
          { label: 'Server Uptime', value: `${telemetry.uptimePercent}%`, hint: 'Fasiləsizlik göstəricisi', borderColor: '#10B981' },
          { label: 'Şəbəkə Xətaları', value: `${unresolvedErrors.length}`, hint: unresolvedErrors.length === 0 ? 'Xəta yoxdur' : 'Yoxlanılmalıdır', borderColor: unresolvedErrors.length > 0 ? '#EF4444' : '#38BDF8' },
        ],
      };

    case 'network':
      return {
        id: 'network',
        shortTitle: 'Şəbəkə',
        title: 'Ümumi Şəbəkə Trafiki',
        subtitle: 'Göndərmə və qəbul kanallarının cəm buraxılış gücü',
        description:
          'Server ilə mobil tətbiqlər arasındakı ümumi data ötürmə həcmi və kanal balansı.',
        ratio: netRatio,
        valueText: formatTransferRate(telemetry.totalNetKbps),
        zoneText: netRatio >= 0.7 ? 'Yüksək Axın' : netRatio >= 0.35 ? 'Aktiv' : 'Sakit',
        zones: SPEED_ZONES,
        tickLabels: ['0', '25K', '50K', '75K', '95K+'],
        accentHex: '#EF4444',
        icon: <ArrowUpDown className="w-4 h-4 text-rose-400" />,
        seriesLabel: 'Cəmi şəbəkə trafiki (KB/s)',
        seriesUnit: ' KB/s',
        seriesValues: telemetry.netSeries,
        breakdowns: [
          { label: 'Cəmi Trafik', value: formatTransferRate(telemetry.totalNetKbps), hint: 'Göndərmə + Qəbul', borderColor: '#EF4444' },
          { label: 'Göndərmə (Up)', value: formatTransferRate(telemetry.upKbps), hint: 'Çıxış sürəti', borderColor: '#10B981' },
          { label: 'Qəbul (Down)', value: formatTransferRate(telemetry.downKbps), hint: 'Giriş sürəti', borderColor: '#38BDF8' },
          { label: 'Ping Gecikməsi', value: `${telemetry.pingMs} ms`, hint: 'Paket dönüşü', borderColor: '#FACC15' },
          { label: 'Gateway Sorğusu', value: `${telemetry.reqPerSec} req/s`, hint: 'Aktiv trafik sıxlığı', borderColor: '#A855F7' },
          { label: 'WebSocket', value: `${telemetry.wsActiveConnections} aktiv`, hint: telemetry.sseConnected ? 'Canlı açıq' : 'Sinxron', borderColor: '#06B6D4' },
        ],
      };

    case 'speed':
    default:
      return {
        id: 'speed',
        shortTitle: 'Sürət İndeksi',
        title: 'Sistemin İşləmə Sürəti (1–10)',
        subtitle: 'Bütün alt sistemlərin birləşdirilmiş ümumi performans göstəricisi',
        description:
          'Soldan-sağa 1–10 şkalası: Qırmızı (Minimum) → Sarı → Göy → Yaşıl (Maksimum optimal sürət).',
        ratio: Math.min(1, Math.max(0.02, (clampedScore - 1) / 9)),
        valueText: `${clampedScore.toFixed(1)} / 10`,
        zoneText: getSpeedZoneLabel(clampedScore),
        zones: SPEED_ZONES,
        tickLabels: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'],
        accentHex: '#10B981',
        icon: <Gauge className="w-4 h-4 text-emerald-400" />,
        seriesLabel: 'Ümumi cavab sürəti profili (ms)',
        seriesUnit: ' ms',
        seriesValues: telemetry.apiSeries,
        breakdowns: [
          { label: 'Sürət İndeksi', value: `${clampedScore.toFixed(1)} / 10`, hint: telemetry.speedLabel, borderColor: '#10B981' },
          { label: 'Sistem MS / Ping', value: `${telemetry.apiAvgMs} ms · ${telemetry.pingMs} ms`, hint: `P95: ${telemetry.apiP95Ms} ms`, borderColor: '#38BDF8' },
          { label: 'CPU / RAM Yükü', value: `${telemetry.cpuPercent}% · ${telemetry.ramPercent}%`, hint: `${telemetry.ramUsedGb}/${telemetry.ramTotalGb} GB RAM`, borderColor: '#FACC15' },
          { label: 'Baza & Keş', value: `${telemetry.dbQueriesPerSec}/s · ${telemetry.cacheHitRatePercent}%`, hint: `DB ${telemetry.dbLatencyMs} ms`, borderColor: '#A855F7' },
          { label: 'Aktiv / Yeni 24s', value: `${activeUsersCount} · +${newUsers24hCount}`, hint: `Onlayn: ${onlineUsersCount}`, borderColor: '#06B6D4' },
          { label: 'Xəta & Qaimə', value: `${unresolvedErrors.length} xəta · ${missingReceipts.length} kəsir`, hint: unresolvedErrors.length === 0 ? 'Bütün modullar sağlam' : 'Diqqət tələb olunur', borderColor: unresolvedErrors.length > 0 ? '#EF4444' : '#10B981' },
        ],
      };
  }
}

export function AdminMetricDetailView(props: AdminMetricDetailViewProps) {
  const { metric, telemetry, unresolvedErrors, missingReceipts, audits, onSelectMetric, onRefresh, onBack } = props;
  const spec = buildMetricSpec(props);
  const summary = summarizeSeries(spec.seriesValues, spec.seriesUnit);
  const maxSeriesVal = Math.max(1, ...spec.seriesValues);
  const activeColor = resolveActiveZoneColor(spec.ratio, spec.zones);

  const relevantEvents = telemetry.recentEvents.slice(0, 6);

  return (
    <div data-testid="admin-metric-detail-view" className="space-y-2.5">
      {/* Top Bar: Geri (Left) · Metric Title · Yenilə (Right) */}
      <div className="relative rounded-xl bg-[#111B2E] border-2 border-[#293A57] p-2 pl-5 flex items-center justify-between gap-2">
        <AdminCornerHelp k="metric_detail_header" className="top-1.5 left-1.5" />
        <button
          type="button"
          data-testid="admin-metric-detail-back-btn"
          onClick={onBack}
          className="!min-w-0 !min-h-8 h-8 px-2.5 rounded-lg bg-[#162033] border border-[#38BDF8] text-sky-200 text-[10px] font-extrabold inline-flex items-center gap-1 cursor-pointer shrink-0"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Geri</span>
        </button>

        <div className="flex items-center gap-1.5 min-w-0 flex-1 justify-center">
          <span
            className="w-6 h-6 rounded-lg border flex items-center justify-center shrink-0"
            style={{ backgroundColor: '#0E1729', borderColor: spec.accentHex }}
          >
            {spec.icon}
          </span>
          <div className="min-w-0 text-center">
            <p className="text-[11px] font-black text-white truncate">{spec.title}</p>
            <p className="text-[8.5px] font-bold truncate" style={{ color: activeColor }}>
              Vəziyyət: {spec.zoneText} · {spec.valueText}
            </p>
          </div>
        </div>

        <button
          type="button"
          data-testid="admin-metric-detail-refresh-btn"
          onClick={onRefresh}
          className="!min-w-0 !min-h-8 h-8 px-2.5 rounded-lg bg-[#0E2A2F] border border-[#10B981] text-emerald-200 text-[10px] font-extrabold inline-flex items-center gap-1 cursor-pointer shrink-0"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Yenilə</span>
        </button>

        <SectionCloseButton
          testId="admin-metric-detail-close-btn"
          variant="dark"
          label="Detal panelini bağla"
          onClick={onBack}
        />
      </div>

      {/* Hero Enlarged Matte Speedometer Card */}
      <div
        data-testid="admin-metric-detail-hero-gauge"
        className="rounded-2xl bg-[#111B2E] border-2 p-3 space-y-2"
        style={{ borderColor: spec.accentHex }}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[10px] font-extrabold text-white leading-snug">{spec.subtitle}</p>
            <p className="text-[9px] text-slate-400 mt-0.5">{spec.description}</p>
          </div>
          <span
            className="px-2 py-0.5 rounded-full border text-[9px] font-extrabold shrink-0"
            style={{ backgroundColor: '#0E1729', borderColor: activeColor, color: activeColor }}
          >
            {spec.zoneText}
          </span>
        </div>

        <div className="rounded-xl bg-[#0E1729] border border-[#293A57] py-2 px-3">
          {props.quantumMode ? (
            <QuantumChronoSpeedometerSvg
              ratio={spec.ratio}
              valueText={spec.valueText}
              zoneText={spec.zoneText}
              zones={spec.zones}
              variant="big"
              wideSemicircle
              ariaLabel={`${spec.title} ${spec.valueText}`}
            />
          ) : (
            <BigMatteSpeedometerSvg
              ratio={spec.ratio}
              valueText={spec.valueText}
              zoneText={spec.zoneText}
              zones={spec.zones}
              tickLabels={spec.tickLabels}
              size="hero"
              ariaLabel={`${spec.title} ${spec.valueText}`}
            />
          )}
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1 text-[8.5px] font-bold">
            {spec.zones.map((z, idx) => (
              <span key={idx} className="inline-flex items-center gap-1 text-slate-300">
                <span className="w-2 h-2 rounded-full inline-block" style={{ backgroundColor: z.color }} />
                {spec.zones === SPEED_ZONES
                  ? idx === 0
                    ? 'Minimum'
                    : idx === 1
                      ? 'Orta'
                      : idx === 2
                        ? 'Yaxşı'
                        : 'Maksimum'
                  : idx === 0
                    ? 'İdeal'
                    : idx === 1
                      ? 'Normal'
                      : idx === 2
                        ? 'Yüksələn'
                        : 'Kritik'}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Metric-Specific System Diagnostics Breakdown Grid */}
      <div className="rounded-2xl bg-[#111B2E] border border-[#293A57] p-2.5 space-y-2">
        <p className="text-[10px] font-black uppercase tracking-wider text-white">
          Aidiyyatı Sistem Göstəriciləri ({spec.shortTitle})
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
          {spec.breakdowns.map((item) => (
            <div
              key={item.label}
              className="rounded-xl bg-[#0E1729] border-2 p-2 space-y-0.5 min-w-0"
              style={{ borderColor: item.borderColor }}
            >
              <p className="text-[8.5px] font-bold text-slate-300 truncate">{item.label}</p>
              <p className="text-xs font-mono font-black text-white truncate">{item.value}</p>
              <p className="text-[8px] text-slate-400 truncate">{item.hint}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Live Series History Bars */}
      <div className="relative rounded-2xl bg-[#111B2E] border border-[#293A57] p-2.5 pl-5 space-y-2">
        <AdminCornerHelp k="metric_detail_chart" className="top-1.5 left-1.5" />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[10px] font-black text-white">{spec.seriesLabel}</p>
          <div className="flex items-center gap-2 text-[9px] font-mono text-slate-300">
            <span>Min: {summary.min}</span>
            <span>Orta: {summary.avg}</span>
            <span>Max: {summary.max}</span>
          </div>
        </div>
        <div className="rounded-xl bg-[#0E1729] border border-[#293A57] p-2 flex items-end gap-1 h-16">
          {spec.seriesValues.slice(-14).map((val, idx) => {
            const pct = Math.max(12, Math.round((val / maxSeriesVal) * 100));
            return (
              <div key={idx} className="flex-1 flex flex-col items-center justify-end h-full gap-0.5">
                <div
                  className="w-full rounded-t"
                  style={{ height: `${pct}%`, backgroundColor: spec.accentHex }}
                  title={`${val}${spec.seriesUnit}`}
                />
              </div>
            );
          })}
        </div>
      </div>

      {/* Related Errors & Live Events */}
      <div className="rounded-2xl bg-[#111B2E] border border-[#293A57] p-2.5 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[10px] font-black text-white flex items-center gap-1.5">
            <ScrollText className="w-3.5 h-3.5 text-amber-400" />
            Sistem Hadisələri &amp; Xətalar
          </p>
          <span
            className={`px-2 py-0.5 rounded-full text-[8.5px] font-bold border ${
              unresolvedErrors.length > 0
                ? 'bg-[#2A121B] border-rose-500 text-rose-200'
                : 'bg-[#0E2A2F] border-emerald-500 text-emerald-200'
            }`}
          >
            {unresolvedErrors.length > 0
              ? `${unresolvedErrors.length} aktiv xəta`
              : `Xəta: 0 · ${telemetry.uptimePercent}% Uptime`}
          </span>
        </div>

        {unresolvedErrors.length > 0 && (
          <div className="space-y-1">
            {unresolvedErrors.slice(0, 4).map((err) => (
              <div
                key={err.id}
                className="rounded-lg bg-[#2A121B] border border-rose-500/70 px-2 py-1.5 text-[9.5px] flex items-start gap-1.5"
              >
                <AlertTriangle className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <p className="font-bold text-rose-100 truncate">{err.title}</p>
                  <p className="text-rose-200/80 text-[8.5px] break-words">{err.details}</p>
                </div>
              </div>
            ))}
          </div>
        )}

        {(metric === 'ops' || metric === 'speed') && missingReceipts.length > 0 && (
          <div className="space-y-1">
            {missingReceipts.slice(0, 3).map((mr) => (
              <div
                key={mr.id}
                className="rounded-lg bg-[#2A220B] border border-amber-500/70 px-2 py-1.5 text-[9.5px] text-amber-200"
              >
                <strong>{mr.title}:</strong> {mr.reason} ({mr.amountAzn} AZN)
              </div>
            ))}
          </div>
        )}

        <div className="rounded-xl bg-[#0E1729] border border-[#293A57] p-2 space-y-1 font-mono text-[8.5px]">
          {relevantEvents.length === 0 && audits.length === 0 ? (
            <p className="text-slate-400">Hələ canlı sistem hadisəsi qeydə alınmayıb.</p>
          ) : (
            relevantEvents.map((ev) => (
              <div key={ev.id} className="flex items-center gap-1.5 text-slate-300 truncate">
                <span className="text-slate-400 shrink-0">
                  {new Date(ev.tsIso).toLocaleTimeString()}
                </span>
                <span className="text-sky-300 font-bold shrink-0">{ev.source} →</span>
                <span className="text-slate-100 truncate">{ev.message}</span>
                {ev.latencyMs !== undefined && (
                  <span className="text-emerald-300 shrink-0">({ev.latencyMs} ms)</span>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      {/* Quick Switch Between All 12 Speedometers + Bottom Back Button */}
      <div className="rounded-2xl bg-[#111B2E] border border-[#293A57] p-2.5 space-y-2">
        <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">
          Digər Göstəricilərə Sürətli Keçid
        </p>
        <div className="flex flex-wrap gap-1">
          {METRIC_SWITCHER_ITEMS.map((item) => {
            const active = item.id === metric;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectMetric(item.id)}
                className="!min-w-0 !min-h-6 px-2 py-1 rounded-lg border text-[8.5px] font-bold cursor-pointer"
                style={{
                  backgroundColor: active ? '#162033' : '#0E1729',
                  borderColor: active ? item.color : '#293A57',
                  color: active ? '#F8FAFC' : '#CBD5E1',
                }}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onBack}
          className="w-full min-h-9 rounded-xl bg-[#162033] border border-[#38BDF8] text-sky-200 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Əsas İcmala Qayıt</span>
        </button>
      </div>
    </div>
  );
}
