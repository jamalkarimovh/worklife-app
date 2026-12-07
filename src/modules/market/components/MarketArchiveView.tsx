import { useMemo, useState } from 'react';
import { Archive, Calendar, Package, RotateCcw, Search, Truck, UserCheck, Wrench } from 'lucide-react';
import type { MaterialOrder } from '../../../services/worklifeStore.ts';
import { ModalSheet } from '../../../shared/components/ModalSheet.tsx';
import { ShareReceiptButton } from '../../../shared/components/ShareReceiptButton.tsx';

type ArchiveSectionTab = 'orders' | 'items' | 'couriers' | 'workers';

interface MarketArchiveViewProps {
  orders: MaterialOrder[];
  onShowToast?: (msg: string) => void;
  onClose?: () => void;
  inline?: boolean;
}

function formatDateTimeAz(iso: string): string {
  const safe = iso || new Date().toISOString();
  const datePart = safe.slice(0, 10);
  const timePart = safe.slice(11, 16);
  return `${datePart} · ${timePart}`;
}

export function MarketArchiveView({
  orders,
  onShowToast,
  onClose,
  inline = false,
}: MarketArchiveViewProps) {
  const [section, setSection] = useState<ArchiveSectionTab>('orders');
  const [searchQuery, setSearchQuery] = useState('');
  const [yearFilter, setYearFilter] = useState('all');
  const [monthFilter, setMonthFilter] = useState('all');
  const [dayFilter, setDayFilter] = useState('');
  const [hourFilter, setHourFilter] = useState('all');

  const availableYears = useMemo(() => {
    const years = new Set<string>();
    for (const o of orders) {
      if (o.createdAtIso?.length >= 4) years.add(o.createdAtIso.slice(0, 4));
    }
    return Array.from(years).sort().reverse();
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((ord) => {
      const iso = ord.qrScannedAtIso || ord.createdAtIso || '';
      const y = iso.slice(0, 4);
      const m = iso.slice(5, 7);
      const d = iso.slice(8, 10);
      const h = iso.slice(11, 13);

      if (yearFilter !== 'all' && y !== yearFilter) return false;
      if (monthFilter !== 'all' && m !== monthFilter) return false;
      if (dayFilter.trim() && d !== dayFilter.trim().padStart(2, '0')) return false;
      if (hourFilter !== 'all' && h !== hourFilter) return false;

      if (!q) return true;
      const haystack = [
        `#${ord.jobNumber}`,
        ord.storeName,
        ord.workerName,
        ord.workerPhone || '',
        ord.courierName || '',
        ord.courierVehiclePlate || '',
        ord.itemsSummary,
        ord.jobAddress || '',
        ord.status,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [orders, searchQuery, yearFilter, monthFilter, dayFilter, hourFilter]);

  const courierOrders = useMemo(
    () => filteredOrders.filter((o) => Boolean(o.courierName) || o.deliveryMethod !== 'pickup'),
    [filteredOrders]
  );

  const uniqueWorkers = useMemo(() => {
    const map = new Map<
      string,
      { workerName: string; phone?: string; profession?: string; orders: MaterialOrder[]; total: number }
    >();
    for (const ord of filteredOrders) {
      const prev = map.get(ord.workerName) ?? {
        workerName: ord.workerName,
        phone: ord.workerPhone,
        profession: ord.workerProfession,
        orders: [],
        total: 0,
      };
      prev.orders.push(ord);
      prev.total += ord.totalAmount;
      map.set(ord.workerName, prev);
    }
    return Array.from(map.values());
  }, [filteredOrders]);

  const resetFilters = () => {
    setSearchQuery('');
    setYearFilter('all');
    setMonthFilter('all');
    setDayFilter('');
    setHourFilter('all');
  };

  const content = (
    <div data-testid="market-archive-view" className="space-y-3 text-xs">
      {/* 4 Dedicated Section Buttons */}
      <div className="grid grid-cols-4 gap-1">
        {[
          { id: 'orders' as const, label: `Sifariş (${filteredOrders.length})`, icon: Archive },
          { id: 'items' as const, label: `Mallar (${filteredOrders.length})`, icon: Package },
          { id: 'couriers' as const, label: `Kuryer (${courierOrders.length})`, icon: Truck },
          { id: 'workers' as const, label: `Usta (${uniqueWorkers.length})`, icon: Wrench },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              data-testid={`archive-tab-${tab.id}`}
              onClick={() => setSection(tab.id)}
              className={`min-h-9 px-1 rounded-xl border text-[10px] font-extrabold flex items-center justify-center gap-1 cursor-pointer ${
                section === tab.id
                  ? 'bg-amber-500 text-slate-950 border-amber-500'
                  : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
              }`}
            >
              <Icon className="w-3 h-3 shrink-0" />
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Search & Granular Date/Time Filters (Year / Month / Day / Hour) */}
      <div className="p-2.5 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
        <div className="flex gap-1.5">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              data-testid="archive-search-input"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Sifariş, mal, usta və ya kuryer axtar..."
              className="w-full min-h-9 pl-8 pr-2.5 rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-amber-500"
            />
          </div>
          <button
            type="button"
            data-testid="archive-reset-filters-btn"
            onClick={resetFilters}
            aria-label="Filtrləri sıfırla"
            className="min-h-9 px-2.5 rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
          </button>
        </div>

        <div className="grid grid-cols-4 gap-1.5">
          <select
            aria-label="İl"
            data-testid="archive-filter-year"
            value={yearFilter}
            onChange={(e) => setYearFilter(e.target.value)}
            className="min-h-8 px-1.5 rounded-lg bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 text-[10.5px] font-bold text-slate-800 dark:text-slate-200 outline-none"
          >
            <option value="all">Bütün illər</option>
            {availableYears.map((yr) => (
              <option key={yr} value={yr}>
                {yr}
              </option>
            ))}
          </select>

          <select
            aria-label="Ay"
            data-testid="archive-filter-month"
            value={monthFilter}
            onChange={(e) => setMonthFilter(e.target.value)}
            className="min-h-8 px-1.5 rounded-lg bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 text-[10.5px] font-bold text-slate-800 dark:text-slate-200 outline-none"
          >
            <option value="all">Ay</option>
            {Array.from({ length: 12 }, (_, idx) => {
              const mm = String(idx + 1).padStart(2, '0');
              return (
                <option key={mm} value={mm}>
                  {mm}
                </option>
              );
            })}
          </select>

          <input
            type="text"
            inputMode="numeric"
            maxLength={2}
            aria-label="Gün"
            data-testid="archive-filter-day"
            placeholder="Gün (01-31)"
            value={dayFilter}
            onChange={(e) => setDayFilter(e.target.value.replace(/\D/g, '').slice(0, 2))}
            className="min-h-8 px-2 rounded-lg bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 text-[10.5px] font-bold text-slate-800 dark:text-slate-200 outline-none"
          />

          <select
            aria-label="Saat"
            data-testid="archive-filter-hour"
            value={hourFilter}
            onChange={(e) => setHourFilter(e.target.value)}
            className="min-h-8 px-1.5 rounded-lg bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 text-[10.5px] font-bold text-slate-800 dark:text-slate-200 outline-none"
          >
            <option value="all">Saat</option>
            {Array.from({ length: 24 }, (_, idx) => {
              const hh = String(idx).padStart(2, '0');
              return (
                <option key={hh} value={hh}>
                  {hh}:00
                </option>
              );
            })}
          </select>
        </div>
      </div>

      {/* Results List */}
      <div className="space-y-2 max-h-[55dvh] overflow-y-auto pr-0.5">
        {section === 'orders' &&
          (filteredOrders.length === 0 ? (
            <p className="text-center text-slate-500 py-6">Filtrə uyğun sifariş tapılmadı.</p>
          ) : (
            filteredOrders.map((ord) => (
              <div
                key={ord.id}
                data-testid={`archive-order-row-${ord.id}`}
                className="p-3 rounded-2xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 space-y-1.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-extrabold text-slate-900 dark:text-white truncate">
                      #{ord.jobNumber} · {ord.workerName}
                    </p>
                    <p className="text-[10px] text-slate-500 flex items-center gap-1">
                      <Calendar className="w-3 h-3 text-amber-600 shrink-0" />
                      <span>{formatDateTimeAz(ord.qrScannedAtIso || ord.createdAtIso)}</span>
                    </p>
                  </div>
                  <ShareReceiptButton
                    receipt={{
                      id: `arch_ord_${ord.id}`,
                      kind: 'archive',
                      title: `Arxiv Çeki #${ord.jobNumber}`,
                      subtitle: ord.storeName,
                      lines: [
                        { label: 'Tarix', value: formatDateTimeAz(ord.qrScannedAtIso || ord.createdAtIso) },
                        { label: 'Usta', value: ord.workerName },
                        { label: 'Kuryer', value: ord.courierName || 'Özü götürdü' },
                        { label: 'Mallar', value: ord.itemsSummary },
                        { label: 'Məbləğ', value: `${ord.totalAmount} ₼` },
                      ],
                      timestampIso: ord.createdAtIso,
                    }}
                    onSent={onShowToast}
                  />
                </div>
                <p className="text-[11px] text-slate-700 dark:text-slate-300">{ord.itemsSummary}</p>
                <div className="flex items-center justify-between text-[10.5px] font-bold pt-1 border-t border-slate-100 dark:border-slate-800">
                  <span className="text-sky-600 dark:text-sky-400">
                    Kuryer: {ord.courierName || 'Özü götürəcək'}
                  </span>
                  <span className="font-mono text-amber-700 dark:text-amber-300">
                    {ord.totalAmount} ₼ · {ord.status}
                  </span>
                </div>
              </div>
            ))
          ))}

        {section === 'items' &&
          filteredOrders.map((ord) => (
            <div
              key={ord.id}
              data-testid={`archive-item-row-${ord.id}`}
              className="p-3 rounded-2xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 flex items-start justify-between gap-2"
            >
              <div className="min-w-0 space-y-0.5">
                <p className="font-extrabold text-slate-900 dark:text-white">{ord.itemsSummary}</p>
                <p className="text-[10.5px] text-slate-500">
                  #{ord.jobNumber} · {ord.storeName} · {formatDateTimeAz(ord.createdAtIso)}
                </p>
                <p className="font-mono text-[11px] font-bold text-teal-600 dark:text-teal-400">
                  {ord.totalAmount} ₼
                </p>
              </div>
              <ShareReceiptButton
                receipt={{
                  id: `arch_item_${ord.id}`,
                  kind: 'archive',
                  title: `Mal Siyahısı #${ord.jobNumber}`,
                  subtitle: ord.storeName,
                  lines: [
                    { label: 'Mallar', value: ord.itemsSummary },
                    { label: 'Məbləğ', value: `${ord.totalAmount} ₼` },
                    { label: 'Tarix', value: formatDateTimeAz(ord.createdAtIso) },
                  ],
                  timestampIso: ord.createdAtIso,
                }}
                onSent={onShowToast}
              />
            </div>
          ))}

        {section === 'couriers' &&
          courierOrders.map((ord) => (
            <div
              key={ord.id}
              data-testid={`archive-courier-row-${ord.id}`}
              className="p-3 rounded-2xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 flex items-start justify-between gap-2"
            >
              <div className="min-w-0 space-y-0.5">
                <p className="font-extrabold text-slate-900 dark:text-white">
                  {ord.courierName || 'Kuryer gözlənilir'}
                </p>
                <p className="text-[10.5px] text-slate-500">
                  {ord.courierVehicle || 'Avto'} · QR: {ord.courierQrCode || '-'}
                </p>
                <p className="text-[10.5px] text-sky-600 dark:text-sky-400">
                  #{ord.jobNumber} → {ord.workerName} · {formatDateTimeAz(ord.qrScannedAtIso || ord.createdAtIso)}
                </p>
              </div>
              <ShareReceiptButton
                receipt={{
                  id: `arch_cour_${ord.id}`,
                  kind: 'courier',
                  title: `Kuryer Arxivi #${ord.jobNumber}`,
                  subtitle: ord.courierName || 'Kuryer',
                  lines: [
                    { label: 'Nəqliyyat', value: ord.courierVehicle || '-' },
                    { label: 'QR', value: ord.courierQrCode || '-' },
                    { label: 'Usta', value: ord.workerName },
                  ],
                  timestampIso: ord.qrScannedAtIso || ord.createdAtIso,
                }}
                onSent={onShowToast}
              />
            </div>
          ))}

        {section === 'workers' &&
          uniqueWorkers.map((w) => (
            <div
              key={w.workerName}
              data-testid={`archive-worker-row-${w.workerName}`}
              className="p-3 rounded-2xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 flex items-start justify-between gap-2"
            >
              <div className="min-w-0 space-y-0.5">
                <p className="font-extrabold text-slate-900 dark:text-white flex items-center gap-1">
                  <UserCheck className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                  <span>{w.workerName}</span>
                </p>
                <p className="text-[10.5px] text-slate-500">
                  {w.phone || 'Telefon yoxdur'} · {w.orders.length} sifariş · Cəmi: {w.total} ₼
                </p>
              </div>
              <ShareReceiptButton
                receipt={{
                  id: `arch_wrk_${w.workerName}`,
                  kind: 'worker',
                  title: 'Market Usta Arxivi',
                  subtitle: w.workerName,
                  lines: [
                    { label: 'Sifariş sayı', value: String(w.orders.length) },
                    { label: 'Ümumi məbləğ', value: `${w.total} ₼` },
                    { label: 'Telefon', value: w.phone || '-' },
                  ],
                  timestampIso: w.orders[0]?.createdAtIso || new Date().toISOString(),
                }}
                onSent={onShowToast}
              />
            </div>
          ))}
      </div>
    </div>
  );

  if (inline) return content;

  return (
    <ModalSheet
      title="Market Tarixçə / Arxiv"
      icon={<Archive className="w-4 h-4 text-amber-600" />}
      headerClassName="bg-amber-50/80 dark:bg-amber-950/30"
      panelClassName="border-amber-300 dark:border-amber-700"
      onClose={onClose ?? (() => {})}
    >
      {content}
    </ModalSheet>
  );
}
