import { sanitizeText } from '../../core/security.ts';
import { storageGet, storageSet } from '../../core/storage.ts';
import { getLiveTelemetrySnapshot } from '../../services/liveTelemetry.ts';
import {
  archiveRecordItem,
  createStaffExchangeItem,
  loadArchiveRecords,
  loadJobs,
  loadMarketOrders,
  loadOperatorTickets,
  loadSecuritySocState,
  loadStaffExchangeItems,
  loadWorkLifeDocuments,
  type ExchangeRoleKey,
} from '../../services/worklifeStore.ts';
import {
  createBlueprintElement,
  loadCustomBlueprints,
  normalizeBlueprintContextKey,
  saveCustomBlueprints,
  type BlueprintAnchorMode,
  type BlueprintButtonVariant,
  type BlueprintColorTone,
  type BlueprintElementKind,
  type BlueprintIconName,
  type BlueprintLiveAction,
  type BlueprintLiveMetricKey,
  type CustomBlueprintElement,
} from './customBlueprintStore.ts';
import {
  loadUniversalUiLayout,
  normalizeUniversalUiLayout,
  saveUniversalUiLayout,
  type UniversalActionSpec,
  type UniversalItemStyle,
  type UniversalUiLayoutMap,
} from './universalLayoutStore.ts';

export const PULT_TEMPLATES_STORAGE_KEY = 'worklife_pult_templates_v1';
export const PULT_SNAPSHOTS_STORAGE_KEY = 'worklife_pult_snapshots_v1';

// ---------- 1. LIVE METRICS & WIDGET DATA RESOLVER ----------

export interface LivePultMetricReading {
  key: BlueprintLiveMetricKey;
  label: string;
  valueText: string;
  numericValue: number;
  maxTarget: number;
  pct: number;
  subLabel: string;
  rows: Array<{ code: string; title: string; badge: string }>;
}

