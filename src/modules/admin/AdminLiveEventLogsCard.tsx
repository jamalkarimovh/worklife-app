import { ScrollText } from 'lucide-react';
import type { AuditLogEntry } from '../../core/auditLedger.ts';
import type { LiveTelemetrySnapshot } from '../../services/liveTelemetry.ts';
import { AdminCornerHelp } from './adminCornerHelp.tsx';

interface AdminLiveEventLogsCardProps {
  telemetry: LiveTelemetrySnapshot;
  audits: AuditLogEntry[];
  unresolvedErrorsCount: number;
  onOpenFullAudit?: () => void;
  onOpenErrors?: () => void;
}

export function AdminLiveEventLogsCard({
  telemetry,
  audits,
  unresolvedErrorsCount,
  onOpenFullAudit,
  onOpenErrors,
}: AdminLiveEventLogsCardProps) {
  const combinedItems = [
    ...telemetry.recentEvents.map((ev) => ({
      id: ev.id,
      time: new Date(ev.tsIso).toLocaleTimeString(),
      source: ev.source,
      message: ev.message,
      latency: ev.latencyMs !== undefined ? `(${ev.latencyMs} ms)` : '',
      level: ev.level,
    })),
    ...audits.slice(0, 3).map((a) => ({
      id: a.id,
      time: new Date(a.timestampIso).toLocaleTimeString(),
      source: 'Audit',
      message: a.summary,
      latency: '',
      level: 'info' as const,
    })),
  ].slice(0, 4);

  return (
    <div
      data-testid="admin-live-event-logs-card"
      className="rounded-2xl bg-[#111B2E] border border-[#293A57] p-2 sm:p-2.5 pl-4 space-y-1 relative overflow-hidden"
    >
      <AdminCornerHelp k="event_logs_section" className="top-1.5 left-1.5" />
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <div className="flex items-center gap-1.5 min-w-0">
          <ScrollText className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <h3 className="font-display text-[9.5px] font-black uppercase tracking-wider text-white truncate">
            Sistem Hadisələri & Loglar
          </h3>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {unresolvedErrorsCount > 0 && onOpenErrors ? (
            <button
              type="button"
              data-testid="event-logs-warning-btn"
              onClick={onOpenErrors}
              className="!min-w-0 px-2 py-0.5 rounded-full bg-rose-950/70 border border-rose-500/60 text-[8.5px] font-extrabold inline-flex items-center gap-1 text-rose-200 hover:bg-rose-900/70 cursor-pointer"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-rose-400" aria-hidden="true" />
              {unresolvedErrorsCount} xəbərdarlıq →
            </button>
          ) : (
            <span
              className={`text-[8px] font-extrabold inline-flex items-center gap-1 ${
                unresolvedErrorsCount > 0 ? 'text-rose-300' : 'text-emerald-300'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  unresolvedErrorsCount > 0 ? 'bg-rose-400' : 'bg-emerald-400'
                }`}
                aria-hidden="true"
              />
              {unresolvedErrorsCount > 0
                ? `${unresolvedErrorsCount} xəbərdarlıq`
                : `Bütün xidmətlər aktivdir (${telemetry.uptimePercent}% Uptime)`}
            </span>
          )}
          {onOpenFullAudit && (
            <div className="relative">
              <AdminCornerHelp k="event_logs_full_audit" className="top-0.5 left-0.5" />
              <button
                type="button"
                onClick={onOpenFullAudit}
                className="wl-btn-glass-slate !min-w-0 !min-h-6 h-6 pl-3.5 pr-2 py-0.5 rounded-md text-[8px] font-bold text-slate-200 cursor-pointer"
              >
                Tam Jurnal
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="wl-cockpit-subcard rounded-xl px-2 py-1.5 space-y-0.5 font-mono text-[8.5px]">
        {combinedItems.map((row) => (
          <div key={row.id} className="flex items-center gap-1.5 text-slate-300 truncate">
            <span
              className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                row.level === 'error'
                  ? 'bg-rose-400'
                  : row.level === 'warn'
                    ? 'bg-amber-400'
                    : 'bg-sky-400'
              }`}
              aria-hidden="true"
            />
            <span className="text-slate-300 shrink-0">{row.time}</span>
            <span className="text-slate-500 shrink-0">|</span>
            <span className="text-sky-300 font-bold shrink-0">{row.source} →</span>
            <span className="text-slate-100 truncate">{row.message}</span>
            {row.latency && <span className="text-emerald-300 shrink-0">{row.latency}</span>}
          </div>
        ))}
      </div>
    </div>
  );
}
