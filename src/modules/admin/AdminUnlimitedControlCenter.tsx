import { useState } from 'react';
import {
  Archive,
  ArrowDown,
  ArrowUp,
  Bot,
  Copy,
  Download,
  Edit3,
  Eye,
  EyeOff,
  Infinity as InfinityIcon,
  Layers,
  LayoutGrid,
  Lock,
  Plus,
  RotateCcw,
  Search,
  ShieldAlert,
  Sliders,
  Trash2,
  Upload,
  Zap,
} from 'lucide-react';
import { azTranslations } from '../../core/locales/az.ts';
import {
  archiveRecordItem,
  deleteAdminCustomBlock,
  loadSecuritySocState,
  removeAdminTextOverride,
  reorderAdminCustomBlock,
  resetAllAdminTextOverrides,
  runAgentDefenseScan,
  saveAdminCustomBlock,
  setAdminTextOverride,
  toggleAdminCustomBlock,
  toggleSecurityLockdown,
  updateAdminFeatureControls,
  updateAdminSystemSettings,
  updateAgentConfig,
  type AdminCustomBlock,
  type AdminFeatureControls,
  type AdminSystemConfig,
} from '../../services/worklifeStore.ts';
import { AdminCornerHelp } from './adminCornerHelp.tsx';
import {
  deleteBlueprintElement,
  loadCustomBlueprints,
  saveCustomBlueprints,
  type CustomBlueprintElement,
} from './customBlueprintStore.ts';

interface AdminUnlimitedControlCenterProps {
  accountUid: string;
  config: AdminSystemConfig;
  canEditTexts: boolean;
  canManageGovernance: boolean;
  externalSearchQuery?: string;
  onBeforeConfigChange?: (label: string, prevConfig: AdminSystemConfig) => void;
  onConfigUpdated: (next: AdminSystemConfig) => void;
  onShowToast: (msg: string) => void;
}

type ControlCenterTab = 'texts' | 'blocks' | 'controls' | 'backup' | 'presets';

const ROLE_LABELS: Record<AdminCustomBlock['targetRole'], string> = {
  all: 'Bütün Bölmələr',
  employer: 'İşsahibi',
  worker: 'Usta / İşçi',
  market: 'Market',
  delivery: 'Kuryer',
  company: 'Şirkətlər',
};

const PLACEMENT_LABELS: Record<AdminCustomBlock['placement'], string> = {
  home: 'Əsas Səhifə',
  menu: 'Menyu Daxili',
  banner: 'Üst Bildiriş Zolağı',
};

const FEATURE_SWITCHES: Array<{
  key: Exclude<keyof AdminFeatureControls, 'commissionPercent'>;
  label: string;
  hint: string;
}> = [
  {
    key: 'registrationOpen',
    label: 'Yeni Qeydiyyat Sistemi',
    hint: 'Yeni istifadəçilərin hesab açmasına icazə ver',
  },
  {
    key: 'jobPublishingOpen',
    label: 'Elan Paylaşımı',
    hint: 'İşsahiblərinin xəritədə yeni elan paylaşması',
  },
  {
    key: 'marketOrdersOpen',
    label: 'Market Material Sifarişləri',
    hint: 'Marketlərdən onlayn material sifarişi axını',
  },
  {
    key: 'courierDispatchOpen',
    label: 'Kuryer Çağırışı və Çatdırılma',
    hint: 'Canlı kuryer yönləndirmə və QR təhvil zənciri',
  },
  {
    key: 'chatsOpen',
    label: 'İstifadəçi Daxili Yazışmaları',
    hint: 'Elan və şəxsi mesajlaşma otaqlarının aktivliyi',
  },
  {
    key: 'reviewsOpen',
    label: 'Usta Reytinq & Rəy Sistemi',
    hint: 'İş tamamlandıqda ulduz və rəy yazılması',
  },
];

const ALL_DICTIONARY_ENTRIES = Object.entries(azTranslations) as Array<[string, string]>;