export function readLivePultMetric(key: BlueprintLiveMetricKey): LivePultMetricReading {
  const jobs = loadJobs();
  const orders = loadMarketOrders();
  const tickets = loadOperatorTickets();
  const soc = loadSecuritySocState();
  const exchanges = loadStaffExchangeItems();
  const archives = loadArchiveRecords();
  const docs = loadWorkLifeDocuments();
  const telemetry = getLiveTelemetrySnapshot({
    onlineUsersCount: 1,
    registeredUsersCount: 5,
    activeOpsCount: jobs.length + orders.length,
    unresolvedErrorsCount: 0,
    missingReceiptsCount: 0,
  });

  switch (key) {
    case 'active_jobs': {
      const openCount = jobs.filter((j) => j.status !== 'completed' && j.status !== 'cancelled').length;
      const val = jobs.length;
      return {
        key,
        label: 'Aktiv İş Elanları',
        valueText: `${val}`,
        numericValue: val,
        maxTarget: Math.max(20, val + 6),
        pct: Math.min(100, Math.round((Math.max(1, openCount) / Math.max(5, val || 5)) * 100)),
        subLabel: `Açıq icrada: ${openCount} · Cəmi: ${val}`,
        rows: jobs.slice(0, 4).map((j) => ({
          code: `#${j.jobNumber}`,
          title: j.title,
          badge: `${j.price} ₼`,
        })),
      };
    }
    case 'market_orders': {
      const val = orders.length;
      return {
        key,
        label: 'Material Sifarişləri',
        valueText: `${val}`,
        numericValue: val,
        maxTarget: Math.max(15, val + 5),
        pct: Math.min(100, val * 14 + 25),
        subLabel: `Aktiv təchizat zənciri`,
        rows: orders.slice(0, 4).map((o) => ({
          code: o.id.slice(0, 8).toUpperCase(),
          title: o.storeName || 'Market Sifarişi',
          badge: `${o.totalAmount} ₼`,
        })),
      };
    }
    case 'open_tickets': {
      const open = tickets.filter((t) => t.status !== 'resolved').length;
      return {
        key,
        label: 'Operator Müraciətləri',
        valueText: `${open}`,
        numericValue: open,
        maxTarget: Math.max(12, tickets.length || 12),
        pct: Math.min(100, Math.round((open / Math.max(1, tickets.length || 8)) * 100)),
        subLabel: `Cəmi növbə: ${tickets.length} bilet`,
        rows: tickets.slice(0, 4).map((t) => ({
          code: `#${t.ticketNumber}`,
          title: t.requesterName,
          badge: t.urgent ? 'TƏCİLİ' : 'Açıq',
        })),
      };
    }
    case 'soc_threats': {
      const activeThreats = soc.incidents.filter(
        (i) => i.status !== 'closed' && i.status !== 'mitigated'
      ).length;
      const total = activeThreats + soc.blockedIps.length;
      return {
        key,
        label: 'SOC Təhlükə & Blok',
        valueText: `${total}`,
        numericValue: total,
        maxTarget: Math.max(10, total + 4),
        pct: soc.lockdownEnabled ? 100 : Math.min(95, total * 18 + 12),
        subLabel: `İnsident: ${activeThreats} · Blok IP: ${soc.blockedIps.length}`,
        rows: soc.incidents.slice(0, 4).map((inc) => ({
          code: inc.code,
          title: inc.title,
          badge: inc.severity.toUpperCase(),
        })),
      };
    }
    case 'staff_exchanges': {
      const val = exchanges.length;
      return {
        key,
        label: 'Vəzifə Mübadiləsi',
        valueText: `${val}`,
        numericValue: val,
        maxTarget: Math.max(15, val + 5),
        pct: Math.min(100, val * 12 + 30),
        subLabel: `Heyətdaxili EX- sənəd axını`,
        rows: exchanges.slice(0, 4).map((ex) => ({
          code: ex.serialCode,
          title: ex.subject,
          badge: ex.priority === 'urgent' ? 'Təcili' : 'Aktiv',
        })),
      };
    }
    case 'archive_records': {
      const val = archives.length;
      return {
        key,
        label: 'Arxiv Qeydləri',
        valueText: `${val}`,
        numericValue: val,
        maxTarget: Math.max(25, val + 8),
        pct: Math.min(100, Math.round((val / Math.max(10, val + 5)) * 100)),
        subLabel: `Sinxron qorunan sənədlər`,
        rows: archives.slice(0, 4).map((ar) => ({
          code: ar.refCode,
          title: ar.title,
          badge: ar.status === 'archived' ? 'Arxiv' : 'Bərpa',
        })),
      };
    }
    case 'revenue_turnover': {
      const sumDocs = docs.reduce(
        (s, d) =>
          s + (Number(d.totalExpenseAzn ?? (d.materialCostAzn || 0) + (d.serviceCostAzn || 0)) || 0),
        0
      );
      const sumJobs = jobs.reduce((s, j) => s + (Number(j.price) || 0), 0);
      const total = Math.round(sumDocs || sumJobs);
      return {
        key,
        label: 'Rəsmi Dövriyyə',
        valueText: `${total.toLocaleString('en-US')} ₼`,
        numericValue: total,
        maxTarget: Math.max(5000, total + 1500),
        pct: Math.min(100, Math.max(24, Math.round((total / Math.max(1000, total + 800)) * 100))),
        subLabel: `Qaimə: ${docs.length} · Elan: ${jobs.length}`,
        rows: docs.slice(0, 4).map((d) => ({
          code: d.docNumber,
          title: d.storeName || d.employerName || d.title,
          badge: `${d.totalExpenseAzn ?? (d.materialCostAzn || 0) + (d.serviceCostAzn || 0)} ₼`,
        })),
      };
    }
    case 'online_users':
    default: {
      const online = Math.max(
        1,
        telemetry.onlinePlatforms.totalDevices || telemetry.connectedDevices.length || 1
      );
      return {
        key: 'online_users',
        label: 'Canlı Onlayn Cihazlar',
        valueText: `${online}`,
        numericValue: online,
        maxTarget: Math.max(10, online + 6),
        pct: Math.min(100, Math.max(35, online * 22)),
        subLabel: `PC: ${telemetry.onlinePlatforms.pcWeb} · Mobil: ${
          telemetry.onlinePlatforms.android + telemetry.onlinePlatforms.apple
        }`,
        rows: telemetry.connectedDevices.slice(0, 4).map((dv) => ({
          code: dv.platform.toUpperCase(),
          title: `${dv.cityLabel || 'Bakı'} · ${dv.ip}`,
          badge: 'ONLAYN',
        })),
      };
    }
  }
}

// ---------- 2. NO-CODE LIVE ACTION EXECUTOR ----------

export const PULT_ADMIN_TAB_TARGETS: Array<{ value: string; label: string }> = [
  { value: 'overview', label: 'Admin · Əsas İcmal' },
  { value: 'users', label: 'Admin · Üzvlər & Tərəfdaşlar' },
  { value: 'finance', label: 'Admin · Maliyyə & Qaimələr' },
  { value: 'jobs', label: 'Admin · Elanlar & Sifarişlər' },
  { value: 'map', label: 'Admin · Canlı Xəritə' },
  { value: 'exchange', label: 'Admin · Vəzifə Mübadiləsi (EX-)' },
  { value: 'archive', label: 'Admin · Rəsmi Arxiv' },
  { value: 'roles', label: 'Admin · Yetkiləndirmə (RBAC)' },
  { value: 'themes', label: 'Admin · Temalar (Titan 3D)' },
  { value: 'layout', label: 'Admin · Limitsiz İdarəetmə' },
  { value: 'system', label: 'Admin · Sistem & Audit' },
];

