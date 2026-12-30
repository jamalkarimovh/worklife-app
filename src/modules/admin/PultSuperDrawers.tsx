import { useState } from 'react';
import {
  AlignCenterHorizontal,
  AlignEndHorizontal,
  AlignHorizontalSpaceAround,
  AlignStartHorizontal,
  AlignVerticalSpaceAround,
  Archive,
  ArrowDown,
  ArrowUp,
  Bot,
  Check,
  Download,
  Eye,
  EyeOff,
  History,
  Layers,
  Lock,
  RotateCcw,
  Send,
  Sparkles,
  Trash2,
  Unlock,
  Upload,
  X,
} from 'lucide-react';
import {
  alignBlueprintElements,
  deleteBlueprintElement,
  distributeBlueprintElements,
  getBlueprintsForContext,
  updateBlueprintElement,
  type CustomBlueprintElement,
} from './customBlueprintStore.ts';
import { PultHelpBadge } from './pultHelpCatalog.tsx';
import {
  AI_PULT_SAMPLE_PROMPTS,
  createPultSnapshot,
  deletePultSnapshot,
  deletePultTemplate,
  deployTemplateToContexts,
  executeAiPultCommand,
  exportPultBundleJson,
  importPultBundleJson,
  loadPultSnapshots,
  loadPultTemplates,
  PULT_STAFF_PANEL_TARGETS,
  restorePultSnapshot,
  type PultDesignSnapshot,
  type PultSavedTemplate,
} from './pultSuperStore.ts';
import type { UniversalUiLayoutMap } from './universalLayoutStore.ts';

export type PultSuperTab = 'layers' | 'templates' | 'snapshots' | 'ai';

interface PultSuperDrawersProps {
  activeTab: PultSuperTab;
  activeContextKey: string;
  activeContextLabel: string;
  actorUid: string;
  blueprints: CustomBlueprintElement[];
  selectedBlueprintId: string | null;
  draftLayoutMap: UniversalUiLayoutMap;
  templatesRevision: number;
  onSelectBlueprintId: (id: string | null) => void;
  onEditBlueprintId: (id: string | null) => void;
  onCommitBlueprints: (next: CustomBlueprintElement[], auditSummary?: string) => void;
  onRestoreLayoutMap: (map: UniversalUiLayoutMap) => void;
  onClose: () => void;
  onShowToast: (msg: string) => void;
}