export function AdminUnlimitedControlCenter({
  accountUid,
  config,
  canEditTexts,
  canManageGovernance,
  externalSearchQuery = '',
  onBeforeConfigChange,
  onConfigUpdated,
  onShowToast,
}: AdminUnlimitedControlCenterProps) {
  const [activeTab, setActiveTab] = useState<ControlCenterTab>('texts');

  // Unlimited Text / Label Live Editor
  const [textSearch, setTextSearch] = useState('');
  const [cmsKey, setCmsKey] = useState('');
  const [cmsValue, setCmsValue] = useState('');
  const [showEditedOnly, setShowEditedOnly] = useState(false);

  // Unlimited Dynamic Blocks Manager
  const [editingBlockId, setEditingBlockId] = useState<string | null>(null);
  const [blockTitle, setBlockTitle] = useState('');
  const [blockDesc, setBlockDesc] = useState('');
  const [blockRole, setBlockRole] = useState<AdminCustomBlock['targetRole']>('all');
  const [blockPlacement, setBlockPlacement] = useState<AdminCustomBlock['placement']>('home');
  const [blockAccent, setBlockAccent] = useState<AdminCustomBlock['accent']>('amber');
  const [blockRoleFilter, setBlockRoleFilter] = useState<AdminCustomBlock['targetRole'] | 'filter_all'>('filter_all');

  // Global System Controls
  const [radiusDraft, setRadiusDraft] = useState(
    String(config.systemSettings.maxSearchRadiusKm ?? 500)
  );
  const [bannerDraft, setBannerDraft] = useState(config.systemSettings.maintenanceBanner || '');
  const [commissionDraft, setCommissionDraft] = useState(
    String(config.featureControls?.commissionPercent ?? 5)
  );

  // Blueprint Constructor Overview + JSON Import + SOC AI Bridge
  const [blueprints, setBlueprints] = useState<CustomBlueprintElement[]>(() => loadCustomBlueprints());
  const [importJsonDraft, setImportJsonDraft] = useState('');
  const [aiTick, setAiTick] = useState(0);
  void aiTick;
  const socState = loadSecuritySocState();

  const searchLower = (textSearch || externalSearchQuery).trim().toLowerCase();
  const filteredDictionary = ALL_DICTIONARY_ENTRIES.filter(([key, val]) => {
    const isOverridden = config.textOverrides[key] !== undefined;
    if (showEditedOnly && !isOverridden) return false;
    const liveVal = config.textOverrides[key] ?? val;
    if (!searchLower) return true;
    return (
      key.toLowerCase().includes(searchLower) ||
      liveVal.toLowerCase().includes(searchLower) ||
      val.toLowerCase().includes(searchLower)
    );
  }).slice(0, 25);

  const handleSaveTextOverride = () => {
    if (!canEditTexts) {
      onShowToast('Mətn redaktoru Super Admin tərəfindən bağlanıb.');
      return;
    }
    const cleanKey = cmsKey.trim();
    if (!cleanKey) {
      onShowToast('Açar sözünü seçin və ya daxil edin');
      return;
    }
    onBeforeConfigChange?.(`Mətn dəyişikliyi (${cleanKey})`, config);
    const next = setAdminTextOverride({
      key: cleanKey,
      value: cmsValue,
      actorUid: accountUid,
    });
    onConfigUpdated(next);
    setCmsKey('');
    setCmsValue('');
    onShowToast('Mətn dəyişikliyi canlı tətbiq edildi');
  };

  const handleSaveCustomBlock = () => {
    if (!canManageGovernance) {
      onShowToast('Dinamik bölmə idarəetməsi üçün səlahiyyət bağlıdır.');
      return;
    }
    if (!blockTitle.trim()) {
      onShowToast('Blok və ya bölmə başlığını daxil edin');
      return;
    }
    onBeforeConfigChange?.(
      editingBlockId ? `Blok yenilənməsi (${blockTitle.trim()})` : `Yeni blok (${blockTitle.trim()})`,
      config
    );
    const next = saveAdminCustomBlock({
      id: editingBlockId ?? undefined,
      title: blockTitle.trim(),
      description: blockDesc.trim(),
      targetRole: blockRole,
      placement: blockPlacement,
      accent: blockAccent,
      actorUid: accountUid,
    });
    onConfigUpdated(next);
    setEditingBlockId(null);
    setBlockTitle('');
    setBlockDesc('');
    setBlockRole('all');
    setBlockPlacement('home');
    setBlockAccent('amber');
    onShowToast(editingBlockId ? 'Dinamik blok yeniləndi' : 'Yeni dinamik blok əlavə edildi');
  };

  const handleExportConfigJson = () => {
    const payload = {
      exportedAtIso: new Date().toISOString(),
      textOverrides: config.textOverrides,
      customBlocks: config.customBlocks || [],
      featureControls: config.featureControls,
      systemSettings: config.systemSettings,
      customBlueprints: blueprints,
    };
    try {
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `worklife-admin-config-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      onShowToast('Konfiqurasiya JSON ehtiyat nüsxəsi endirildi');
    } catch {
      onShowToast('JSON ixracı bu mühitdə dəstəklənmir');
    }
  };

  const isEmergencyLocked = Boolean(
    config.featureControls &&
      !config.featureControls.registrationOpen &&
      !config.featureControls.jobPublishingOpen
  );

  const handleToggleEmergencyLock = () => {
    if (!canManageGovernance) {
      onShowToast('Fövqəladə texniki fasilə üçün səlahiyyət bağlıdır.');
      return;
    }
    const nextLock = !isEmergencyLocked;
    onBeforeConfigChange?.(
      nextLock ? 'Fövqəladə texniki fasilə açıldı' : 'Fövqəladə texniki fasilə bağlandı',
      config
    );
    updateAdminFeatureControls({
      controls: {
        registrationOpen: !nextLock,
        jobPublishingOpen: !nextLock,
      },
      actorUid: accountUid,
    });
    const nextBanner = nextLock
      ? 'Texniki baxım gedir — yeni qeydiyyat və elan paylaşımı müvəqqəti dayandırılıb.'
      : '';
    setBannerDraft(nextBanner);
    const next = updateAdminSystemSettings({
      settings: { maintenanceBanner: nextBanner },
      actorUid: accountUid,
    });
    onConfigUpdated(next);
    onShowToast(
      nextLock
        ? 'Fövqəladə texniki fasilə aktivləşdirildi'
        : 'Platforma normal iş rejiminə qaytarıldı'
    );
  };

  const handleImportConfigJson = () => {
    if (!canManageGovernance) {
      onShowToast('Ehtiyat nüsxə bərpası üçün səlahiyyət bağlıdır.');
      return;
    }
    const raw = importJsonDraft.trim();
    if (!raw) {
      onShowToast('JSON ehtiyat məzmununu yapışdırın.');
      return;
    }
    try {
      const parsed = JSON.parse(raw) as {
        textOverrides?: Record<string, string>;
        customBlocks?: AdminCustomBlock[];
        featureControls?: Partial<AdminFeatureControls>;
        systemSettings?: Partial<AdminSystemConfig['systemSettings']>;
        customBlueprints?: CustomBlueprintElement[];
      };
      onBeforeConfigChange?.('JSON Ehtiyat Bərpası', config);
      let latest = config;
      if (parsed.textOverrides && typeof parsed.textOverrides === 'object') {
        for (const [k, v] of Object.entries(parsed.textOverrides)) {
          if (typeof v === 'string') {
            latest = setAdminTextOverride({ key: k, value: v, actorUid: accountUid });
          }
        }
      }
      if (Array.isArray(parsed.customBlocks)) {
        for (const blk of parsed.customBlocks) {
          if (blk && typeof blk.title === 'string') {
            latest = saveAdminCustomBlock({
              id: blk.id,
              title: blk.title,
              description: blk.description || '',
              targetRole: blk.targetRole || 'all',
              placement: blk.placement || 'home',
              accent: blk.accent || 'amber',
              actorUid: accountUid,
            });
          }
        }
      }
      if (parsed.featureControls && typeof parsed.featureControls === 'object') {
        latest = updateAdminFeatureControls({
          controls: parsed.featureControls,
          actorUid: accountUid,
        });
      }
      if (parsed.systemSettings && typeof parsed.systemSettings === 'object') {
        latest = updateAdminSystemSettings({
          settings: parsed.systemSettings,
          actorUid: accountUid,
        });
      }
      if (Array.isArray(parsed.customBlueprints)) {
        setBlueprints(parsed.customBlueprints);
        saveCustomBlueprints(parsed.customBlueprints, accountUid, 'JSON bərpa');
      }
      onConfigUpdated(latest);
      setImportJsonDraft('');
      onShowToast('JSON ehtiyat nüsxə uğurla bərpa edildi ✓');
    } catch {
      onShowToast('Yanlış JSON formatı — bərpa edilə bilmədi.');
    }
  };

  const handleArchiveSnapshot = () => {
    const refCode = `CFG-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${String(Date.now()).slice(-3)}`;
    archiveRecordItem(
      {
        refCode,
        category: 'manual',
        title: `Limitsiz İdarəetmə Snapshot (${refCode})`,
        summary: `Mətn: ${Object.keys(config.textOverrides).length} · Blok: ${(config.customBlocks || []).length} · Pult: ${blueprints.length} · Komissiya: ${commissionDraft}% · Radius: ${radiusDraft} km`,
        sourceRole: 'Limitsiz İdarəetmə',
        actorName: accountUid,
        tags: ['snapshot', 'konfiqurasiya', 'limitsiz'],
        payloadJson: JSON.stringify({
          textOverrides: config.textOverrides,
          customBlocks: config.customBlocks || [],
          featureControls: config.featureControls,
          systemSettings: config.systemSettings,
        }),
      },
      accountUid
    );
    onShowToast(`Konfiqurasiya snapshotu Admin Arxivə yazıldı: ${refCode}`);
  };

  const handleApplyPreset = (presetId: 'standard' | 'peak' | 'pilot' | 'lockdown') => {
    if (!canManageGovernance) {
      onShowToast('Sistem rejimlərini dəyişmək üçün səlahiyyət bağlıdır.');
      return;
    }
    onBeforeConfigChange?.(`Hazır rejim: ${presetId}`, config);
    if (presetId === 'standard') {
      updateAdminFeatureControls({
        controls: {
          registrationOpen: true,
          jobPublishingOpen: true,
          marketOrdersOpen: true,
          courierDispatchOpen: true,
          chatsOpen: true,
          reviewsOpen: true,
          commissionPercent: 5,
        },
        actorUid: accountUid,
      });
      setCommissionDraft('5');
      setRadiusDraft('500');
      setBannerDraft('');
      toggleSecurityLockdown(false, '', accountUid);
      const next = updateAdminSystemSettings({
        settings: { maxSearchRadiusKm: 500, maintenanceBanner: '' },
        actorUid: accountUid,
      });
      onConfigUpdated(next);
      onShowToast('Standart İş Rejimi tətbiq edildi ✓');
    } else if (presetId === 'peak') {
      updateAdminFeatureControls({
        controls: {
          registrationOpen: true,
          jobPublishingOpen: true,
          marketOrdersOpen: true,
          courierDispatchOpen: true,
          chatsOpen: true,
          reviewsOpen: true,
        },
        actorUid: accountUid,
      });
      setRadiusDraft('150');
      setBannerDraft('Pik saat — çatdırılma və cavablar sürətləndirilmiş rejimdə işləyir.');
      const next = updateAdminSystemSettings({
        settings: {
          maxSearchRadiusKm: 150,
          maintenanceBanner: 'Pik saat — çatdırılma və cavablar sürətləndirilmiş rejimdə işləyir.',
        },
        actorUid: accountUid,
      });
      onConfigUpdated(next);
      onShowToast('Pik Saat Rejimi tətbiq edildi (Radius: 150 km).');
    } else if (presetId === 'pilot') {
      updateAdminFeatureControls({
        controls: {
          registrationOpen: true,
          jobPublishingOpen: true,
          marketOrdersOpen: false,
          courierDispatchOpen: true,
          chatsOpen: true,
          reviewsOpen: true,
        },
        actorUid: accountUid,
      });
      setBannerDraft('Pilot test rejimi aktivdir.');
      const next = updateAdminSystemSettings({
        settings: { maintenanceBanner: 'Pilot test rejimi aktivdir.' },
        actorUid: accountUid,
      });
      onConfigUpdated(next);
      onShowToast('Pilot / Məhdud Rejim tətbiq edildi.');
    } else {
      updateAdminFeatureControls({
        controls: {
          registrationOpen: false,
          jobPublishingOpen: false,
          marketOrdersOpen: false,
          courierDispatchOpen: false,
        },
        actorUid: accountUid,
      });
      toggleSecurityLockdown(true, 'Limitsiz İdarəetmə: Tam Kilid Rejimi', accountUid);
      setBannerDraft('Təcili təhlükəsizlik kilidi aktivdir.');
      const next = updateAdminSystemSettings({
        settings: { maintenanceBanner: 'Təcili təhlükəsizlik kilidi aktivdir.' },
        actorUid: accountUid,
      });
      onConfigUpdated(next);
      onShowToast('Tam Kilid & Müdafiə Rejimi aktivləşdirildi!');
    }
    setAiTick((t) => t + 1);
  };

  const sortedBlocks = [...(config.customBlocks || [])]
    .filter((blk) => {
      if (blockRoleFilter !== 'filter_all' && blk.targetRole !== blockRoleFilter) return false;
      if (!searchLower) return true;
      return (
        blk.title.toLowerCase().includes(searchLower) ||
        (blk.description && blk.description.toLowerCase().includes(searchLower)) ||
        ROLE_LABELS[blk.targetRole].toLowerCase().includes(searchLower)
      );
    })
    .sort((a, b) => a.order - b.order);

  return (
    <div data-testid="admin-unlimited-control-center" className="space-y-3">
      {/* Header + 4 Tab Switcher */}
      <div className="relative p-3 pl-5 rounded-xl bg-gradient-to-r from-[#0F172A] to-[#131F36] border border-amber-500/40 space-y-2">
        <AdminCornerHelp k="unlimited_header" className="top-1.5 left-1.5" />
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-black text-amber-300 inline-flex items-center gap-1.5">
              <InfinityIcon className="w-4 h-4 shrink-0" />
              <span>Limitsiz Dinamik İdarəetmə Mərkəzi</span>
            </p>
            <p className="text-[10px] text-slate-400">
              Proqramdakı istənilən yazını, dinamik bölmələri, sistem qaydalarını və ehtiyat nüsxələri sərbəst idarə et
            </p>
          </div>
          <span className="px-2 py-0.5 rounded-full bg-emerald-950 border border-emerald-700 text-emerald-300 text-[9.5px] font-extrabold shrink-0">
            Limitsiz ✓
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
          <div className="relative">
            <button
              type="button"
              data-testid="admin-unlimited-tab-texts"
              onClick={() => setActiveTab('texts')}
              className={`w-full !min-w-0 !min-h-9 pl-4 pr-2 rounded-lg text-[10.5px] font-extrabold border inline-flex items-center justify-center gap-1 cursor-pointer ${
                activeTab === 'texts'
                  ? 'bg-amber-500 text-slate-950 border-amber-400'
                  : 'bg-slate-900/70 text-slate-300 border-sky-500/20'
              }`}
            >
              <Edit3 className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Mətnlər ({ALL_DICTIONARY_ENTRIES.length})</span>
            </button>
            <AdminCornerHelp k="unlimited_tab_texts" className="top-0.5 left-0.5" />
          </div>

          <div className="relative">
            <button
              type="button"
              data-testid="admin-unlimited-tab-blocks"
              onClick={() => setActiveTab('blocks')}
              className={`w-full !min-w-0 !min-h-9 pl-4 pr-2 rounded-lg text-[10.5px] font-extrabold border inline-flex items-center justify-center gap-1 cursor-pointer ${
                activeTab === 'blocks'
                  ? 'bg-sky-500 text-slate-950 border-sky-400'
                  : 'bg-slate-900/70 text-slate-300 border-sky-500/20'
              }`}
            >
              <Layers className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Bloklar ({sortedBlocks.length})</span>
            </button>
            <AdminCornerHelp k="unlimited_tab_blocks" className="top-0.5 left-0.5" />
          </div>

          <div className="relative">
            <button
              type="button"
              data-testid="admin-unlimited-tab-controls"
              onClick={() => setActiveTab('controls')}
              className={`w-full !min-w-0 !min-h-9 pl-4 pr-2 rounded-lg text-[10.5px] font-extrabold border inline-flex items-center justify-center gap-1 cursor-pointer ${
                activeTab === 'controls'
                  ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                  : 'bg-slate-900/70 text-slate-300 border-sky-500/20'
              }`}
            >
              <Sliders className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Sistem Qaydaları</span>
            </button>
            <AdminCornerHelp k="unlimited_tab_controls" className="top-0.5 left-0.5" />
          </div>

          <div className="relative">
            <button
              type="button"
              data-testid="admin-unlimited-tab-backup"
              onClick={() => {
                setBlueprints(loadCustomBlueprints());
                setActiveTab('backup');
              }}
              className={`w-full !min-w-0 !min-h-9 pl-4 pr-2 rounded-lg text-[10.5px] font-extrabold border inline-flex items-center justify-center gap-1 cursor-pointer ${
                activeTab === 'backup'
                  ? 'bg-purple-500 text-white border-purple-400'
                  : 'bg-slate-900/70 text-slate-300 border-sky-500/20'
              }`}
            >
              <Download className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">İxrac &amp; Ehtiyat</span>
            </button>
            <AdminCornerHelp k="unlimited_tab_backup" className="top-0.5 left-0.5" />
          </div>

          <div className="relative">
            <button
              type="button"
              data-testid="admin-unlimited-tab-presets"
              onClick={() => {
                setAiTick((t) => t + 1);
                setActiveTab('presets');
              }}
              className={`w-full !min-w-0 !min-h-9 pl-4 pr-2 rounded-lg text-[10.5px] font-extrabold border inline-flex items-center justify-center gap-1 cursor-pointer ${
                activeTab === 'presets'
                  ? 'bg-cyan-500 text-slate-950 border-cyan-400'
                  : 'bg-slate-900/70 text-slate-300 border-sky-500/20'
              }`}
            >
              <Zap className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Rejimlər &amp; AI</span>
            </button>
            <AdminCornerHelp k="unlimited_tab_presets" className="top-0.5 left-0.5" />
          </div>
        </div>
      </div>

      {/* LIVE SYSTEM & APP PREVIEW PANEL */}
      <div
        data-testid="admin-system-live-preview"
        className="relative p-2.5 pl-5 rounded-2xl bg-[#111B2E] border-2 border-[#06B6D4] space-y-1.5"
      >
        <AdminCornerHelp k="unlimited_live_preview" className="top-1.5 left-1.5" />
        <div className="flex items-center justify-between gap-2">
          <p className="text-[10px] font-black uppercase tracking-wider text-cyan-300 inline-flex items-center gap-1.5">
            <Eye className="w-3.5 h-3.5" /> Canlı Önizləmə (İstifadəçi Tətbiqi Görünüşü)
          </p>
          <span className="px-1.5 py-0.5 rounded bg-[#0E1729] border border-[#06B6D4] text-[8.5px] font-bold text-cyan-200">
            Real-vaxt
          </span>
        </div>
        <div className="rounded-xl bg-[#0B1220] border border-[#293A57] p-2 space-y-1.5 text-[10px]">
          {(bannerDraft.trim() || config.systemSettings.maintenanceBanner) && (
            <div className="px-2 py-1 rounded-lg bg-[#2A220B] border border-[#FACC15] text-yellow-200 font-bold truncate">
              Üst Banner: {bannerDraft.trim() || config.systemSettings.maintenanceBanner}
            </div>
          )}
          {cmsKey.trim() && (
            <div className="px-2 py-1 rounded-lg bg-[#10233D] border border-[#38BDF8] text-sky-200 truncate">
              Mətn ({cmsKey.trim()}): <strong>{cmsValue || '—'}</strong>
            </div>
          )}
          {blockTitle.trim() && (
            <div className="px-2 py-1 rounded-lg bg-[#24143A] border border-[#A855F7] text-purple-200 truncate">
              Dinamik Kart: <strong>{blockTitle.trim()}</strong> · {ROLE_LABELS[blockRole]}
            </div>
          )}
          <div className="flex flex-wrap items-center gap-1.5 text-[9px] text-slate-300">
            <span className="px-1.5 py-0.5 rounded bg-[#0E1729] border border-[#10B981] text-emerald-300 font-bold">
              Komissiya: {commissionDraft}%
            </span>
            <span className="px-1.5 py-0.5 rounded bg-[#0E1729] border border-[#38BDF8] text-sky-300 font-bold">
              Radius: {radiusDraft} km
            </span>
            <span className="px-1.5 py-0.5 rounded bg-[#0E1729] border border-[#FACC15] text-yellow-300 font-bold">
              Aktiv blok: {sortedBlocks.filter((b) => b.active).length}
            </span>
            <span className="px-1.5 py-0.5 rounded bg-[#0E1729] border border-[#A855F7] text-purple-300 font-bold">
              Mətn düzəlişi: {Object.keys(config.textOverrides).length}
            </span>
          </div>
        </div>
      </div>

      {/* TAB 1: UNLIMITED FULL-APP TEXT / BUTTON LABEL EDITOR */}
      {activeTab === 'texts' && (
        <div className="space-y-3">
          {!canEditTexts ? (
            <p className="text-xs text-amber-400 font-bold p-3 rounded-xl wl-cockpit-card">
              <Lock className="w-3.5 h-3.5 inline mr-1" />
              Mətn redaktoru Super Admin tərəfindən bağlanıb.
            </p>
          ) : (
            <>
              <div className="relative p-3 pl-5 rounded-xl wl-cockpit-card space-y-2">
                <AdminCornerHelp k="unlimited_cms_editor" className="top-1.5 left-1.5" />
                <p className="text-xs font-extrabold text-white">
                  Mətn və Düymə Adı Redaktoru (Canlı Dəyişiklik)
                </p>
                <input
                  type="text"
                  data-testid="admin-cms-key-input"
                  value={cmsKey}
                  onChange={(e) => setCmsKey(e.target.value)}
                  placeholder="Açar söz (məs: nav.menu, portal.employer.title və ya aşağıdan seç)"
                  className="w-full h-9 px-3 rounded-lg border border-sky-500/25 bg-[#0A1323] text-slate-100 text-xs"
                />
                <textarea
                  data-testid="admin-cms-value-input"
                  value={cmsValue}
                  onChange={(e) => setCmsValue(e.target.value)}
                  rows={2}
                  placeholder="Yeni mətn / düymə yazısı..."
                  className="w-full p-2.5 rounded-lg border border-sky-500/25 bg-[#0A1323] text-slate-100 text-xs"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <button
                      type="button"
                      data-testid="admin-cms-save-btn"
                      onClick={handleSaveTextOverride}
                      className="!min-w-0 min-h-9 pl-4 pr-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold cursor-pointer"
                    >
                      Mətni yadda saxla
                    </button>
                    <AdminCornerHelp k="unlimited_cms_save" className="top-0.5 left-0.5" />
                  </div>
                  {Object.keys(config.textOverrides).length > 0 && (
                    <div className="relative">
                      <button
                        type="button"
                        data-testid="admin-cms-reset-all-btn"
                        onClick={() => {
                          onBeforeConfigChange?.('Bütün xüsusi mətnləri sıfırla', config);
                          onConfigUpdated(resetAllAdminTextOverrides(accountUid));
                          onShowToast('Bütün xüsusi mətnlər ilkin hala qaytarıldı');
                        }}
                        className="!min-w-0 min-h-9 pl-4 pr-3 rounded-lg bg-rose-950 border border-rose-800 text-rose-200 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Hamısını sıfırla ({Object.keys(config.textOverrides).length})</span>
                      </button>
                      <AdminCornerHelp k="unlimited_cms_reset" className="top-0.5 left-0.5" />
                    </div>
                  )}
                </div>

                {Object.entries(config.textOverrides).length > 0 && (
                  <div className="space-y-1.5 pt-2 border-t border-slate-800">
                    <p className="text-[10px] font-extrabold uppercase text-amber-300">
                      Aktiv Mətn Dəyişiklikləri ({Object.entries(config.textOverrides).length})
                    </p>
                    {Object.entries(config.textOverrides).map(([k, v]) => (
                      <div
                        key={k}
                        className="p-2 rounded-lg wl-cockpit-subcard flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="text-[10px] font-mono text-amber-400 truncate">{k}</p>
                          <p className="text-xs text-slate-200 truncate">{v}</p>
                        </div>
                        <div className="relative shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              onBeforeConfigChange?.(`Mətn sıfırlandı (${k})`, config);
                              onConfigUpdated(removeAdminTextOverride(k, accountUid));
                            }}
                            className="!min-w-0 pl-4 pr-2 py-1 rounded bg-rose-950 text-rose-300 text-[10px] font-bold cursor-pointer"
                          >
                            Sıfırla
                          </button>
                          <AdminCornerHelp k="unlimited_cms_reset_row" className="top-0.5 left-0.5" />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Searchable Full App Dictionary Browser */}
              <div className="relative p-3 pl-5 rounded-xl wl-cockpit-card space-y-2">
                <AdminCornerHelp k="unlimited_cms_catalog" className="top-1.5 left-1.5" />
                <p className="text-xs font-extrabold text-sky-300">
                  Bütün Proqram Yazıları Kataloqu ({ALL_DICTIONARY_ENTRIES.length} element)
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative flex-1 min-w-[200px]">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      data-testid="admin-unlimited-text-search"
                      value={textSearch}
                      onChange={(e) => setTextSearch(e.target.value)}
                      placeholder="İstənilən söz, düymə adı və ya açar axtar..."
                      className="w-full h-9 pl-8 pr-3 rounded-lg border border-sky-500/25 bg-[#0A1323] text-slate-100 text-xs"
                    />
                  </div>
                  <div className="relative">
                    <button
                      type="button"
                      data-testid="admin-cms-edited-only-btn"
                      onClick={() => setShowEditedOnly((v) => !v)}
                      className={`!min-w-0 h-9 pl-4 pr-3 rounded-lg border text-[10.5px] font-bold cursor-pointer ${
                        showEditedOnly
                          ? 'bg-amber-500 text-slate-950 border-amber-400'
                          : 'bg-slate-900/70 text-slate-300 border-sky-500/25'
                      }`}
                    >
                      {showEditedOnly ? 'Yalnız Redaktəli ✓' : 'Yalnız Redaktə Olunanlar'}
                    </button>
                    <AdminCornerHelp k="unlimited_cms_edited_filter" className="top-0.5 left-0.5" />
                  </div>
                </div>
                <div className="space-y-1.5 max-h-64 overflow-y-auto">
                  {filteredDictionary.map(([key, baseValue]) => {
                    const overridden = config.textOverrides[key];
                    const effective = overridden ?? baseValue;
                    return (
                      <div
                        key={key}
                        className="p-2 rounded-lg wl-cockpit-subcard flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="text-[10px] font-mono text-slate-400 truncate">{key}</p>
                          <p className="text-xs text-slate-100 truncate">
                            {effective}{' '}
                            {overridden !== undefined && (
                              <span className="text-[9.5px] text-amber-400 font-bold">(Redaktəli)</span>
                            )}
                          </p>
                        </div>
                        <div className="relative shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setCmsKey(key);
                              setCmsValue(effective);
                            }}
                            className="!min-w-0 pl-4 pr-2.5 py-1 rounded wl-btn-glass-amber text-amber-200 text-[10px] font-extrabold cursor-pointer"
                          >
                            Redaktə et
                          </button>
                          <AdminCornerHelp k="unlimited_cms_edit_row" className="top-0.5 left-0.5" />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* TAB 2: UNLIMITED DYNAMIC BLOCKS / CUSTOM SECTIONS & MENU ITEMS */}
      {activeTab === 'blocks' && (
        <div className="space-y-3">
          {!canManageGovernance ? (
            <p className="text-xs text-amber-400 font-bold p-3 rounded-xl wl-cockpit-card">
              <Lock className="w-3.5 h-3.5 inline mr-1" />
              Dinamik blok yaratma icazəsi Super Admin tərəfindən bağlanıb.
            </p>
          ) : (
            <div className="relative p-3 pl-5 rounded-xl wl-cockpit-card space-y-2">
              <AdminCornerHelp k="unlimited_block_creator" className="top-1.5 left-1.5" />
              <p className="text-xs font-extrabold text-white inline-flex items-center gap-1.5">
                <Plus className="w-3.5 h-3.5 text-sky-400" />
                <span>
                  {editingBlockId ? 'Dinamik Bloku Yenilə' : 'Yeni Limitsiz Bölmə / Kart Yarat'}
                </span>
              </p>
              <input
                type="text"
                data-testid="admin-block-title-input"
                value={blockTitle}
                onChange={(e) => setBlockTitle(e.target.value)}
                placeholder="Başlıq (məs: Yeni Kampaniya, Xüsusi Elan, Bayram Endirimi)"
                className="w-full h-9 px-3 rounded-lg border border-sky-500/25 bg-[#0A1323] text-slate-100 text-xs"
              />
              <textarea
                data-testid="admin-block-desc-input"
                value={blockDesc}
                onChange={(e) => setBlockDesc(e.target.value)}
                rows={2}
                placeholder="Təsvir / istifadəçiyə görünəcək məlumat..."
                className="w-full p-2.5 rounded-lg border border-sky-500/25 bg-[#0A1323] text-slate-100 text-xs"
              />
              <div className="grid grid-cols-3 gap-1.5">
                <select
                  data-testid="admin-block-role-select"
                  value={blockRole}
                  onChange={(e) => setBlockRole(e.target.value as AdminCustomBlock['targetRole'])}
                  className="h-9 px-2 rounded-lg border border-sky-500/25 bg-[#0A1323] text-slate-100 text-[11px]"
                >
                  {Object.entries(ROLE_LABELS).map(([k, lbl]) => (
                    <option key={k} value={k}>
                      {lbl}
                    </option>
                  ))}
                </select>
                <select
                  value={blockPlacement}
                  onChange={(e) =>
                    setBlockPlacement(e.target.value as AdminCustomBlock['placement'])
                  }
                  className="h-9 px-2 rounded-lg border border-sky-500/25 bg-[#0A1323] text-slate-100 text-[11px]"
                >
                  {Object.entries(PLACEMENT_LABELS).map(([k, lbl]) => (
                    <option key={k} value={k}>
                      {lbl}
                    </option>
                  ))}
                </select>
                <select
                  value={blockAccent}
                  onChange={(e) => setBlockAccent(e.target.value as AdminCustomBlock['accent'])}
                  className="h-9 px-2 rounded-lg border border-sky-500/25 bg-[#0A1323] text-slate-100 text-[11px]"
                >
                  <option value="amber">Qızılı / Amber</option>
                  <option value="emerald">Yaşıl</option>
                  <option value="sky">Mavi</option>
                  <option value="rose">Qırmızı</option>
                  <option value="violet">Bənövşəyi</option>
                </select>
              </div>
              <div className="flex flex-wrap gap-2">
                <div className="relative">
                  <button
                    type="button"
                    data-testid="admin-block-save-btn"
                    onClick={handleSaveCustomBlock}
                    className="!min-w-0 min-h-9 pl-4 pr-3 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-extrabold cursor-pointer"
                  >
                    {editingBlockId ? 'Dəyişikliyi Saxla' : 'Bloku Əlavə Et'}
                  </button>
                  <AdminCornerHelp k="unlimited_block_save" className="top-0.5 left-0.5" />
                </div>
                {editingBlockId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingBlockId(null);
                      setBlockTitle('');
                      setBlockDesc('');
                    }}
                    className="!min-w-0 min-h-9 px-3 rounded-lg wl-btn-glass-slate text-slate-200 text-xs font-bold cursor-pointer"
                  >
                    Ləğv et
                  </button>
                )}
              </div>
            </div>
          )}

          <div className="relative p-3 pl-5 rounded-xl wl-cockpit-card space-y-2">
            <AdminCornerHelp k="unlimited_block_list" className="top-1.5 left-1.5" />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-extrabold text-amber-300">
                Aktiv Dinamik Bloklar ({sortedBlocks.length})
              </p>
              <div className="relative">
                <select
                  data-testid="admin-block-filter-select"
                  value={blockRoleFilter}
                  onChange={(e) =>
                    setBlockRoleFilter(e.target.value as AdminCustomBlock['targetRole'] | 'filter_all')
                  }
                  className="h-8 pl-5 pr-2 rounded-lg border border-sky-500/25 bg-[#0A1323] text-slate-100 text-[10.5px]"
                >
                  <option value="filter_all">Hamısı (Bütün Portallar)</option>
                  {Object.entries(ROLE_LABELS).map(([k, lbl]) => (
                    <option key={k} value={k}>
                      {lbl}
                    </option>
                  ))}
                </select>
                <AdminCornerHelp k="unlimited_block_filter" className="top-0.5 left-0.5" />
              </div>
            </div>
            {sortedBlocks.length === 0 ? (
              <p className="text-xs text-slate-400">
                Hələ dinamik blok əlavə edilməyib. Yuxarıdakı formdan istənilən sayda bölmə və kart yarada bilərsiniz.
              </p>
            ) : (
              sortedBlocks.map((blk) => (
                <div
                  key={blk.id}
                  data-testid={`admin-custom-block-${blk.id}`}
                  className="p-2.5 rounded-xl wl-cockpit-subcard flex items-start justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-white truncate">
                      #{blk.order} · {blk.title}{' '}
                      {!blk.active && <span className="text-rose-400">(Gizli)</span>}
                    </p>
                    <p className="text-[10.5px] text-slate-400 truncate">
                      {ROLE_LABELS[blk.targetRole]} · {PLACEMENT_LABELS[blk.placement]}
                      {blk.description ? ` — ${blk.description}` : ''}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1 shrink-0">
                    <div className="relative">
                      <button
                        type="button"
                        data-testid={`admin-block-dup-${blk.id}`}
                        aria-label="Kopyala"
                        title="Bloku kopyala"
                        onClick={() => {
                          onBeforeConfigChange?.(`Blok kopyalandı (${blk.title})`, config);
                          onConfigUpdated(
                            saveAdminCustomBlock({
                              title: `${blk.title} (Kopya)`,
                              description: blk.description || '',
                              targetRole: blk.targetRole,
                              placement: blk.placement,
                              accent: blk.accent,
                              actorUid: accountUid,
                            })
                          );
                          onShowToast(`"${blk.title}" kopyalandı`);
                        }}
                        className="!min-w-0 p-1.5 pl-4 rounded bg-purple-950 border border-purple-500/50 text-purple-200 cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <AdminCornerHelp k="unlimited_block_duplicate" className="top-0.5 left-0.5" />
                    </div>
                    <div className="relative">
                      <button
                        type="button"
                        data-testid={`admin-block-edit-${blk.id}`}
                        aria-label="Redaktə et"
                        onClick={() => {
                          setEditingBlockId(blk.id);
                          setBlockTitle(blk.title);
                          setBlockDesc(blk.description || '');
                          setBlockRole(blk.targetRole);
                          setBlockPlacement(blk.placement);
                          setBlockAccent(blk.accent);
                          onShowToast(`"${blk.title}" redaktə formasına yükləndi`);
                        }}
                        className="!min-w-0 p-1.5 pl-4 rounded bg-sky-950 border border-sky-500/50 text-sky-200 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <AdminCornerHelp k="unlimited_block_edit_btn" className="top-0.5 left-0.5" />
                    </div>
                    <div className="relative">
                      <button
                        type="button"
                        aria-label="Yuxarı"
                        onClick={() => {
                          onBeforeConfigChange?.(`Blok sırası (${blk.title})`, config);
                          onConfigUpdated(
                            reorderAdminCustomBlock({
                              blockId: blk.id,
                              direction: -1,
                              actorUid: accountUid,
                            })
                          );
                        }}
                        className="!min-w-0 p-1.5 pl-4 rounded wl-btn-glass-slate text-slate-200 cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <AdminCornerHelp k="unlimited_block_move_btn" className="top-0.5 left-0.5" />
                    </div>
                    <button
                      type="button"
                      aria-label="Aşağı"
                      onClick={() => {
                        onBeforeConfigChange?.(`Blok sırası (${blk.title})`, config);
                        onConfigUpdated(
                          reorderAdminCustomBlock({
                            blockId: blk.id,
                            direction: 1,
                            actorUid: accountUid,
                          })
                        );
                      }}
                      className="!min-w-0 p-1.5 rounded wl-btn-glass-slate text-slate-200 cursor-pointer"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <div className="relative">
                      <button
                        type="button"
                        aria-label="Görünürlüyü dəyiş"
                        onClick={() => {
                          onBeforeConfigChange?.(`Blok görünürlüyü (${blk.title})`, config);
                          onConfigUpdated(
                            toggleAdminCustomBlock({ blockId: blk.id, actorUid: accountUid })
                          );
                        }}
                        className="!min-w-0 p-1.5 pl-4 rounded wl-btn-glass-amber text-amber-300 cursor-pointer"
                      >
                        {blk.active ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                      </button>
                      <AdminCornerHelp k="unlimited_block_toggle_btn" className="top-0.5 left-0.5" />
                    </div>
                    <div className="relative">
                      <button
                        type="button"
                        aria-label="Sil"
                        onClick={() => {
                          onBeforeConfigChange?.(`Blok silindi (${blk.title})`, config);
                          onConfigUpdated(
                            deleteAdminCustomBlock({ blockId: blk.id, actorUid: accountUid })
                          );
                          onShowToast('Dinamik blok silindi');
                        }}
                        className="!min-w-0 p-1.5 pl-4 rounded bg-rose-950 text-rose-300 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                      <AdminCornerHelp k="unlimited_block_delete_btn" className="top-0.5 left-0.5" />
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 3: GLOBAL SYSTEM & FEATURE GOVERNANCE */}
      {activeTab === 'controls' && (
        <div className="space-y-3">
          <div className="relative p-3 pl-5 rounded-xl wl-cockpit-card space-y-2">
            <AdminCornerHelp k="unlimited_feature_switches" className="top-1.5 left-1.5" />
            <p className="text-xs font-extrabold text-white">
              Qlobal Modul və Funksiya Açarları (Real Vaxt)
            </p>
            <div className="space-y-1.5">
              {FEATURE_SWITCHES.map((sw) => {
                const enabled = Boolean(config.featureControls?.[sw.key] ?? true);
                return (
                  <div
                    key={sw.key}
                    className="p-2.5 rounded-lg wl-cockpit-subcard flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-100 truncate">{sw.label}</p>
                      <p className="text-[10px] text-slate-400 truncate">{sw.hint}</p>
                    </div>
                    <div className="relative shrink-0">
                      <button
                        type="button"
                        data-testid={`admin-feature-toggle-${sw.key}`}
                        onClick={() => {
                          onBeforeConfigChange?.(`Modul açarı (${sw.label})`, config);
                          const next = updateAdminFeatureControls({
                            controls: { [sw.key]: !enabled },
                            actorUid: accountUid,
                          });
                          onConfigUpdated(next);
                          onShowToast(`${sw.label}: ${!enabled ? 'Açıq' : 'Bağlı'}`);
                        }}
                        className={`!min-w-0 min-h-8 pl-4 pr-3 rounded-lg text-[11px] font-extrabold cursor-pointer ${
                          enabled
                            ? 'bg-emerald-600 text-white'
                            : 'bg-rose-950 border border-rose-700 text-rose-200'
                        }`}
                      >
                        {enabled ? 'Açıqdır' : 'Bağlıdır'}
                      </button>
                      <AdminCornerHelp k="unlimited_feature_toggle_btn" className="top-0.5 left-0.5" />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="relative p-3 pl-5 rounded-xl wl-cockpit-card space-y-2">
            <AdminCornerHelp k="unlimited_global_limits" className="top-1.5 left-1.5" />
            <p className="text-xs font-extrabold text-white">
              Limitlər, Komissiya və Ümumi Bildiriş Zolağı
            </p>
            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-1 text-[10.5px] text-slate-300">
                <span>Xidmət komissiyası (%)</span>
                <input
                  type="number"
                  min={0}
                  max={50}
                  value={commissionDraft}
                  onChange={(e) => setCommissionDraft(e.target.value)}
                  className="w-full h-9 px-2.5 rounded-lg border border-sky-500/25 bg-[#0A1323] text-slate-100 text-xs"
                />
              </label>
              <label className="space-y-1 text-[10.5px] text-slate-300">
                <span>Maksimum axtarış radiusu (km)</span>
                <input
                  type="number"
                  min={5}
                  max={2000}
                  value={radiusDraft}
                  onChange={(e) => setRadiusDraft(e.target.value)}
                  className="w-full h-9 px-2.5 rounded-lg border border-sky-500/25 bg-[#0A1323] text-slate-100 text-xs"
                />
              </label>
            </div>
            <label className="block space-y-1 text-[10.5px] text-slate-300">
              <span>Bütün istifadəçilər üçün üst elan / baxım banneri (boş = gizli)</span>
              <input
                type="text"
                value={bannerDraft}
                onChange={(e) => setBannerDraft(e.target.value)}
                placeholder="Məs: Sistem yenilənir, sifarişlər aktivdir..."
                className="w-full h-9 px-3 rounded-lg border border-sky-500/25 bg-[#0A1323] text-slate-100 text-xs"
              />
            </label>
            <div className="relative inline-block">
              <button
                type="button"
                data-testid="admin-feature-save-limits-btn"
                onClick={() => {
                  onBeforeConfigChange?.('Qlobal limitlər və banner', config);
                  updateAdminFeatureControls({
                    controls: { commissionPercent: Number(commissionDraft) || 0 },
                    actorUid: accountUid,
                  });
                  const next = updateAdminSystemSettings({
                    settings: {
                      maxSearchRadiusKm: Number(radiusDraft) || 500,
                      maintenanceBanner: bannerDraft.trim(),
                    },
                    actorUid: accountUid,
                  });
                  onConfigUpdated(next);
                  onShowToast('Qlobal limitlər və banner yeniləndi');
                }}
                className="!min-w-0 min-h-9 pl-4 pr-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold cursor-pointer"
              >
                Qlobal Qaydaları Tətbiq Et
              </button>
              <AdminCornerHelp k="unlimited_save_limits_btn" className="top-0.5 left-0.5" />
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: EXPORT, BACKUP, EMERGENCY LOCK & PULT BLUEPRINTS */}
      {activeTab === 'backup' && (
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="relative p-3 pl-5 rounded-xl wl-cockpit-card space-y-2 border border-sky-500/40">
              <AdminCornerHelp k="unlimited_backup_export" className="top-1.5 left-1.5" />
              <p className="text-xs font-extrabold text-sky-300 inline-flex items-center gap-1.5">
                <Download className="w-4 h-4" /> Konfiqurasiya JSON İxracı
              </p>
              <p className="text-[10.5px] text-slate-400">
                Bütün mətn dəyişiklikləri ({Object.keys(config.textOverrides).length}), dinamik bloklar ({(config.customBlocks || []).length}), modul açarları və Pult elementlərini ({blueprints.length}) JSON faylı kimi endirin.
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  data-testid="admin-unlimited-export-json-btn"
                  onClick={handleExportConfigJson}
                  className="!min-w-0 min-h-8 px-3 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" /> JSON İxrac Et
                </button>
                <div className="relative">
                  <button
                    type="button"
                    data-testid="admin-unlimited-archive-snapshot-btn"
                    onClick={handleArchiveSnapshot}
                    className="!min-w-0 min-h-8 pl-5 pr-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Archive className="w-3.5 h-3.5" /> Arxivə Snapshot
                  </button>
                  <AdminCornerHelp k="unlimited_archive_snapshot" className="top-0.5 left-0.5" />
                </div>
              </div>
            </div>

            <div className="relative p-3 pl-5 rounded-xl wl-cockpit-card space-y-2 border border-rose-500/50">
              <AdminCornerHelp k="unlimited_emergency_lock" className="top-1.5 left-1.5" />
              <p className="text-xs font-extrabold text-rose-300 inline-flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4" /> Fövqəladə Texniki Fasilə (1-Klik)
              </p>
              <p className="text-[10.5px] text-slate-400">
                {isEmergencyLocked
                  ? 'Texniki fasilə hazırda AKTİVDİR — qeydiyyat və elan paylaşımı müvəqqəti bağlıdır.'
                  : 'Təcili təhlükəsizlik və ya server yeniləməsi zamanı 1 kliklə qeydiyyatı və elan paylaşımını dayandırın.'}
              </p>
              <button
                type="button"
                data-testid="admin-unlimited-emergency-btn"
                onClick={handleToggleEmergencyLock}
                className={`!min-w-0 min-h-8 px-3 rounded-lg text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer ${
                  isEmergencyLocked
                    ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                    : 'bg-rose-600 hover:bg-rose-500 text-white'
                }`}
              >
                <ShieldAlert className="w-3.5 h-3.5" />
                {isEmergencyLocked ? 'Normal Rejimə Qaytar' : 'Fövqəladə Fasiləni Aç'}
              </button>
            </div>
          </div>

          <div className="relative p-3 pl-5 rounded-xl wl-cockpit-card space-y-2 border border-purple-500/40">
            <AdminCornerHelp k="unlimited_backup_import" className="top-1.5 left-1.5" />
            <p className="text-xs font-extrabold text-purple-300 inline-flex items-center gap-1.5">
              <Upload className="w-4 h-4" /> JSON Ehtiyat Nüsxədən Bərpa Et (Import)
            </p>
            <textarea
              data-testid="admin-unlimited-import-json-input"
              value={importJsonDraft}
              onChange={(e) => setImportJsonDraft(e.target.value)}
              rows={3}
              placeholder='Əvvəl ixrac edilmiş JSON məzmununu buraya yapışdırın ({"textOverrides": ...})'
              className="w-full p-2.5 rounded-lg border border-purple-500/30 bg-[#0A1323] text-slate-100 text-[11px] font-mono"
            />
            <button
              type="button"
              data-testid="admin-unlimited-import-json-btn"
              onClick={handleImportConfigJson}
              className="!min-w-0 min-h-8 px-3 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" /> JSON-dan Bərpa Et
            </button>
          </div>

          <div className="relative p-3 pl-5 rounded-xl wl-cockpit-card space-y-2">
            <AdminCornerHelp k="unlimited_blueprints_list" className="top-1.5 left-1.5" />
            <p className="text-xs font-extrabold text-amber-300 inline-flex items-center gap-1.5">
              <LayoutGrid className="w-4 h-4" /> Pult Konstruktor Elementləri ({blueprints.length})
            </p>
            {blueprints.length === 0 ? (
              <p className="text-[11px] text-slate-400">
                Hazırda Pultdan yaradılmış xüsusi düymə və ya bölmə yoxdur.
              </p>
            ) : (
              <div className="space-y-1.5 max-h-56 overflow-y-auto">
                {blueprints.map((bp) => (
                  <div
                    key={bp.id}
                    className="p-2 rounded-lg wl-cockpit-subcard flex items-center justify-between gap-2 text-[10.5px]"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-white truncate">
                        <span className="font-mono text-amber-300 mr-1">{bp.code}</span>
                        {bp.label}
                      </p>
                      <p className="text-[9.5px] text-slate-400 truncate">
                        Ekran: {bp.contextLabel} ({bp.contextKey}) · {bp.width}×{bp.height}px
                      </p>
                    </div>
                    <div className="relative shrink-0">
                      <button
                        type="button"
                        aria-label="Sil"
                        onClick={() => {
                          const next = deleteBlueprintElement(blueprints, bp.id);
                          setBlueprints(next);
                          saveCustomBlueprints(next, accountUid, `Pult elementi silindi: ${bp.code}`);
                          onShowToast(`${bp.code} silindi`);
                        }}
                        className="!min-w-0 p-1.5 pl-4 rounded bg-rose-950 text-rose-300 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                      <AdminCornerHelp k="unlimited_blueprint_delete" className="top-0.5 left-0.5" />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 5: ONE-CLICK SYSTEM PRESETS & SOC AI BRIDGE */}
      {activeTab === 'presets' && (
        <div data-testid="admin-unlimited-presets-view" className="space-y-3">
          <div className="relative p-3 pl-5 rounded-xl wl-cockpit-card space-y-2.5 border border-cyan-500/40">
            <AdminCornerHelp k="unlimited_preset_apply" className="top-1.5 left-1.5" />
            <p className="text-xs font-extrabold text-cyan-300 inline-flex items-center gap-1.5">
              <Zap className="w-4 h-4" /> Hazır Sistem Rejimləri (1-Klik Şablonlar)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {[
                { id: 'standard' as const, title: 'Standart İş Rejimi', desc: 'Bütün 6 modul açıq, 500 km radius, 5% komissiya, kilid sönülü', color: 'border-emerald-500/45 bg-emerald-950/30 text-emerald-200' },
                { id: 'peak' as const, title: 'Pik Saat Rejimi', desc: '150 km fokus radiusu, sürətli çatdırılma bildirişi aktiv', color: 'border-sky-500/45 bg-sky-950/30 text-sky-200' },
                { id: 'pilot' as const, title: 'Pilot / Məhdud Rejim', desc: 'Market sifarişləri bağlı, əsas axın və test banneri açıq', color: 'border-amber-500/45 bg-amber-950/30 text-amber-200' },
                { id: 'lockdown' as const, title: 'Tam Kilid & Müdafiə', desc: 'SOC Fövqəladə Kilid aktiv, qeydiyyat/elan/sifariş dayandırılır', color: 'border-rose-500/50 bg-rose-950/35 text-rose-200' },
              ].map((pr) => (
                <div key={pr.id} className="relative">
                  <button
                    type="button"
                    data-testid={`unlimited-preset-${pr.id}`}
                    onClick={() => handleApplyPreset(pr.id)}
                    className={`w-full rounded-xl border p-3 pl-5 text-left cursor-pointer ${pr.color}`}
                  >
                    <p className="text-xs font-black">{pr.title}</p>
                    <p className="text-[10.5px] opacity-85 mt-0.5">{pr.desc}</p>
                  </button>
                  <AdminCornerHelp k="unlimited_preset_apply" className="top-1 left-1" />
                </div>
              ))}
            </div>
          </div>

          <div
            data-testid="unlimited-ai-bridge-card"
            className="relative p-3 pl-5 rounded-xl wl-cockpit-card space-y-2.5 border border-emerald-500/45"
          >
            <AdminCornerHelp k="unlimited_ai_bridge" className="top-1.5 left-1.5" />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-extrabold text-emerald-300 inline-flex items-center gap-1.5">
                <Bot className="w-4 h-4" /> SOC AI AGENT &amp; DEDEKTİV Canlı Körpüsü
              </p>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/40">
                Həssaslıq: {socState.agentSensitivity}
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
              <div className="p-2 rounded-lg wl-cockpit-subcard">
                <p className="text-slate-400 text-[9.5px]">AI AGENT Status</p>
                <p className="font-black text-emerald-300">{socState.agentAutoProtect ? 'Aktiv ✓' : 'Passiv'}</p>
              </div>
              <div className="p-2 rounded-lg wl-cockpit-subcard">
                <p className="text-slate-400 text-[9.5px]">AGENT Əməliyyatı</p>
                <p className="font-black text-sky-300">{socState.agentActions.length}</p>
              </div>
              <div className="p-2 rounded-lg wl-cockpit-subcard">
                <p className="text-slate-400 text-[9.5px]">DEDEKTİV Dosye</p>
                <p className="font-black text-purple-300">{socState.detectiveDossiers.length}</p>
              </div>
              <div className="p-2 rounded-lg wl-cockpit-subcard">
                <p className="text-slate-400 text-[9.5px]">Açıq SOC Təhdid</p>
                <p className="font-black text-rose-300">
                  {socState.incidents.filter((i) => i.status !== 'closed').length}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                data-testid="unlimited-ai-toggle-btn"
                onClick={() => {
                  updateAgentConfig({ agentAutoProtect: !socState.agentAutoProtect }, accountUid);
                  setAiTick((t) => t + 1);
                  onShowToast(
                    !socState.agentAutoProtect
                      ? 'AI AGENT Avto-Müdafiə aktivləşdirildi'
                      : 'AI AGENT Avto-Müdafiə dayandırıldı'
                  );
                }}
                className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-extrabold cursor-pointer"
              >
                {socState.agentAutoProtect ? 'Avto-Müdafiəni Dayandır' : 'Avto-Müdafiəni Aç'}
              </button>
              <button
                type="button"
                data-testid="unlimited-ai-scan-btn"
                onClick={() => {
                  const res = runAgentDefenseScan({
                    actorUid: accountUid,
                    actorName: 'Limitsiz İdarəetmə',
                    autoMitigate: true,
                  });
                  setAiTick((t) => t + 1);
                  onShowToast(res.summary);
                }}
                className="px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-[11px] font-extrabold cursor-pointer"
              >
                Dərhal AI Skan &amp; Müdafiə
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