export const PULT_STAFF_PANEL_TARGETS: Array<{ value: string; label: string; contextKey: string }> = [
  { value: 'operator_dispatch_tech', label: 'Operator & Dispetçer Paneli', contextKey: 'staff:operator_dispatch_tech' },
  { value: 'director', label: 'Direktor Paneli', contextKey: 'staff:director' },
  { value: 'marketing_analytics', label: 'Marketinq & Analitika Paneli', contextKey: 'staff:marketing_analytics' },
  { value: 'finance_accounting', label: 'Maliyyə & Mühasibat Paneli', contextKey: 'staff:finance_accounting' },
  { value: 'partner_kyc', label: 'Tərəfdaşlıq & KYC Paneli', contextKey: 'staff:partner_kyc' },
  { value: 'hr_manager', label: 'HR & Kadrlar Paneli', contextKey: 'staff:hr_manager' },
  { value: 'moderation_safety', label: 'Moderasiya & Təhlükəsizlik Paneli', contextKey: 'staff:moderation_safety' },
  { value: 'dispute_legal', label: 'Mübahisə & Arbitraj Paneli', contextKey: 'staff:dispute_legal' },
  { value: 'security_cyber', label: 'Təhlükəsizlik (SOC · AGENT/DEDEKTİV)', contextKey: 'staff:security_cyber' },
];

export function executeBlueprintLiveAction(params: {
  element: CustomBlueprintElement;
  onExecuteUniversalAction?: (spec: UniversalActionSpec) => void;
  onOpenCustomModal: (payload: { title: string; body: string; code: string }) => void;
  onShowToast: (msg: string) => void;
}): boolean {
  const { element, onExecuteUniversalAction, onOpenCustomModal, onShowToast } = params;
  const act = element.liveAction;
  if (!act || act.kind === 'none') return false;

  if (act.kind === 'open_admin_tab') {
    const tab = act.target || 'overview';
    if (onExecuteUniversalAction) {
      onExecuteUniversalAction({ kind: 'admin_tab', value: tab });
    } else if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('worklife:admin-select-tab', { detail: tab }));
    }
    onShowToast(`${element.code}: "${tab}" bölməsinə keçid edildi`);
    return true;
  }

  if (act.kind === 'open_staff_panel') {
    const role = act.target || 'operator_dispatch_tech';
    const tabVal = `staff_${role}`;
    if (onExecuteUniversalAction) {
      onExecuteUniversalAction({ kind: 'admin_tab', value: tabVal });
    } else if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('worklife:admin-select-tab', { detail: tabVal }));
    }
    onShowToast(`${element.code}: Vəzifə paneli açıldı`);
    return true;
  }

  if (act.kind === 'open_user_tab') {
    const tab = act.target || 'home';
    onExecuteUniversalAction?.({ kind: 'user_tab', value: tab });
    onShowToast(`${element.code}: Tətbiq "${tab}" ekranına keçid edildi`);
    return true;
  }

  if (act.kind === 'open_custom_modal') {
    onOpenCustomModal({
      code: element.code,
      title: act.modalTitle?.trim() || element.label,
      body:
        act.modalBody?.trim() ||
        element.bodyText.trim() ||
        element.functionalSpec.trim() ||
        'Bu pəncərə Pult Canlı Funksiya Mühərriki vasitəsilə açılmışdır.',
    });
    return true;
  }

  if (act.kind === 'send_staff_exchange') {
    const toRole = ((act.exchangeRole || act.target || 'operator_dispatch_tech') as ExchangeRoleKey);
    const created = createStaffExchangeItem({
      kind: 'task_handoff',
      priority: 'urgent',
      fromRole: 'super_admin',
      fromName: 'Pult Avtomatik Əmr',
      toRole,
      subject: act.exchangeSubject?.trim() || `${element.label} (${element.code})`,
      body:
        element.functionalSpec.trim() ||
        element.bodyText.trim() ||
        `Pult düyməsi (${element.code}) üzərindən yönləndirilmiş canlı tapşırıq.`,
      actorUid: element.createdByUid || 'super_admin',
    });
    onShowToast(`İdarə Heyətinə göndərildi: ${created.serialCode}`);
    return true;
  }

  if (act.kind === 'export_report') {
    const fmt = act.target || 'json';
    const reading = readLivePultMetric(element.liveMetricKey || 'online_users');
    if (fmt === 'print' && typeof window !== 'undefined' && typeof window.print === 'function') {
      window.print();
      onShowToast(`${element.code}: Çap pəncərəsi açıldı`);
      return true;
    }
    const content =
      fmt === 'csv'
        ? [
            'Kod,Basliq,Gostərici',
            ...reading.rows.map((r) => `"${r.code}","${r.title.replace(/"/g, '""')}","${r.badge}"`),
          ].join('\n')
        : JSON.stringify(
            {
              exportedBy: element.code,
              label: element.label,
              exportedAtIso: new Date().toISOString(),
              metric: reading,
            },
            null,
            2
          );
    if (typeof document !== 'undefined' && typeof Blob !== 'undefined') {
      try {
        const blob = new Blob([content], {
          type: fmt === 'csv' ? 'text/csv;charset=utf-8' : 'application/json',
        });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `worklife-${element.code.toLowerCase()}.${fmt === 'csv' ? 'csv' : 'json'}`;
        a.click();
        URL.revokeObjectURL(url);
      } catch {
        // Ignore in headless test DOM
      }
    }
    onShowToast(`${element.code}: Canlı ${fmt.toUpperCase()} hesabatı ixrac edildi`);
    return true;
  }

  if (act.kind === 'open_external_url') {
    const rawUrl = (act.target || '').trim();
    if (/^(https?:\/\/|mailto:|tel:)/i.test(rawUrl) && typeof window !== 'undefined') {
      window.open(rawUrl, '_blank', 'noopener,noreferrer');
      onShowToast(`${element.code}: Xarici keçid açıldı`);
      return true;
    }
    onShowToast(' Təhlükəsizlik: yalnız https://, tel: və ya mailto: keçidlərinə icazə verilir');
    return true;
  }

  if (act.kind === 'trigger_selector' && typeof document !== 'undefined') {
    const sel = (act.target || '').trim();
    const targetNode =
      document.querySelector<HTMLElement>(`[data-testid="${sel}"]`) ||
      (sel.startsWith('#') || sel.startsWith('[') ? document.querySelector<HTMLElement>(sel) : null);
    if (targetNode) {
      targetNode.click();
      onShowToast(`${element.code}: "${sel}" elementi tətikləndi`);
    } else {
      onShowToast(`${element.code}: "${sel}" bu ekranda tapılmadı`);
    }
    return true;
  }

  return false;
}