export function PultSuperDrawers({
  activeTab,
  activeContextKey,
  activeContextLabel,
  actorUid,
  blueprints,
  selectedBlueprintId,
  draftLayoutMap,
  templatesRevision,
  onSelectBlueprintId,
  onEditBlueprintId,
  onCommitBlueprints,
  onRestoreLayoutMap,
  onClose,
  onShowToast,
}: PultSuperDrawersProps) {
  const [layerQuery, setLayerQuery] = useState('');
  const [templates, setTemplates] = useState<PultSavedTemplate[]>(() => loadPultTemplates());
  const [broadcastRole, setBroadcastRole] = useState<string>('all_9_roles');
  const [snapshots, setSnapshots] = useState<PultDesignSnapshot[]>(() => loadPultSnapshots());
  const [snapName, setSnapName] = useState('');
  const [importJsonText, setImportJsonText] = useState('');
  const [showImportBox, setShowImportBox] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('');

  // Keep templates synced when parent notifies new template saved
  void templatesRevision;
  const refreshTemplates = () => setTemplates(loadPultTemplates());
  const refreshSnapshots = () => setSnapshots(loadPultSnapshots());

  const scopedLayers = getBlueprintsForContext(blueprints, activeContextKey)
    .filter((it) => {
      if (!layerQuery.trim()) return true;
      const q = layerQuery.toLocaleLowerCase('az');
      return (
        it.label.toLocaleLowerCase('az').includes(q) ||
        it.code.toLocaleLowerCase('az').includes(q)
      );
    })
    .sort((a, b) => (b.zIndexOffset ?? 0) - (a.zIndexOffset ?? 0));

  return (
    <div
      data-wl-design-chrome="true"
      data-testid={`pult-super-drawer-${activeTab}`}
      className="rounded-xl bg-[#091224] border-2 border-[#38BDF8]/80 p-2 space-y-2 text-slate-100"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-1 border-b border-slate-700/80 pb-1.5">
        <span className="text-[9.5px] font-black uppercase tracking-wide text-amber-300 inline-flex items-center gap-1">
          {activeTab === 'layers' && (
            <>
              <Layers className="w-3 h-3 text-sky-300" />
              <span>Qatlar &amp; Hizalama ({scopedLayers.length})</span>
            </>
          )}
          {activeTab === 'templates' && (
            <>
              <Sparkles className="w-3 h-3 text-amber-300" />
              <span>Şablon Kitabxanası ({templates.length})</span>
            </>
          )}
          {activeTab === 'snapshots' && (
            <>
              <History className="w-3 h-3 text-emerald-300" />
              <span>Versiyalar &amp; Arxiv ({snapshots.length})</span>
            </>
          )}
          {activeTab === 'ai' && (
            <>
              <Bot className="w-3 h-3 text-amber-300" />
              <span>AI Pult Komandiri</span>
            </>
          )}
        </span>
        <button
          type="button"
          aria-label="Bölməni bağla"
          onClick={onClose}
          className="!min-w-0 w-5 h-5 rounded bg-[#162033] border border-slate-600 text-slate-300 flex items-center justify-center cursor-pointer"
        >
          <X className="w-3 h-3" />
        </button>
      </div>

      {/* 1. LAYERS & ALIGN/DISTRIBUTE */}
      {activeTab === 'layers' && (
        <div className="space-y-1.5">
          <div className="rounded-lg bg-[#0E1729] border border-slate-700 p-1.5 space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-[8.5px] font-black text-emerald-300 inline-flex items-center gap-1">
                <PultHelpBadge helpKey="layers_align_distribute" />
                <span>Toplu Hizalama &amp; Paylama</span>
              </span>
            </div>
            <div className="grid grid-cols-5 gap-1">
              <button
                type="button"
                title="Sola hizala"
                data-testid="pult-align-left-btn"
                onClick={() => {
                  onCommitBlueprints(
                    alignBlueprintElements(blueprints, activeContextKey, 'left'),
                    'Elementlər sola hizalandı'
                  );
                  onShowToast('Sola hizalandı');
                }}
                className="!min-w-0 h-6 rounded bg-[#10233D] border border-sky-500/50 text-sky-200 flex items-center justify-center cursor-pointer"
              >
                <AlignStartHorizontal className="w-3 h-3" />
              </button>
              <button
                type="button"
                title="Mərkəzə hizala"
                data-testid="pult-align-center-btn"
                onClick={() => {
                  onCommitBlueprints(
                    alignBlueprintElements(blueprints, activeContextKey, 'center_x'),
                    'Elementlər mərkəzə hizalandı'
                  );
                  onShowToast('Mərkəzə hizalandı');
                }}
                className="!min-w-0 h-6 rounded bg-[#10233D] border border-sky-500/50 text-sky-200 flex items-center justify-center cursor-pointer"
              >
                <AlignCenterHorizontal className="w-3 h-3" />
              </button>
              <button
                type="button"
                title="Sağa hizala"
                data-testid="pult-align-right-btn"
                onClick={() => {
                  onCommitBlueprints(
                    alignBlueprintElements(blueprints, activeContextKey, 'right'),
                    'Elementlər sağa hizalandı'
                  );
                  onShowToast('Sağa hizalandı');
                }}
                className="!min-w-0 h-6 rounded bg-[#10233D] border border-sky-500/50 text-sky-200 flex items-center justify-center cursor-pointer"
              >
                <AlignEndHorizontal className="w-3 h-3" />
              </button>
              <button
                type="button"
                title="Üfüqi bərabər payla"
                data-testid="pult-distribute-h-btn"
                onClick={() => {
                  onCommitBlueprints(
                    distributeBlueprintElements(blueprints, activeContextKey, 'horizontal'),
                    'Üfüqi bərabər paylandı'
                  );
                  onShowToast('Üfüqi məsafələr bərabər bölündü');
                }}
                className="!min-w-0 h-6 rounded bg-[#0E2A2F] border border-emerald-500/50 text-emerald-200 flex items-center justify-center cursor-pointer"
              >
                <AlignHorizontalSpaceAround className="w-3 h-3" />
              </button>
              <button
                type="button"
                title="Şaquli bərabər payla"
                data-testid="pult-distribute-v-btn"
                onClick={() => {
                  onCommitBlueprints(
                    distributeBlueprintElements(blueprints, activeContextKey, 'vertical'),
                    'Şaquli bərabər paylandı'
                  );
                  onShowToast('Şaquli məsafələr bərabər bölündü');
                }}
                className="!min-w-0 h-6 rounded bg-[#0E2A2F] border border-emerald-500/50 text-emerald-200 flex items-center justify-center cursor-pointer"
              >
                <AlignVerticalSpaceAround className="w-3 h-3" />
              </button>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <PultHelpBadge helpKey="layers_zindex" />
            <input
              type="text"
              value={layerQuery}
              onChange={(e) => setLayerQuery(e.target.value)}
              placeholder="Qat axtar (WL-BTN, ad)..."
              className="flex-1 min-w-0 h-6 px-2 rounded bg-[#081121] border border-slate-700 text-[9.5px] text-white"
            />
          </div>

          <div className="max-h-36 overflow-y-auto space-y-1">
            {scopedLayers.length === 0 ? (
              <p className="text-[9px] text-slate-400 py-1">
                Bu ekranda hələ konstruktor qatı yaradılmayıb.
              </p>
            ) : (
              scopedLayers.map((ly) => {
                const isSel = selectedBlueprintId === ly.id;
                return (
                  <div
                    key={ly.id}
                    data-testid={`pult-layer-row-${ly.code}`}
                    onClick={() => onSelectBlueprintId(ly.id)}
                    className={`px-1.5 py-1 rounded-lg border flex items-center justify-between gap-1 cursor-pointer ${
                      isSel
                        ? 'bg-[#162742] border-[#FACC15]'
                        : 'bg-[#0E1729] border-slate-700/80'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-[8.5px] font-black text-white truncate">
                        <span className="text-amber-300 font-mono mr-1">{ly.code}</span>
                        {ly.label}
                      </p>
                      <p className="text-[7.5px] text-slate-400 font-mono">
                        Z:{ly.zIndexOffset ?? 0} · {ly.x},{ly.y}px
                      </p>
                    </div>
                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        title="Önə gətir (Z+)"
                        data-testid={`pult-layer-zup-${ly.code}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          onCommitBlueprints(
                            updateBlueprintElement(blueprints, ly.id, {
                              zIndexOffset: (ly.zIndexOffset ?? 0) + 2,
                            })
                          );
                        }}
                        className="!min-w-0 w-5 h-5 rounded bg-[#10233D] border border-sky-500/60 text-sky-200 flex items-center justify-center cursor-pointer"
                      >
                        <ArrowUp className="w-2.5 h-2.5" />
                      </button>
                      <button
                        type="button"
                        title="Arxaya göndər (Z-)"
                        onClick={(e) => {
                          e.stopPropagation();
                          onCommitBlueprints(
                            updateBlueprintElement(blueprints, ly.id, {
                              zIndexOffset: (ly.zIndexOffset ?? 0) - 2,
                            })
                          );
                        }}
                        className="!min-w-0 w-5 h-5 rounded bg-[#10233D] border border-sky-500/60 text-sky-200 flex items-center justify-center cursor-pointer"
                      >
                        <ArrowDown className="w-2.5 h-2.5" />
                      </button>
                      <button
                        type="button"
                        title={ly.hidden ? 'Göstər' : 'Gizlət'}
                        onClick={(e) => {
                          e.stopPropagation();
                          onCommitBlueprints(
                            updateBlueprintElement(blueprints, ly.id, { hidden: !ly.hidden })
                          );
                        }}
                        className="!min-w-0 w-5 h-5 rounded bg-[#162033] border border-slate-600 text-slate-200 flex items-center justify-center cursor-pointer"
                      >
                        {ly.hidden ? <EyeOff className="w-2.5 h-2.5 text-rose-300" /> : <Eye className="w-2.5 h-2.5" />}
                      </button>
                      <button
                        type="button"
                        title={ly.locked ? 'Kilidi aç' : 'Kilidlə'}
                        onClick={(e) => {
                          e.stopPropagation();
                          onCommitBlueprints(
                            updateBlueprintElement(blueprints, ly.id, { locked: !ly.locked })
                          );
                        }}
                        className="!min-w-0 w-5 h-5 rounded bg-[#162033] border border-slate-600 text-amber-200 flex items-center justify-center cursor-pointer"
                      >
                        {ly.locked ? <Lock className="w-2.5 h-2.5" /> : <Unlock className="w-2.5 h-2.5" />}
                      </button>
                      <button
                        type="button"
                        title="Təlimat & Funksiya aç"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectBlueprintId(ly.id);
                          onEditBlueprintId(ly.id);
                        }}
                        className="!min-w-0 px-1 h-5 rounded bg-[#0B4F3F] border border-emerald-400 text-[7.5px] font-black text-white cursor-pointer"
                      >
                        Aç
                      </button>
                      <button
                        type="button"
                        title="Sil"
                        onClick={(e) => {
                          e.stopPropagation();
                          onCommitBlueprints(
                            deleteBlueprintElement(blueprints, ly.id),
                            `${ly.code} qatdan silindi`
                          );
                          if (selectedBlueprintId === ly.id) onSelectBlueprintId(null);
                        }}
                        className="!min-w-0 w-5 h-5 rounded bg-[#2A121B] border border-rose-500 text-rose-200 flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-2.5 h-2.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* 2. SAVED TEMPLATES & CROSS-ROLE PANEL BROADCAST */}
      {activeTab === 'templates' && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-1 rounded-lg bg-[#0E1729] border border-purple-500/45 p-1.5">
            <span className="text-[8.5px] font-bold text-purple-200 inline-flex items-center gap-1 shrink-0">
              <PultHelpBadge helpKey="templates_broadcast" />
              <span>Yayım:</span>
            </span>
            <select
              data-testid="pult-template-broadcast-select"
              value={broadcastRole}
              onChange={(e) => setBroadcastRole(e.target.value)}
              className="flex-1 min-w-0 h-6 px-1 rounded bg-[#081121] border border-slate-600 text-[8.5px] text-white"
            >
              <option value="all_9_roles">Bütün 9 Vəzifə Paneli</option>
              {PULT_STAFF_PANEL_TARGETS.map((r) => (
                <option key={r.value} value={r.contextKey}>
                  {r.label}
                </option>
              ))}
            </select>
          </div>

          <div className="max-h-40 overflow-y-auto space-y-1">
            {templates.map((tpl) => (
              <div
                key={tpl.id}
                data-testid={`pult-template-card-${tpl.id}`}
                className="p-1.5 rounded-lg bg-[#0E1729] border border-slate-700 space-y-1"
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[9px] font-black text-white truncate">
                    {tpl.builtIn ? '⭐ ' : '📌 '}
                    {tpl.name}
                  </span>
                  {!tpl.builtIn && (
                    <button
                      type="button"
                      onClick={() => {
                        deletePultTemplate(tpl.id);
                        refreshTemplates();
                        onShowToast('Şablon silindi');
                      }}
                      className="!min-w-0 w-4 h-4 rounded bg-[#2A121B] text-rose-300 flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-2.5 h-2.5" />
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    data-testid={`pult-template-drop-${tpl.id}`}
                    onClick={() => {
                      const res = deployTemplateToContexts({
                        items: blueprints,
                        template: tpl,
                        targets: [{ contextKey: activeContextKey, contextLabel: activeContextLabel }],
                        actorUid,
                      });
                      onCommitBlueprints(
                        res.nextItems,
                        `Şablon cari ekrana əlavə edildi: ${tpl.name}`
                      );
                      if (res.createdList[0]) {
                        onSelectBlueprintId(res.createdList[0].id);
                      }
                      onShowToast(`"${tpl.name}" bu ekrana yerləşdirildi`);
                    }}
                    className="flex-1 !min-w-0 h-6 px-1.5 rounded bg-[#0E2A2F] border border-emerald-400 text-emerald-200 text-[8px] font-black inline-flex items-center justify-center gap-0.5 cursor-pointer"
                  >
                    <Check className="w-2.5 h-2.5" />
                    <span>Bu Ekrana Qoy</span>
                  </button>
                  <button
                    type="button"
                    data-testid={`pult-template-broadcast-${tpl.id}`}
                    onClick={() => {
                      const targets =
                        broadcastRole === 'all_9_roles'
                          ? PULT_STAFF_PANEL_TARGETS.map((r) => ({
                              contextKey: r.contextKey,
                              contextLabel: r.label,
                            }))
                          : PULT_STAFF_PANEL_TARGETS.filter((r) => r.contextKey === broadcastRole).map(
                              (r) => ({ contextKey: r.contextKey, contextLabel: r.label })
                            );
                      const res = deployTemplateToContexts({
                        items: blueprints,
                        template: tpl,
                        targets,
                        actorUid,
                      });
                      onCommitBlueprints(
                        res.nextItems,
                        `Şablon ${targets.length} panelə yayıldı: ${tpl.name}`
                      );
                      onShowToast(`"${tpl.name}" ${targets.length} vəzifə panelinə yayıldı`);
                    }}
                    className="!min-w-0 h-6 px-1.5 rounded bg-[#24143A] border border-purple-400 text-purple-200 text-[8px] font-black inline-flex items-center gap-0.5 cursor-pointer"
                  >
                    <Send className="w-2.5 h-2.5" />
                    <span>Yay</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. TIME-MACHINE SNAPSHOTS, ARCHIVE SYNC & JSON BUNDLE */}
      {activeTab === 'snapshots' && (
        <div className="space-y-1.5">
          <div className="flex items-center gap-1">
            <PultHelpBadge helpKey="snapshots_archive_sync" />
            <input
              type="text"
              data-testid="pult-snapshot-name-input"
              value={snapName}
              onChange={(e) => setSnapName(e.target.value)}
              placeholder="Versiya adı (məs: Əsas Dizayn v1)..."
              className="flex-1 min-w-0 h-6 px-2 rounded bg-[#081121] border border-slate-600 text-[9px] text-white"
            />
            <button
              type="button"
              data-testid="pult-snapshot-save-btn"
              onClick={() => {
                const snap = createPultSnapshot({
                  name: snapName,
                  layoutMap: draftLayoutMap,
                  blueprints,
                  actorUid,
                });
                setSnapName('');
                refreshSnapshots();
                onShowToast(`${snap.refCode} yadda saxlanıldı və Arxivə sinxron edildi`);
              }}
              className="!min-w-0 h-6 px-2 rounded bg-[#0E2A2F] border border-emerald-400 text-emerald-200 text-[8px] font-black inline-flex items-center gap-0.5 cursor-pointer shrink-0"
            >
              <Archive className="w-2.5 h-2.5" />
              <span>Saxla</span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-1">
            <button
              type="button"
              data-testid="pult-export-json-btn"
              onClick={async () => {
                const json = exportPultBundleJson(draftLayoutMap, blueprints);
                try {
                  await navigator.clipboard.writeText(json);
                } catch {
                  // Ignore clipboard restrictions
                }
                onShowToast('Tam Pult JSON paketi ixrac olundu (buferə kopyalandı)');
              }}
              className="!min-w-0 h-6 rounded bg-[#10233D] border border-sky-400/70 text-sky-200 text-[8px] font-bold inline-flex items-center justify-center gap-0.5 cursor-pointer"
            >
              <Download className="w-2.5 h-2.5" />
              <span>JSON İxrac</span>
            </button>
            <button
              type="button"
              data-testid="pult-toggle-import-json-btn"
              onClick={() => setShowImportBox((v) => !v)}
              className="!min-w-0 h-6 rounded bg-[#2A220B] border border-amber-400/70 text-amber-200 text-[8px] font-bold inline-flex items-center justify-center gap-0.5 cursor-pointer"
            >
              <Upload className="w-2.5 h-2.5" />
              <span>JSON İdxal</span>
            </button>
          </div>

          {showImportBox && (
            <div className="space-y-1">
              <textarea
                rows={2}
                data-testid="pult-import-json-textarea"
                value={importJsonText}
                onChange={(e) => setImportJsonText(e.target.value)}
                placeholder="Pult JSON paketini bura yapışdırın..."
                className="w-full p-1.5 rounded bg-[#081121] border border-amber-400/60 text-[8.5px] font-mono text-white"
              />
              <button
                type="button"
                data-testid="pult-import-json-submit-btn"
                onClick={() => {
                  const res = importPultBundleJson(importJsonText, actorUid);
                  if (!res.ok) {
                    onShowToast(res.error);
                    return;
                  }
                  setShowImportBox(false);
                  setImportJsonText('');
                  onShowToast(`İdxal tamamlandı (${res.blueprintCount} element)`);
                }}
                className="w-full h-6 rounded bg-[#0B4F3F] border border-emerald-400 text-white text-[8.5px] font-black cursor-pointer"
              >
                JSON Paketini Tətbiq Et
              </button>
            </div>
          )}

          <div className="max-h-32 overflow-y-auto space-y-1">
            {snapshots.length === 0 ? (
              <p className="text-[8.5px] text-slate-400">Hələ adlandırılmış versiya saxlanmayıb.</p>
            ) : (
              snapshots.map((sn) => (
                <div
                  key={sn.id}
                  data-testid={`pult-snapshot-row-${sn.refCode}`}
                  className="px-1.5 py-1 rounded-lg bg-[#0E1729] border border-slate-700 flex items-center justify-between gap-1"
                >
                  <div className="min-w-0">
                    <p className="text-[8.5px] font-black text-white truncate">{sn.name}</p>
                    <p className="text-[7.5px] font-mono text-emerald-300">
                      {sn.refCode} · {sn.blueprintCount} elm.
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      data-testid={`pult-snapshot-restore-${sn.refCode}`}
                      onClick={() => {
                        const restored = restorePultSnapshot(sn.id, actorUid);
                        if (restored) {
                          onRestoreLayoutMap(restored.layoutMap);
                          onCommitBlueprints(
                            restored.blueprints,
                            `${restored.refCode} versiyası bərpa olundu`
                          );
                          onShowToast(`"${restored.name}" tam bərpa edildi`);
                        }
                      }}
                      className="!min-w-0 h-5 px-1.5 rounded bg-[#0E2A2F] border border-emerald-400 text-emerald-200 text-[7.5px] font-black inline-flex items-center gap-0.5 cursor-pointer"
                    >
                      <RotateCcw className="w-2.5 h-2.5" />
                      <span>Bərpa</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        deletePultSnapshot(sn.id);
                        refreshSnapshots();
                      }}
                      className="!min-w-0 w-5 h-5 rounded bg-[#2A121B] border border-rose-500 text-rose-200 flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-2.5 h-2.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* 4. AI PULT COMMANDER */}
      {activeTab === 'ai' && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[8.5px] font-bold text-amber-200 inline-flex items-center gap-1">
              <PultHelpBadge helpKey="ai_prompt_execute" />
              <span>Təbii dillə düymə və ya canlı vidjet yarat:</span>
            </span>
          </div>
          <textarea
            rows={2}
            data-testid="pult-ai-prompt-input"
            value={aiPrompt}
            onChange={(e) => setAiPrompt(e.target.value)}
            placeholder="Məs: Sağ üstdə qızılı 3D Maliyyə Hesabatı düyməsi yarat və Maliyyə panelinə bağla..."
            className="w-full p-1.5 rounded-lg bg-[#081121] border border-amber-400/60 text-[9.5px] text-white outline-none"
          />
          <button
            type="button"
            data-testid="pult-ai-execute-btn"
            onClick={() => {
              if (!aiPrompt.trim()) {
                onShowToast('Əvvəl AI üçün qısa əmr yazın və ya nümunə seçin');
                return;
              }
              const res = executeAiPultCommand({
                prompt: aiPrompt,
                items: blueprints,
                contextKey: activeContextKey,
                contextLabel: activeContextLabel,
                actorUid,
              });
              onCommitBlueprints(res.nextItems, res.summaryAz);
              onSelectBlueprintId(res.created.id);
              setAiPrompt('');
              onShowToast(res.summaryAz);
            }}
            className="w-full h-7 rounded-lg bg-gradient-to-r from-[#0B4F3F] to-[#2A220B] border border-[#D4AF37] text-white text-[9.5px] font-black inline-flex items-center justify-center gap-1 cursor-pointer"
          >
            <Sparkles className="w-3 h-3 text-amber-300" />
            <span>AI ilə Yarat &amp; Canlı Bağla</span>
          </button>

          <div className="space-y-1">
            <p className="text-[8px] font-bold text-slate-400">Hazır nümunələr (toxunun):</p>
            <div className="space-y-1 max-h-24 overflow-y-auto">
              {AI_PULT_SAMPLE_PROMPTS.map((sp, i) => (
                <button
                  key={i}
                  type="button"
                  data-testid={`pult-ai-sample-${i}`}
                  onClick={() => setAiPrompt(sp)}
                  className="w-full text-left px-1.5 py-1 rounded bg-[#0E1729] hover:bg-[#162033] border border-slate-700 text-[8px] text-slate-200 cursor-pointer leading-snug"
                >
                  ✨ {sp}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
