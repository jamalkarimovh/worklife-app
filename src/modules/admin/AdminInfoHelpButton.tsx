import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { CheckCircle2, HelpCircle, Info, Lightbulb, ShieldOff } from 'lucide-react';
import { SectionCloseButton } from '../../shared/components/SectionCloseButton.tsx';

export interface AdminHelpModalContent {
  title: string;
  badge?: string;
  whatItDoes: string;
  usageExample: string;
  whenEnabled?: string;
  whenDisabled?: string;
  extraNotes?: string[];
  accentHex?: string;
}

interface AdminInfoHelpButtonProps {
  content: AdminHelpModalContent;
  testId?: string;
  size?: 'micro' | 'xs' | 'sm';
  tone?: 'sky' | 'amber' | 'white';
  label?: string;
  className?: string;
}

export function AdminInfoHelpButton({
  content,
  testId,
  size = 'sm',
  tone = 'sky',
  label,
  className = '',
}: AdminInfoHelpButtonProps) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  const isAmber = tone === 'amber';
  const isWhite = tone === 'white';
  const isCompactModal = isAmber || isWhite;
  const accent = content.accentHex || (isAmber ? '#F59E0B' : isWhite ? '#14B8A6' : '#38BDF8');
  const dimClass = isWhite
    ? 'w-[12px] h-[12px]'
    : size === 'micro'
      ? 'w-[14px] h-[14px]'
      : size === 'xs'
        ? 'w-[18px] h-[18px]'
        : 'w-5 h-5';
  const iconClass = size === 'xs' ? 'w-3 h-3' : 'w-3.5 h-3.5';
  const toneClass = isWhite
    ? 'border-0 bg-transparent p-0 text-white/95 hover:text-amber-200 hover:scale-125 shadow-none transition-transform'
    : isAmber
      ? 'border-[#F59E0B]/85 bg-[#2A1C07]/95 hover:bg-[#F59E0B] text-[#FBBF24] hover:text-slate-950 shadow-[0_0_6px_rgba(245,158,11,0.28)]'
      : 'border-sky-400/60 bg-slate-900/90 hover:bg-sky-500/25 text-sky-300 hover:text-white';
  const modalBoxClass = isCompactModal
    ? 'w-full max-w-sm rounded-2xl bg-[#101E2B] border-2 text-slate-100 shadow-2xl overflow-hidden'
    : 'w-full max-w-md rounded-2xl bg-[#0B1220] border-2 text-slate-100 shadow-2xl overflow-hidden';
  const modalHeaderClass = isCompactModal
    ? 'flex items-start justify-between gap-2 px-3.5 py-2.5 border-b border-[#1B3548] bg-[#0B1520]'
    : 'flex items-start justify-between gap-2 px-4 py-3 border-b border-slate-800 bg-[#0E1729]';

  const modalNode = open ? (
    <div
      data-wl-design-chrome="true"
      data-testid={testId ? `${testId}-modal` : 'admin-info-help-modal'}
      role="dialog"
      aria-modal="true"
      aria-label={content.title}
      onClick={(e) => {
        e.stopPropagation();
        if (e.target === e.currentTarget) setOpen(false);
      }}
      className="fixed inset-0 z-[125] bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-3"
    >
      <div
        className={modalBoxClass}
        style={{ borderColor: accent }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className={modalHeaderClass}>
          <div className="min-w-0 space-y-0.5">
            {content.badge && (
              <span
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9.5px] font-black uppercase tracking-wider border"
                style={{ borderColor: accent, color: accent }}
              >
                <Info className="w-3 h-3" />
                {content.badge}
              </span>
            )}
            <h3 className="font-display text-sm font-black text-white leading-snug">
              {content.title}
            </h3>
          </div>
          <SectionCloseButton
            testId={testId ? `${testId}-close-btn` : 'admin-info-help-close-btn'}
            variant="dark"
            label="İzahı bağla"
            onClick={() => setOpen(false)}
          />
        </div>

        <div className="p-4 space-y-2.5 text-xs max-h-[75vh] overflow-y-auto">
          <div className="p-3 rounded-xl bg-[#111B2E] border border-sky-500/35 space-y-1">
            <p className="text-[10.5px] font-black uppercase tracking-wide text-sky-300 inline-flex items-center gap-1.5">
              <Info className="w-3.5 h-3.5" />
              Nə iş görür?
            </p>
            <p className="text-slate-200 leading-relaxed">{content.whatItDoes}</p>
          </div>

          <div className="p-3 rounded-xl bg-[#1A160B] border border-amber-500/40 space-y-1">
            <p className="text-[10.5px] font-black uppercase tracking-wide text-amber-300 inline-flex items-center gap-1.5">
              <Lightbulb className="w-3.5 h-3.5" />
              İstifadə nümunəsi
            </p>
            <p className="text-amber-100/95 leading-relaxed">{content.usageExample}</p>
          </div>

          {content.whenEnabled && (
            <div className="p-2.5 rounded-xl bg-[#0E2A2F] border border-emerald-500/45 space-y-1">
              <p className="text-[10.5px] font-black uppercase tracking-wide text-emerald-300 inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Aktiv edildikdə
              </p>
              <p className="text-emerald-100/95 leading-relaxed">{content.whenEnabled}</p>
            </div>
          )}

          {content.whenDisabled && (
            <div className="p-2.5 rounded-xl bg-[#2A121B] border border-rose-500/45 space-y-1">
              <p className="text-[10.5px] font-black uppercase tracking-wide text-rose-300 inline-flex items-center gap-1.5">
                <ShieldOff className="w-3.5 h-3.5" />
                Bağlandıqda
              </p>
              <p className="text-rose-100/95 leading-relaxed">{content.whenDisabled}</p>
            </div>
          )}

          {content.extraNotes && content.extraNotes.length > 0 && (
            <div className="p-2.5 rounded-xl bg-[#0E1729] border border-slate-700/80 space-y-1">
              <p className="text-[10px] font-black uppercase tracking-wide text-slate-300">
                Əsas vəzifə öhdəlikləri
              </p>
              <ul className="space-y-1 text-[11px] text-slate-300 list-disc pl-4">
                {content.extraNotes.map((note, idx) => (
                  <li key={idx}>{note}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  ) : null;

  return (
    <>
      <button
        type="button"
        data-testid={testId || 'admin-info-help-btn'}
        aria-label={label || `${content.title} haqqında məlumat`}
        title={label || `${content.title} — nə iş görür?`}
        onClick={(e) => {
          e.stopPropagation();
          e.preventDefault();
          setOpen(true);
        }}
        className={`!min-w-0 !min-h-0 ${dimClass} ${
          isWhite ? 'rounded-none wl-op-help-glyph' : 'rounded-full border'
        } inline-flex items-center justify-center cursor-pointer shrink-0 leading-none ${toneClass} ${className}`}
      >
        {isWhite || size === 'micro' ? (
          <span
            className={`font-black leading-none select-none ${
              isWhite ? 'text-[10px] drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]' : 'text-[9px]'
            }`}
          >
            ?
          </span>
        ) : (
          <HelpCircle className={iconClass} />
        )}
      </button>
      {modalNode && typeof document !== 'undefined' ? createPortal(modalNode, document.body) : modalNode}
    </>
  );
}
