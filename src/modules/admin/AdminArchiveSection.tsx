import { useMemo, useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  Download,
  FileJson,
  Plus,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react';
import {
  ARCHIVE_CATEGORY_LABELS,
  archiveRecordItem,
  buildUnifiedSystemArchiveFeed,
  deleteArchiveRecordPermanently,
  exportArchiveCsv,
  exportArchiveJson,
  restoreArchiveRecord,
  type ArchiveCategory,
  type ArchiveRecord,
} from '../../services/store/archiveStore.ts';
import { SectionCloseButton } from '../../shared/components/SectionCloseButton.tsx';
import { AdminCornerHelp } from './adminCornerHelp.tsx';

interface AdminArchiveSectionProps {
  actorUid: string;
  actorName: string;
  isSuperAdmin: boolean;
  initialCategory?: ArchiveCategory | 'all';
  onShowToast: (msg: string) => void;
  onJumpToAudit?: (query: string) => void;
}

const CATEGORY_ORDER: Array<ArchiveCategory | 'all'> = [
  'all',
  'jobs',
  'receipts',
  'disputes',
  'sanctions',
  'support',
  'exchange',
  'hr',
  'security',
  'manual',
];

const CATEGORY_BADGE_COLORS: Record<ArchiveCategory, string> = {
  jobs: 'bg-sky-500/15 text-sky-300 border-sky-500/35',
  receipts: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
  disputes: 'bg-purple-500/15 text-purple-300 border-purple-500/35',
  sanctions: 'bg-rose-500/15 text-rose-300 border-rose-500/35',
  support: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/35',
  exchange: 'bg-amber-500/15 text-amber-300 border-amber-500/35',
  hr: 'bg-teal-500/15 text-teal-300 border-teal-500/35',
  security: 'bg-red-500/15 text-red-300 border-red-500/35',
  manual: 'bg-slate-500/15 text-slate-300 border-slate-500/35',
};

function triggerBlobDownload(content: string, filename: string, mime: string) {
  if (typeof document === 'undefined') return;
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function AdminArchiveSection({
  actorUid,
  actorName,
  isSuperAdmin,
  initialCategory = 'all',
  onShowToast,
  onJumpToAudit,
}: AdminArchiveSectionProps) {
  const [refreshTick, setRefreshTick] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<ArchiveCategory | 'all'>(initialCategory);
  const [statusFilter, setStatusFilter] = useState<'all' | 'archived' | 'restored'>('all');
  const [showAddForm, setShowAddForm] = useState(false);
  const [newRefCode, setNewRefCode] = useState('');
  const [newCategory, setNewCategory] = useState<ArchiveCategory>('manual');
  const [newTitle, setNewTitle] = useState('');
  const [newSummary, setNewSummary] = useState('');

  const allRecords = useMemo(() => {
    void refreshTick;
    return buildUnifiedSystemArchiveFeed();
  }, [refreshTick]);

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allRecords.filter((rec) => {
      if (categoryFilter !== 'all' && rec.category !== categoryFilter) return false;
      if (statusFilter !== 'all' && rec.status !== statusFilter) return false;
      if (!q) return true;
      return (
        rec.refCode.toLowerCase().includes(q) ||
        rec.title.toLowerCase().includes(q) ||
        rec.summary.toLowerCase().includes(q) ||
        rec.sourceRole.toLowerCase().includes(q) ||
        rec.actorName.toLowerCase().includes(q)
      );
    });
  }, [allRecords, categoryFilter, searchQuery, statusFilter]);

  const archivedCount = allRecords.filter((r) => r.status === 'archived').length;
  const restoredCount = allRecords.filter((r) => r.status === 'restored').length;
  const uniqueSources = new Set(allRecords.map((r) => r.category)).size;

  const handleAddArchive = () => {
    if (!newTitle.trim()) {
      onShowToast('Arxiv başlığı daxil edin.');
      return;
    }
    const created = archiveRecordItem(
      {
        refCode: newRefCode.trim() || `ARC-${Date.now().toString().slice(-6)}`,
        category: newCategory,
        title: newTitle.trim(),
        summary: newSummary.trim() || 'Rəsmi arxiv qeydi',
        sourceRole: isSuperAdmin ? 'Super Admin' : 'Admin',
        actorName,
        tags: ['manual', newCategory],
        origin: 'manual',
      },
      actorUid
    );
    setNewRefCode('');
    setNewTitle('');
    setNewSummary('');
    setShowAddForm(false);
    setRefreshTick((t) => t + 1);
    onShowToast(`Arxivə əlavə edildi: ${created.refCode}`);
  };

  const handleRestore = (rec: ArchiveRecord) => {
    if (rec.origin === 'system_sync') {
      // Persist an explicit record marked as restored so sync view respects restoration
      const created = archiveRecordItem(
        {
          refCode: rec.refCode,
          category: rec.category,
          title: rec.title,
          summary: rec.summary,
          sourceRole: rec.sourceRole,
          actorName: rec.actorName,
          tags: rec.tags,
          origin: 'system_sync',
        },
        actorUid
      );
      restoreArchiveRecord(created.id, actorUid, actorName);
    } else {
      restoreArchiveRecord(rec.id, actorUid, actorName);
    }
    setRefreshTick((t) => t + 1);
    onShowToast(`Bərpa edildi: ${rec.refCode}`);
  };

  const handlePermanentDelete = (rec: ArchiveRecord) => {
    if (rec.origin === 'system_sync') {
      onShowToast('Sinxron sistem qeydi yalnız bərpa edilə bilər; mənbə bölmədən idarə edin.');
      return;
    }
    const ok = deleteArchiveRecordPermanently(rec.id, actorUid);
    if (ok) {
      setRefreshTick((t) => t + 1);
      onShowToast(`Arxiv qeydi silindi: ${rec.refCode}`);
    }
  };

  const handleExportCsv = () => {
    const csv = exportArchiveCsv(filteredRecords);
    triggerBlobDownload(csv, `worklife-arxiv-${new Date().toISOString().slice(0, 10)}.csv`, 'text/csv;charset=utf-8;');
    onShowToast('Arxiv CSV faylı endirildi.');
  };

  const handleExportJson = () => {
    const json = exportArchiveJson(filteredRecords);
    triggerBlobDownload(json, `worklife-arxiv-${new Date().toISOString().slice(0, 10)}.json`, 'application/json;charset=utf-8;');
    onShowToast('Arxiv JSON faylı endirildi.');
  };

  return (
    <div data-testid="admin-archive-section" className="space-y-4">
      {/* Header */}
      <div className="relative rounded-2xl border border-amber-500/30 bg-[#0B1624] p-4 flex flex-wrap items-center justify-between gap-3">
        <AdminCornerHelp k="archive_sync" className="top-1.5 left-1.5" />
        <div className="pl-5">
          <div className="flex items-center gap-2">
            <Archive className="w-5 h-5 text-amber-400" />
            <h2 className="text-base font-black text-slate-100">
              Vahid Sistem Arxivi ({isSuperAdmin ? 'Super Admin' : 'Admin'})
            </h2>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/35">
              Bütün Panellərlə Sinxron
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mt-0.5">
            Elan, qaimə, arbitraj, sanksiya, dəstək bileti, EX- mübadilə, HR əmrləri və SOC hadisələrinin mərkəzi arxivi.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <button
              type="button"
              data-testid="archive-refresh-btn"
              onClick={() => setRefreshTick((t) => t + 1)}
              className="pl-5 pr-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600/60 text-xs font-bold text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Yenilə
            </button>
            <AdminCornerHelp k="archive_sync" className="top-0.5 left-0.5" />
          </div>
          <div className="relative">
            <button
              type="button"
              data-testid="archive-export-csv-btn"
              onClick={handleExportCsv}
              className="pl-5 pr-3 py-1.5 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-xs font-bold text-emerald-200 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              CSV
            </button>
            <AdminCornerHelp k="archive_export" className="top-0.5 left-0.5" />
          </div>
          <div className="relative">
            <button
              type="button"
              data-testid="archive-export-json-btn"
              onClick={handleExportJson}
              className="pl-5 pr-3 py-1.5 rounded-xl bg-sky-600/20 hover:bg-sky-600/30 border border-sky-500/40 text-xs font-bold text-sky-200 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <FileJson className="w-3.5 h-3.5" />
              JSON
            </button>
            <AdminCornerHelp k="archive_export" className="top-0.5 left-0.5" />
          </div>
          <div className="relative">
            <button
              type="button"
              data-testid="archive-add-toggle-btn"
              onClick={() => setShowAddForm((prev) => !prev)}
              className="pl-5 pr-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Yeni Arxiv Qeydi
            </button>
            <AdminCornerHelp k="archive_add" className="top-0.5 left-0.5" />
          </div>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: 'Cəmi Arxiv Qeydi', value: String(allRecords.length), color: 'text-amber-300' },
          { label: 'Aktiv Arxivdə', value: String(archivedCount), color: 'text-sky-300' },
          { label: 'Bərpa Edilmiş', value: String(restoredCount), color: 'text-emerald-300' },
          { label: 'Sinxron Mənbə Modulu', value: `${uniqueSources}/9`, color: 'text-teal-300' },
        ].map((kpi) => (
          <div key={kpi.label} className="relative rounded-xl border border-slate-700/70 bg-[#0D1A29] p-3">
            <AdminCornerHelp k="archive_sync" className="top-1 left-1" />
            <div className="pl-4">
              <div className="text-[11px] font-semibold text-slate-400">{kpi.label}</div>
              <div className={`text-2xl font-black mt-0.5 ${kpi.color}`}>{kpi.value}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Manual Archive Creator */}
      {showAddForm && (
        <div className="relative rounded-2xl border border-amber-500/40 bg-[#0F1E30] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Plus className="w-4 h-4 text-amber-400" />
              <span className="text-xs font-black text-amber-200 uppercase tracking-wide">
                Manual Arxiv Qeydi Əlavə Et
              </span>
            </div>
            <SectionCloseButton onClick={() => setShowAddForm(false)} variant="dark" label="Bağla" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            <input
              type="text"
              data-testid="archive-new-refcode"
              value={newRefCode}
              onChange={(e) => setNewRefCode(e.target.value)}
              placeholder="Referans Kodu (məs: PRT-2026-01)"
              className="rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-slate-100 outline-none focus:border-amber-400"
            />
            <select
              data-testid="archive-new-category"
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value as ArchiveCategory)}
              className="rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-slate-100 outline-none focus:border-amber-400"
            >
              {(Object.keys(ARCHIVE_CATEGORY_LABELS) as ArchiveCategory[]).map((cat) => (
                <option key={cat} value={cat}>
                  {ARCHIVE_CATEGORY_LABELS[cat]}
                </option>
              ))}
            </select>
            <input
              type="text"
              data-testid="archive-new-title"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Başlıq (mütləq)"
              className="rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-slate-100 outline-none focus:border-amber-400"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <input
              type="text"
              data-testid="archive-new-summary"
              value={newSummary}
              onChange={(e) => setNewSummary(e.target.value)}
              placeholder="Qısa izahat / məzmun..."
              className="flex-1 min-w-[220px] rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-slate-100 outline-none focus:border-amber-400"
            />
            <button
              type="button"
              data-testid="archive-new-submit-btn"
              onClick={handleAddArchive}
              className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black cursor-pointer"
            >
              Arxivə Yaz
            </button>
          </div>
        </div>
      )}

      {/* Search & Filters */}
      <div className="relative rounded-2xl border border-slate-700/70 bg-[#0B1624] p-3 space-y-2.5">
        <AdminCornerHelp k="archive_search" className="top-1 left-1" />
        <div className="pl-5 flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              data-testid="archive-search-input"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Kod (JOB-, EMR-, SOC-, EX-, ARB-), başlıq, rol və ya icraçı axtar..."
              className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-slate-100 outline-none focus:border-sky-400"
            />
          </div>
          <select
            data-testid="archive-status-filter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | 'archived' | 'restored')}
            className="rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-slate-100 outline-none"
          >
            <option value="all">Bütün Statuslar</option>
            <option value="archived">Aktiv Arxivdə</option>
            <option value="restored">Bərpa Edilmiş</option>
          </select>
        </div>
        <div className="pl-5 flex flex-wrap gap-1.5">
          {CATEGORY_ORDER.map((cat) => {
            const active = categoryFilter === cat;
            return (
              <div key={cat} className="relative">
                <button
                  type="button"
                  data-testid={`archive-cat-${cat}`}
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-2.5 py-1 rounded-lg text-[10.5px] font-bold border cursor-pointer transition ${
                    active
                      ? 'bg-sky-500/20 text-sky-200 border-sky-400/60'
                      : 'bg-slate-900/70 text-slate-400 border-slate-700/70 hover:text-slate-200'
                  }`}
                >
                  {cat === 'all' ? 'Hamısı' : ARCHIVE_CATEGORY_LABELS[cat]}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Records List */}
      <div className="rounded-2xl border border-slate-700/70 bg-[#0B1624] overflow-hidden">
        {filteredRecords.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-400">
            Seçilmiş filtr üzrə arxiv qeydi tapılmadı. Yeni manual arxiv qeydi əlavə edə və ya başqa kateqoriya seçə bilərsiniz.
          </div>
        ) : (
          <div className="divide-y divide-slate-800/80 max-h-[520px] overflow-y-auto">
            {filteredRecords.map((rec) => (
              <div
                key={rec.id}
                data-testid={`archive-row-${rec.refCode}`}
                className="p-3 hover:bg-slate-800/35 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[11px] font-black text-amber-300 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/30">
                      {rec.refCode}
                    </span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${CATEGORY_BADGE_COLORS[rec.category]}`}>
                      {ARCHIVE_CATEGORY_LABELS[rec.category]}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                        rec.status === 'restored'
                          ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35'
                          : 'bg-slate-700/50 text-slate-300 border-slate-600/60'
                      }`}
                    >
                      {rec.status === 'restored' ? 'Bərpa edilib' : 'Arxivdə'}
                    </span>
                    <span className="text-[10px] text-slate-500">
                      {rec.sourceRole} · {rec.actorName} · {rec.archivedAtIso.slice(0, 10)}
                    </span>
                  </div>
                  <div className="text-xs font-bold text-slate-100 truncate">{rec.title}</div>
                  {rec.summary && (
                    <div className="text-[11px] text-slate-400 line-clamp-2">{rec.summary}</div>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {onJumpToAudit && (
                    <button
                      type="button"
                      onClick={() => onJumpToAudit(rec.refCode)}
                      className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600/60 text-[10.5px] font-bold text-sky-300 cursor-pointer"
                    >
                      Auditdə Tap
                    </button>
                  )}
                  {rec.status === 'archived' && (
                    <div className="relative">
                      <button
                        type="button"
                        data-testid={`archive-restore-${rec.refCode}`}
                        onClick={() => handleRestore(rec)}
                        className="pl-5 pr-2.5 py-1 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/35 border border-emerald-500/40 text-[10.5px] font-bold text-emerald-200 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <ArchiveRestore className="w-3 h-3" />
                        Bərpa Et
                      </button>
                      <AdminCornerHelp k="archive_restore" className="top-0.5 left-0.5" />
                    </div>
                  )}
                  {isSuperAdmin && rec.origin !== 'system_sync' && (
                    <button
                      type="button"
                      data-testid={`archive-delete-${rec.refCode}`}
                      onClick={() => handlePermanentDelete(rec)}
                      title="Həmişəlik Sil"
                      className="p-1.5 rounded-lg bg-rose-600/15 hover:bg-rose-600/30 border border-rose-500/35 text-rose-300 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