// ---------- 3. SAVED TEMPLATES LIBRARY & CROSS-SCREEN DEPLOY ----------

export interface PultSavedTemplate {
  id: string;
  name: string;
  builtIn?: boolean;
  kind: BlueprintElementKind;
  buttonVariant: BlueprintButtonVariant;
  label: string;
  bodyText: string;
  functionalSpec: string;
  icon: BlueprintIconName;
  tone: BlueprintColorTone;
  width: number;
  height: number;
  customStyle?: UniversalItemStyle;
  liveAction?: BlueprintLiveAction;
  liveMetricKey?: BlueprintLiveMetricKey;
  anchorMode?: BlueprintAnchorMode;
  createdAtIso: string;
}

export const BUILTIN_PULT_TEMPLATES: PultSavedTemplate[] = [
  {
    id: 'tpl_builtin_soc_3d',
    name: 'Titan 3D · Təcili SOC Keçidi',
    builtIn: true,
    kind: 'button',
    buttonVariant: 'warning',
    label: 'Təcili SOC Mərkəzi',
    bodyText: '',
    functionalSpec: 'Təhlükəsizlik SOC panelinə birbaşa keçid edir.',
    icon: 'shield',
    tone: 'gold',
    width: 192,
    height: 44,
    customStyle: {
      bgColor: '#1E293B',
      gradientEnabled: true,
      bgColor2: '#0B4F3F',
      gradientAngleDeg: 135,
      borderColor: '#D4AF37',
      borderWidthPx: 2,
      textColor: '#FFFFFF',
      depth3dPreset: 'titan_3d',
      hoverAnim: 'lift',
      badgeText: 'SOC',
      badgeTone: 'rose',
      badgePulse: true,
    },
    liveAction: { kind: 'open_staff_panel', target: 'security_cyber' },
    createdAtIso: '2026-12-29T00:00:00.000Z',
  },
  {
    id: 'tpl_builtin_live_kpi',
    name: 'Canlı Onlayn Cihaz Sayğacı',
    builtIn: true,
    kind: 'kpi_card',
    buttonVariant: 'primary',
    label: 'Onlayn Cihazlar',
    bodyText: '',
    functionalSpec: 'Canlı telemetriya üzrə qoşulan cihazların sayını göstərir.',
    icon: 'cpu',
    tone: 'emerald',
    width: 224,
    height: 96,
    liveMetricKey: 'online_users',
    customStyle: {
      depth3dPreset: 'crystal_bevel',
      badgeText: 'CANLI',
      badgeTone: 'emerald',
      badgePulse: true,
    },
    createdAtIso: '2026-12-29T00:00:00.000Z',
  },
  {
    id: 'tpl_builtin_ex_handoff',
    name: 'Operatora Sürətli EX- Tapşırıq',
    builtIn: true,
    kind: 'button',
    buttonVariant: 'primary',
    label: 'Operatora EX- Göndər',
    bodyText: '',
    functionalSpec: 'Operator növbəsinə təcili EX- tapşırığı yaradır.',
    icon: 'send',
    tone: 'sky',
    width: 192,
    height: 40,
    liveAction: {
      kind: 'send_staff_exchange',
      target: 'operator_dispatch_tech',
      exchangeRole: 'operator_dispatch_tech',
      exchangeSubject: 'Pult üzərindən təcili yoxlama tapşırığı',
    },
    createdAtIso: '2026-12-29T00:00:00.000Z',
  },
  {
    id: 'tpl_builtin_soc_gauge',
    name: 'SOC Təhlükə Spidometri',
    builtIn: true,
    kind: 'mini_gauge',
    buttonVariant: 'primary',
    label: 'Təhlükə İndikatoru',
    bodyText: '',
    functionalSpec: 'Aktiv kiber insident və bloklanmış IP səviyyəsini göstərir.',
    icon: 'radar',
    tone: 'rose',
    width: 216,
    height: 112,
    liveMetricKey: 'soc_threats',
    createdAtIso: '2026-12-29T00:00:00.000Z',
  },
];

export function loadPultTemplates(): PultSavedTemplate[] {
  const custom = storageGet<PultSavedTemplate[]>(PULT_TEMPLATES_STORAGE_KEY, []);
  const cleanCustom = Array.isArray(custom) ? custom : [];
  return [...BUILTIN_PULT_TEMPLATES, ...cleanCustom];
}

export function saveElementAsPultTemplate(
  element: CustomBlueprintElement,
  customName?: string
): PultSavedTemplate {
  const existing = storageGet<PultSavedTemplate[]>(PULT_TEMPLATES_STORAGE_KEY, []);
  const list = Array.isArray(existing) ? existing : [];
  const tpl: PultSavedTemplate = {
    id: `tpl_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    name: sanitizeText(customName?.trim() || element.label, 64) || element.label,
    builtIn: false,
    kind: element.kind,
    buttonVariant: element.buttonVariant,
    label: element.label,
    bodyText: element.bodyText,
    functionalSpec: element.functionalSpec,
    icon: element.icon,
    tone: element.tone,
    width: element.width,
    height: element.height,
    customStyle: element.customStyle ? { ...element.customStyle } : undefined,
    liveAction: element.liveAction ? { ...element.liveAction } : undefined,
    liveMetricKey: element.liveMetricKey,
    anchorMode: element.anchorMode,
    createdAtIso: new Date().toISOString(),
  };
  storageSet(PULT_TEMPLATES_STORAGE_KEY, [tpl, ...list].slice(0, 50));
  return tpl;
}

export function deletePultTemplate(templateId: string): void {
  const existing = storageGet<PultSavedTemplate[]>(PULT_TEMPLATES_STORAGE_KEY, []);
  if (!Array.isArray(existing)) return;
  storageSet(
    PULT_TEMPLATES_STORAGE_KEY,
    existing.filter((t) => t.id !== templateId)
  );
}

export function deployTemplateToContexts(params: {
  items: CustomBlueprintElement[];
  template: PultSavedTemplate;
  targets: Array<{ contextKey: string; contextLabel: string }>;
  actorUid: string;
}): { nextItems: CustomBlueprintElement[]; createdList: CustomBlueprintElement[] } {
  let cursor = params.items;
  const createdList: CustomBlueprintElement[] = [];
  for (const tgt of params.targets) {
    const res = createBlueprintElement(cursor, {
      kind: params.template.kind,
      buttonVariant: params.template.buttonVariant,
      contextKey: normalizeBlueprintContextKey(tgt.contextKey),
      contextLabel: tgt.contextLabel,
      label: params.template.label,
      bodyText: params.template.bodyText,
      functionalSpec: params.template.functionalSpec,
      icon: params.template.icon,
      tone: params.template.tone,
      width: params.template.width,
      height: params.template.height,
      customStyle: params.template.customStyle ? { ...params.template.customStyle } : undefined,
      liveAction: params.template.liveAction ? { ...params.template.liveAction } : undefined,
      liveMetricKey: params.template.liveMetricKey,
      anchorMode: params.template.anchorMode,
      createdByUid: params.actorUid,
    });
    cursor = res.nextItems;
    createdList.push(res.created);
  }
  return { nextItems: cursor, createdList };
}

// ---------- 4. TIME-MACHINE SNAPSHOTS & ARCHIVE SYNC ----------

export interface PultDesignSnapshot {
  id: string;
  refCode: string;
  name: string;
  createdAtIso: string;
  createdByUid: string;
  blueprintCount: number;
  zoneCount: number;
  layoutMap: UniversalUiLayoutMap;
  blueprints: CustomBlueprintElement[];
}

export function loadPultSnapshots(): PultDesignSnapshot[] {
  const list = storageGet<PultDesignSnapshot[]>(PULT_SNAPSHOTS_STORAGE_KEY, []);
  return Array.isArray(list) ? list : [];
}

export function createPultSnapshot(params: {
  name: string;
  layoutMap: UniversalUiLayoutMap;
  blueprints: CustomBlueprintElement[];
  actorUid: string;
}): PultDesignSnapshot {
  const list = loadPultSnapshots();
  const refCode = `PULT-SNAP-${String(list.length + 1).padStart(3, '0')}`;
  const cleanName = sanitizeText(params.name.trim() || `Dizayn Versiyası #${list.length + 1}`, 72);
  const snap: PultDesignSnapshot = {
    id: `psnap_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    refCode,
    name: cleanName,
    createdAtIso: new Date().toISOString(),
    createdByUid: params.actorUid || 'super_admin',
    blueprintCount: params.blueprints.length,
    zoneCount: Object.keys(params.layoutMap.zones || {}).length,
    layoutMap: normalizeUniversalUiLayout(params.layoutMap),
    blueprints: params.blueprints,
  };
  storageSet(PULT_SNAPSHOTS_STORAGE_KEY, [snap, ...list].slice(0, 30));

  // Automatically synchronize with Admin Official Archive
  archiveRecordItem(
    {
      refCode,
      category: 'manual',
      title: `Pult Dizayn Versiyası: ${cleanName}`,
      summary: `${snap.blueprintCount} konstruktor obyekti və ${snap.zoneCount} ekran zonası üzrə tam Pult nüsxəsi.`,
      sourceRole: 'Pult Time-Machine',
      actorName: params.actorUid || 'Super Admin',
      tags: ['Pult', 'Dizayn', refCode],
      payloadJson: JSON.stringify({
        refCode,
        blueprintCount: snap.blueprintCount,
        zoneCount: snap.zoneCount,
      }),
      origin: 'system_sync',
    },
    params.actorUid || 'super_admin'
  );

  return snap;
}

export function restorePultSnapshot(
  snapshotId: string,
  actorUid: string
): PultDesignSnapshot | null {
  const found = loadPultSnapshots().find((s) => s.id === snapshotId);
  if (!found) return null;
  saveUniversalUiLayout(found.layoutMap, actorUid);
  saveCustomBlueprints(
    found.blueprints,
    actorUid,
    `Pult versiyası bərpa edildi: ${found.refCode} (${found.name})`
  );
  return found;
}

export function deletePultSnapshot(snapshotId: string): void {
  const next = loadPultSnapshots().filter((s) => s.id !== snapshotId);
  storageSet(PULT_SNAPSHOTS_STORAGE_KEY, next);
}

export function exportPultBundleJson(
  layoutMap?: UniversalUiLayoutMap,
  blueprints?: CustomBlueprintElement[]
): string {
  return JSON.stringify(
    {
      schema: 'worklife_pult_bundle_v2',
      exportedAtIso: new Date().toISOString(),
      layoutMap: layoutMap ?? loadUniversalUiLayout(),
      blueprints: blueprints ?? loadCustomBlueprints(),
    },
    null,
    2
  );
}

export function importPultBundleJson(
  rawJson: string,
  actorUid: string
): { ok: true; blueprintCount: number; zoneCount: number } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(rawJson) as {
      layoutMap?: Partial<UniversalUiLayoutMap>;
      blueprints?: CustomBlueprintElement[];
    };
    if (!parsed || typeof parsed !== 'object') {
      return { ok: false, error: 'Yanlış JSON formatı' };
    }
    const cleanLayout = normalizeUniversalUiLayout(parsed.layoutMap || {});
    const cleanBlueprints = Array.isArray(parsed.blueprints)
      ? parsed.blueprints.filter((b) => Boolean(b && typeof b.id === 'string' && typeof b.code === 'string'))
      : [];
    saveUniversalUiLayout(cleanLayout, actorUid);
    saveCustomBlueprints(cleanBlueprints, actorUid, 'Pult JSON paketi idxal edildi');
    return {
      ok: true,
      blueprintCount: cleanBlueprints.length,
      zoneCount: Object.keys(cleanLayout.zones).length,
    };
  } catch {
    return { ok: false, error: 'JSON oxuna bilmədi — fayl formatını yoxlayın' };
  }
}

// ---------- 5. AI PULT COMMANDER (NATURAL LANGUAGE AZERBAIJANI GENERATOR) ----------

export const AI_PULT_SAMPLE_PROMPTS: string[] = [
  'Sağ üstdə qızılı 3D Maliyyə Hesabatı düyməsi yarat və Maliyyə panelinə bağla',
  'Canlı onlayn istifadəçi sayğacı KPI kartı yarat',
  'SOC təhlükə spidometri yarat və CANLI nişanı qoy',
  'Sağ altda Operatora təcili EX- tapşırıq göndərən yaşıl düymə yarat',
];

export function executeAiPultCommand(params: {
  prompt: string;
  items: CustomBlueprintElement[];
  contextKey: string;
  contextLabel: string;
  actorUid: string;
}): { nextItems: CustomBlueprintElement[]; created: CustomBlueprintElement; summaryAz: string } {
  const raw = params.prompt.trim();
  const lower = raw.toLocaleLowerCase('az');

  // 1. Detect widget kind
  let kind: BlueprintElementKind = 'button';
  if (/spidometr|indikator|skala|gauge/.test(lower)) kind = 'mini_gauge';
  else if (/kpi|sayğac|saygac|statistika kart/.test(lower)) kind = 'kpi_card';
  else if (/cədvəl|cedvel|siyahı|siyahi/.test(lower)) kind = 'mini_table';
  else if (/axtarış|axtaris|input|xana/.test(lower)) kind = 'input_box';
  else if (/saat|taymer|növbə saat/.test(lower)) kind = 'live_clock';
  else if (/banner|reklam/.test(lower)) kind = 'media_banner';
  else if (/bölmə|bolme|blok|pəncərə/.test(lower) && !/düymə|duyme|buton/.test(lower)) kind = 'section';

  // 2. Detect color tone & 3D style
  let tone: BlueprintColorTone = 'emerald';
  let bgHex = '#0B4F3F';
  let borderHex = '#10B981';
  if (/qızıl|qizil|sarı|sari|amber/.test(lower)) {
    tone = 'gold';
    bgHex = '#2A220B';
    borderHex = '#D4AF37';
  } else if (/qırmızı|qirmizi|təcili|tecili|xəbərdar|sos/.test(lower)) {
    tone = 'rose';
    bgHex = '#2A121B';
    borderHex = '#EF4444';
  } else if (/mavi|göy|goy|firuzə/.test(lower)) {
    tone = 'sky';
    bgHex = '#10233D';
    borderHex = '#38BDF8';
  } else if (/şüşə|suse|boz|şəffaf/.test(lower)) {
    tone = 'slate';
    bgHex = '#0E1729';
    borderHex = '#94A3B8';
  }

  const wants3d = /3d|titan|qabarıq|kristal|premium/.test(lower);
  const wantsBadge = /canlı|canli|nişan|nisan|təcili|tecili/.test(lower);

  // 3. Detect anchor & coordinates
  let anchorMode: BlueprintAnchorMode = 'top_left';
  const vpW = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const vpH = typeof window !== 'undefined' ? window.innerHeight : 720;
  let x: number | undefined;
  let y: number | undefined;
  if (/sağ üst|sag ust|yuxarı sağ|yuxari sag/.test(lower)) {
    anchorMode = 'top_right';
    x = Math.max(40, vpW - 240);
    y = 80;
  } else if (/sağ alt|sag alt|aşağı sağ|asagi sag/.test(lower)) {
    anchorMode = 'bottom_right';
    x = Math.max(40, vpW - 240);
    y = Math.max(80, vpH - 120);
  } else if (/sol alt|aşağı sol/.test(lower)) {
    anchorMode = 'bottom_left';
    x = 32;
    y = Math.max(80, vpH - 120);
  } else if (/mərkəz|merkez|orta/.test(lower)) {
    anchorMode = 'center';
    x = Math.round(vpW / 2 - 110);
    y = Math.round(vpH / 2 - 50);
  }

  // 4. Detect live metric & live action wiring
  let liveMetricKey: BlueprintLiveMetricKey = 'online_users';
  if (/soc|təhlükə|tehluke|hücum|hucum|kiber/.test(lower)) liveMetricKey = 'soc_threats';
  else if (/elan|iş|is /.test(lower)) liveMetricKey = 'active_jobs';
  else if (/market|sifariş|sifaris/.test(lower)) liveMetricKey = 'market_orders';
  else if (/bilet|müraciət|muraciet|operator/.test(lower)) liveMetricKey = 'open_tickets';
  else if (/mübadilə|mubadile|ex-/.test(lower)) liveMetricKey = 'staff_exchanges';
  else if (/arxiv/.test(lower)) liveMetricKey = 'archive_records';
  else if (/maliyyə|maliyye|gəlir|gelir|dövriyyə|qaime/.test(lower)) liveMetricKey = 'revenue_turnover';

  let liveAction: BlueprintLiveAction = { kind: 'none', target: '' };
  let icon: BlueprintIconName = 'sparkles';

  if (/ex-|tapşırıq göndər|tapsiriq gonder|mübadilə göndər/.test(lower)) {
    const roleTarget = /hr|kadr/.test(lower)
      ? 'hr_manager'
      : /soc|təhlükəsizlik/.test(lower)
        ? 'security_cyber'
        : /maliyyə|maliyye/.test(lower)
          ? 'finance_accounting'
          : 'operator_dispatch_tech';
    liveAction = {
      kind: 'send_staff_exchange',
      target: roleTarget,
      exchangeRole: roleTarget,
      exchangeSubject: raw.slice(0, 72),
    };
    icon = 'send';
  } else if (/csv|ixrac|eksport|yüklə/.test(lower)) {
    liveAction = { kind: 'export_report', target: /json/.test(lower) ? 'json' : 'csv' };
    icon = 'download';
  } else if (/soc|təhlükəsizlik panel|kiber/.test(lower)) {
    liveAction = { kind: 'open_staff_panel', target: 'security_cyber' };
    icon = 'shield';
  } else if (/hr|kadr/.test(lower)) {
    liveAction = { kind: 'open_staff_panel', target: 'hr_manager' };
    icon = 'users';
  } else if (/operator|dispetçer/.test(lower)) {
    liveAction = { kind: 'open_staff_panel', target: 'operator_dispatch_tech' };
    icon = 'phone';
  } else if (/direktor/.test(lower)) {
    liveAction = { kind: 'open_staff_panel', target: 'director' };
    icon = 'award';
  } else if (/marketinq/.test(lower)) {
    liveAction = { kind: 'open_staff_panel', target: 'marketing_analytics' };
    icon = 'chart';
  } else if (/maliyyə|maliyye|qaimə/.test(lower)) {
    liveAction = { kind: 'open_admin_tab', target: 'finance' };
    icon = 'wallet';
  } else if (/arxiv/.test(lower)) {
    liveAction = { kind: 'open_admin_tab', target: 'archive' };
    icon = 'archive';
  } else if (/xəritə|xerite/.test(lower)) {
    liveAction = { kind: 'open_admin_tab', target: 'map' };
    icon = 'map';
  } else if (/pəncərə aç|modal/.test(lower)) {
    liveAction = { kind: 'open_custom_modal', target: 'modal', modalTitle: 'AI Məlumat Pəncərəsi', modalBody: raw };
    icon = 'eye';
  }

  // 5. Build clean readable label
  const quoted = raw.match(/["«“]([^"»”]{2,42})["»”]/);
  let label = quoted ? quoted[1].trim() : '';
  if (!label) {
    if (kind === 'kpi_card') label = 'Canlı KPI Göstərici';
    else if (kind === 'mini_gauge') label = 'Canlı Spidometr';
    else if (liveAction.kind === 'open_admin_tab' && liveAction.target === 'finance') label = 'Maliyyə Hesabatı';
    else if (liveAction.kind === 'open_staff_panel' && liveAction.target === 'security_cyber') label = 'Təcili SOC Paneli';
    else if (liveAction.kind === 'send_staff_exchange') label = 'Təcili EX- Tapşırıq';
    else if (liveAction.kind === 'export_report') label = 'Hesabatı İxrac Et';
    else label = sanitizeText(raw.slice(0, 28), 32) || 'AI Yeni Element';
  }

  const customStyle: UniversalItemStyle | undefined =
    wants3d || wantsBadge
      ? {
          bgColor: bgHex,
          borderColor: borderHex,
          borderWidthPx: 2,
          textColor: '#FFFFFF',
          ...(wants3d ? { depth3dPreset: 'titan_3d', hoverAnim: 'lift' } : {}),
          ...(wantsBadge
            ? {
                badgeText: /təcili|tecili/.test(lower) ? 'TƏCİLİ' : 'CANLI',
                badgeTone: tone === 'rose' ? 'rose' : 'emerald',
                badgePulse: true,
              }
            : {}),
        }
      : undefined;

  const { nextItems, created } = createBlueprintElement(params.items, {
    kind,
    buttonVariant: tone === 'rose' || tone === 'gold' ? 'warning' : 'primary',
    contextKey: params.contextKey,
    contextLabel: params.contextLabel,
    label,
    functionalSpec: raw,
    icon,
    tone,
    x,
    y,
    anchorMode,
    liveMetricKey,
    liveAction: liveAction.kind !== 'none' ? liveAction : undefined,
    customStyle,
    createdByUid: params.actorUid,
  });

  return {
    nextItems,
    created,
    summaryAz: `AI Komandir yaratdı: ${created.code} (${created.label})`,
  };
}
